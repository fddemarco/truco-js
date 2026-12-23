"""Burako's server bots, at three levels, each choosing from what its seat may know: its
tiles, the juegos on the table, the pozo (it is in sight), how many tiles the others hold and
which ones they took with the pozo.

- `facil`: puts down whatever it can, comodines included, takes only a small pozo that fits
  and throws almost any tile.
- `normal`: takes the pozo when it is worth more than the tiles it brings, keeps the comodines
  to finish a canasta or to run out of tiles, and doesn't throw what the next player waits for.
- `dificil`: weighs what matters most (the pozo, what to put down, what to throw) by dealing
  the hidden tiles in ways that fit what was seen and playing each choice on for a few turns.
"""

import random
from collections import Counter
from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field
from enum import StrEnum
from statistics import mean, stdev

from app.burako.game import Hand, Move, Phase
from app.burako.melds import CANASTA, PURE_BONUS, SMALLEST, Juego, Lay, arrange, extended, takes
from app.burako.tiles import TOP, Tile, order, total, value

WORLDS = 12  # deals of the hidden tiles `dificil` tries
ROUNDS = 2  # turns of each player it plays on in each
THROWS = 4  # the discards it weighs, the best ones at first sight
SURE = 1.0  # standard errors another choice has to be ahead by
JUNK = 7  # points a tile that fits nowhere costs
FEW = 5  # tiles in the hand from which comodines go to run out of them
LAST_TURNS = 2  # turns of each player left in the mazo when everything goes down


class BurakoLevel(StrEnum):
    FACIL = "facil"
    NORMAL = "normal"
    DIFICIL = "dificil"


def choose(hand: Hand, seat: int, level: BurakoLevel, rng: random.Random) -> Move:
    """The bot's move for `seat`, always one the rules allow."""
    careless = level == BurakoLevel.FACIL
    first = _play(hand, seat, careless, rng)
    if level != BurakoLevel.DIFICIL:
        return first
    others = [m for m in _options(hand, seat, first, rng) if m != first]
    return _search(hand, seat, [first, *others], rng) if others else first


def _play(hand: Hand, seat: int, careless: bool, rng: random.Random) -> Move:
    """A move by rules of thumb."""
    if hand.phase == Phase.ROBAR:
        wants = bool(hand.pozo) and _wants(hand, seat, careless)
        return Move("levantar" if wants else "robar")
    if hand.can_swap and not careless and _useless(hand, seat, hand.drawn[0]):
        return Move("cambiar")
    lays = _lays(hand, seat, careless)
    if lays:
        return Move("bajar", lays)
    return Move("tirar", tile=_throws(hand, seat, careless, rng)[0])


# --- putting tiles down ---------------------------------------------------------------------


@dataclass
class Plan:
    """A hand being put down: the side's juegos as they would be, what went to each and what
    is left."""

    juegos: list[Juego]
    rest: list[Tile]
    old: int  # the first ones are on the table already
    added: dict[int, list[Tile]] = field(default_factory=dict)

    def add(self, i: int, tiles: Sequence[Tile]) -> None:
        after = extended(self.juegos[i].tiles, tiles)
        assert after is not None
        self.juegos[i] = after
        self.added.setdefault(i, []).extend(tiles)
        self._take(tiles)

    def start(self, juego: Juego) -> None:
        self.added[len(self.juegos)] = list(juego.tiles)
        self.juegos.append(juego)
        self._take(juego.tiles)

    def _take(self, tiles: Iterable[Tile]) -> None:
        for t in tiles:
            self.rest.remove(t)

    @property
    def canastas(self) -> int:
        return sum(j.canasta for j in self.juegos)

    @property
    def points(self) -> int:
        """What the side would have down."""
        return sum(j.bonus + total(j.tiles) for j in self.juegos)

    def lays(self) -> tuple[Lay, ...]:
        return tuple(
            Lay(tuple(tiles), i if i < self.old else None) for i, tiles in self.added.items()
        )


def _start(hand: Hand, seat: int, more: Sequence[Tile] = ()) -> Plan:
    """Every tile that goes down without spending a comodín: on the side's juegos first, then
    in new ones, the longest first."""
    melds = hand.melds[hand.config.team_of(seat)]
    juegos = [m.juego for m in melds]
    plan = Plan(juegos, [*hand.hands[seat], *more], len(juegos))
    _grow(plan)
    while (juego := _longest(plan.rest)) is not None:
        plan.start(juego)
        _grow(plan)
    return plan


def _grow(plan: Plan) -> None:
    """Tiles onto the juegos, the ones closest to a canasta first."""
    by_need = sorted(
        range(len(plan.juegos)),
        key=lambda i: (plan.juegos[i].canasta, -len(plan.juegos[i].tiles)),
    )
    again = True
    while again:
        again = False
        for i in by_need:
            wanted = takes(plan.juegos[i])
            found = next((t for t in plan.rest if t in wanted), None)
            while found is not None:
                plan.add(i, (found,))
                again = True
                wanted = takes(plan.juegos[i])
                found = next((t for t in plan.rest if t in wanted), None)


def _longest(tiles: Sequence[Tile]) -> Juego | None:
    """The longest juego without comodines that `tiles` make, then the one worth the most."""
    best: tuple[tuple[int, int], tuple[Tile, ...]] | None = None
    held: dict[str, set[int]] = {}
    same: dict[int, list[Tile]] = {}
    for t in tiles:
        if not t.comodin:
            held.setdefault(t.color, set()).add(t.number)
            if t.number != 2:
                same.setdefault(t.number, []).append(t)
    groups = [tuple(group) for group in same.values() if len(group) >= SMALLEST]
    for color, numbers in held.items():
        run: list[Tile] = []
        for n in range(1, TOP + 2):
            if (1 if n > TOP else n) in numbers:
                run.append(Tile(1 if n > TOP else n, color))
                continue
            if len(run) >= SMALLEST:
                groups.append(tuple(run))
            run = []
        # A lone 1 can't be at both ends.
        if len(run) > TOP and tiles.count(run[0]) < 2:
            run.pop()
        if len(run) >= SMALLEST:
            groups.append(tuple(run))
    for group in groups:
        rank = len(group), total(group)
        if best is None or rank > best[0]:
            best = rank, group
    return arrange(best[1]) if best is not None else None


def _wilds(plan: Plan) -> list[Tile]:
    return sorted((t for t in plan.rest if t.wild), key=value)


def _finish(plan: Plan) -> None:
    """A comodín on the juego of six that it makes a canasta."""
    for i, juego in enumerate(plan.juegos):
        wilds = _wilds(plan)
        if wilds and juego.pure and len(juego.tiles) == CANASTA - 1:
            plan.add(i, wilds[:1])
            _grow(plan)
            return


def _spend(plan: Plan) -> None:
    """Every comodín that can go down: with two tiles that wait for a third, as a pierna of
    twos, or on the juego that loses the least."""
    while wilds := _wilds(plan):
        wild = wilds[0]
        new = _pair(plan.rest, wild) or arrange(wilds[:SMALLEST])
        if new is not None:
            plan.start(new)
        else:
            open_ = [i for i, j in enumerate(plan.juegos) if j.pure and extended(j.tiles, (wild,))]
            if not open_:
                return
            plan.add(min(open_, key=lambda i: _spoils(plan.juegos[i])), (wild,))
        _grow(plan)


def _spoils(juego: Juego) -> float:
    """What a comodín takes from a juego without one: the pure canasta it is, or may be."""
    size = len(juego.tiles)
    if size >= CANASTA:
        return PURE_BONUS
    return -50 if size == CANASTA - 1 else size


def _pair(rest: Sequence[Tile], wild: Tile) -> Juego | None:
    """Two tiles of the hand that make a juego with `wild`, the ones worth the most."""
    plain = [t for t in rest if not t.wild]
    best: Juego | None = None
    for i, a in enumerate(plain):
        for b in plain[i + 1 :]:
            if a.number == b.number or (a.color == b.color and _apart(a, b) <= 2):
                juego = arrange((a, b, wild))
                if juego and (best is None or total(juego.tiles) > total(best.tiles)):
                    best = juego
    return best


def _apart(a: Tile, b: Tile) -> int:
    """How far two tiles of a colour are, the 1 at either end."""
    far = abs(a.number - b.number)
    return min(far, TOP + 1 - max(a.number, b.number)) if 1 in (a.number, b.number) else far


def _lays(hand: Hand, seat: int, careless: bool) -> tuple[Lay, ...]:
    """What to put down now."""
    team = hand.config.team_of(seat)
    bought = hand.bought[team]
    plan = _start(hand, seat)
    if careless:
        _spend(plan)
        return _allowed(hand, seat, plan)
    if not plan.canastas:
        _finish(plan)
    if _wilds(plan):
        last = len(hand.mazo) <= LAST_TURNS * hand.config.players
        all_in = _start(hand, seat)
        _spend(all_in)
        out = len(all_in.rest) <= 1 and (not bought or all_in.canastas > 0)
        # Few tiles left: to the muerto sooner, or a canasta needs whatever there is.
        held = hand.hands[seat] if bought else all_in.rest
        few = len(held) <= FEW - 2 and not (bought and plan.canastas)
        if out or last or few:
            plan = all_in
    return _allowed(hand, seat, plan)


def _allowed(hand: Hand, seat: int, plan: Plan) -> tuple[Lay, ...]:
    """The plan's juegos, or as many of them as leave two tiles to go on if the seat can't run
    out of them (U8.3)."""
    lays = list(plan.lays())
    while lays and hand.refusal(seat, lays) is not None:
        smallest = min(lays, key=lambda lay: (len(lay.tiles), total(lay.tiles)))
        if smallest.meld is not None and len(smallest.tiles) > 1:
            fewer = next((x for x in _shorter(hand, seat, smallest)), None)
            if fewer is not None:
                lays[lays.index(smallest)] = fewer
                continue
        lays.remove(smallest)
    return tuple(lays)


def _shorter(hand: Hand, seat: int, lay: Lay) -> Iterable[Lay]:
    """`lay` with one tile less, where the juego still takes it."""
    assert lay.meld is not None
    old = hand.melds[hand.config.team_of(seat)][lay.meld].tiles
    for i in range(len(lay.tiles)):
        tiles = (*lay.tiles[:i], *lay.tiles[i + 1 :])
        if extended(old, tiles) is not None:
            yield Lay(tiles, lay.meld)


# --- the pozo -------------------------------------------------------------------------------


def _wants(hand: Hand, seat: int, careless: bool) -> bool:
    """Whether the pozo is worth taking: what goes down thanks to it against the tiles that
    stay in the hand."""
    if len(hand.pozo) == 1 and not _helps(hand, seat, careless):
        return False
    without, with_it = _start(hand, seat), _start(hand, seat, hand.pozo)
    down = len(hand.pozo) - (len(with_it.rest) - len(without.rest))
    if careless:
        return down > 0 and len(hand.pozo) <= 4
    junk = len(hand.pozo) - down
    gain = with_it.points - without.points
    stays = list((Counter(hand.pozo) & Counter(with_it.rest)).elements())
    for t in stays:
        gain += value(t) if t.wild else 5 * min(2, _friends(t, with_it.rest))
    cost = JUNK
    team = hand.config.team_of(seat)
    if len(without.rest) <= 3 and (not hand.bought[team] or without.canastas):
        cost *= 2  # about to run out of tiles
    if len(hand.mazo) <= LAST_TURNS * hand.config.players:
        cost *= 2
    return gain - cost * junk > 4


def _helps(hand: Hand, seat: int, careless: bool) -> bool:
    """Whether something goes down after taking the pozo. Two bots that took a single tile
    only to keep it could trade it for ever, without touching the mazo."""
    after = hand.copy()
    after.play(seat, Move("levantar"))
    return bool(_lays(after, seat, careless))


# --- throwing -------------------------------------------------------------------------------


def _friends(t: Tile, tiles: Iterable[Tile]) -> float:
    """How much `tiles` (with `t` among them) wait for a third with `t`."""
    near, own = 0.0, 0
    for x in tiles:
        if x == t:
            own += 1
        if x.wild and x.number != t.number:
            continue
        if x.number == t.number:
            near += 1
        elif x.color == t.color:
            near += {1: 1.0, 2: 0.6}.get(_apart(t, x), 0)
    return near - 1 if own else near


def _useless(hand: Hand, seat: int, t: Tile) -> bool:
    return not t.wild and _friends(t, hand.hands[seat]) == 0


def _throws(hand: Hand, seat: int, careless: bool, rng: random.Random) -> list[Tile]:
    """The tiles `seat` may throw, the best first."""
    options = hand.throwable(seat)
    if careless:
        return sorted(options, key=lambda t: (t.wild, rng.random()))
    team = hand.config.team_of(seat)
    rivals = [m.juego for m in hand.melds[1 - team]]
    ours = [m.juego for m in hand.melds[team]]
    held = hand.hands[seat]
    known = hand.known[(seat + 1) % hand.config.players]

    def cost(t: Tile) -> float:
        """How much throwing `t` would hurt: what the hand loses and what it gives away."""
        if t.wild and not (t.number == 2 and any(t in takes(j) for j in ours)):
            return 100 + value(t)
        mine = 12 * _friends(t, held) + (25 if any(t in takes(j) for j in ours) else 0)
        waits = [j for j in rivals if t in takes(j)]
        gift = max((10 + (25 if 4 <= len(j.tiles) < CANASTA else 0) for j in waits), default=0)
        gift += 6 * min(2, _friends(t, known))
        return mine + gift - value(t) / 3 + rng.random()

    costs = {t: cost(t) for t in options}
    return sorted(options, key=lambda t: costs[t])


# --- playing a choice on --------------------------------------------------------------------


def _options(hand: Hand, seat: int, first: Move, rng: random.Random) -> list[Move]:
    """The choices worth weighing against `first`, what the rules of thumb say."""
    match first.kind:
        case "robar" | "levantar":
            worth_it = len(hand.pozo) > 1 or (hand.pozo and _helps(hand, seat, False))
            return [Move("robar"), Move("levantar")] if worth_it else []
        case "tirar":
            return [Move("tirar", tile=t) for t in _throws(hand, seat, False, rng)[:THROWS]]
        case "bajar":
            plain, spent = _start(hand, seat), _start(hand, seat)
            _spend(spent)
            out = [Move("tirar", tile=_throws(hand, seat, False, rng)[0])]
            for plan in (plain, spent):
                lays = _allowed(hand, seat, plan)
                if lays:
                    out.append(Move("bajar", lays))
            return out
        case _:
            return []


def _search(hand: Hand, seat: int, options: list[Move], rng: random.Random) -> Move:
    """The option that leaves `seat`'s side the furthest ahead a few turns later, by rules of
    thumb, over `WORLDS` deals of the hidden tiles. Those are few, so another option replaces
    the first only when it does better by more than luck explains."""
    gains: list[list[float]] = [[] for _ in options]
    for _ in range(WORLDS):
        world = _deal_hidden(hand, seat, rng)
        scores = [_play_on(world.copy(), seat, move, rng) for move in options]
        for gain, score in zip(gains, scores, strict=True):
            gain.append(score - scores[0])
    best, edge = options[0], 0.0
    for move, gain in zip(options[1:], gains[1:], strict=True):
        ahead = mean(gain) - SURE * stdev(gain) / WORLDS**0.5
        if ahead > edge:
            best, edge = move, ahead
    return best


def _deal_hidden(hand: Hand, seat: int, rng: random.Random) -> Hand:
    """A copy of `hand` where the tiles `seat` can't see are dealt again: each player keeps
    the ones everyone knows they hold."""
    world = hand.copy()
    others = [s for s in range(hand.config.players) if s != seat]
    hidden = [*hand.mazo, *(t for muerto in hand.muertos for t in muerto)]
    for s in others:
        rest = list(hand.hands[s])
        for t in hand.known[s]:
            rest.remove(t)
        hidden += rest
    hidden.sort(key=order)
    rng.shuffle(hidden)
    for s in others:
        need = len(hand.hands[s]) - len(hand.known[s])
        world.hands[s] = [*hand.known[s], *(hidden.pop() for _ in range(need))]
    world.muertos = [[hidden.pop() for _ in muerto] for muerto in hand.muertos]
    world.mazo = hidden
    return world


def _play_on(world: Hand, seat: int, move: Move, rng: random.Random) -> float:
    """How far `seat`'s side is ahead a few turns after `move`."""
    team = world.config.team_of(seat)
    world.play(seat, move)
    turns, at = ROUNDS * world.config.players, seat
    while world.to_act is not None and turns:
        world.play(world.to_act, _play(world, world.to_act, False, rng))
        if world.to_act != at:
            turns, at = turns - 1, world.to_act if world.to_act is not None else at
    if world.result is not None:
        counts = world.result.counts
        return counts[team].points - counts[1 - team].points
    return _stands(world, team) - _stands(world, 1 - team)


def _stands(hand: Hand, team: int) -> float:
    """What a side's position is worth in the middle of a hand."""
    config = hand.config
    juegos = [m.juego for m in hand.melds[team]]
    points = float(sum(j.bonus + total(j.tiles) for j in juegos))
    room = min(1.0, len(hand.mazo) / (6 * config.players))  # the turns left to use
    for j in juegos:
        missing = CANASTA - len(j.tiles)
        if missing > 0:
            points += room * (120 if j.pure else 70) * (0.0, 0.6, 0.35, 0.15, 0.05)[missing]
    hands = [hand.hands[s] for s in range(config.players) if config.team_of(s) == team]
    points -= (1 - 0.6 * room) * sum(total(x) for x in hands)
    if not hand.bought[team]:
        points -= 100 * (1 - 0.5 * room) + 6 * min(len(x) for x in hands)
    elif any(j.canasta for j in juegos):
        points += room * max(0, 60 - 8 * min(len(x) for x in hands))
    return points
