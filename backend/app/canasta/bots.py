"""Canasta's server bots, at three levels, each choosing from what its seat may know: its
cards, the melds on the table, the pile (everyone saw every card go into it), how many cards
the others hold and which ones they took with the pile.

- `easy`: puts down whatever it can, jokers included, takes only a big pile and throws
  almost any card.
- `normal`: takes a pile with more cards than a draw, keeps its pairs, uses jokers to
  finish canastas and doesn't throw what the next player has on the table.
- `hard`: also counts the cards seen to throw what nobody waits for, blocks a big pile
  with a black three or freezes it, and weighs what matters most (taking the pile, what to
  throw, whether to cut) by dealing the hidden cards in ways that fit what was seen and
  playing each choice out to the end of the hand.
"""

import random
from collections.abc import Sequence
from dataclasses import dataclass
from enum import StrEnum
from statistics import mean, stdev

from app.canasta.cards import Card, is_black_three, is_wild, order, total, value
from app.canasta.game import Hand, Move, Phase
from app.canasta.melds import CANASTA, MAX_WILDS, Lay, Meld, by_number, opening

WORLDS = 12  # deals of the hidden cards `hard` tries
THROWS = 3  # the discards it weighs, the best ones at first sight
SURE = 1.0  # standard errors another choice has to be ahead by
ASK_FROM = 7  # cards the partner holds for a bot to ask before it cuts
YES_UP_TO = 60  # points in the hand with which a bot still says yes


class CanastaLevel(StrEnum):
    EASY = "easy"
    NORMAL = "normal"
    HARD = "hard"


@dataclass(frozen=True)
class Style:
    careless: bool = False  # any card out, jokers anywhere, and only a big pile taken
    counts: bool = False  # counts the cards seen, blocks and freezes


STYLES = {
    CanastaLevel.EASY: Style(careless=True),
    CanastaLevel.NORMAL: Style(),
    CanastaLevel.HARD: Style(counts=True),
}


def choose(hand: Hand, seat: int, level: CanastaLevel, rng: random.Random) -> Move:
    """The bot's move for `seat`, always one the rules allow."""
    style = STYLES[level]
    first = _play(hand, seat, style, rng)
    if level != CanastaLevel.HARD:
        return first
    others = [m for m in _options(hand, seat, first, style, rng) if m != first]
    return _search(hand, seat, [first, *others], style, rng) if others else first


def _play(hand: Hand, seat: int, style: Style, rng: random.Random) -> Move:
    """A move by rules of thumb."""
    if hand.phase == Phase.ANSWER:
        return Move("answer", yes=total(hand.hands[seat]) <= YES_UP_TO)
    if hand.phase == Phase.DRAW:
        ways = hand.takes(seat)
        if ways and _wants(hand, ways[0], style):
            return Move("take", ways[0])
        return Move("draw") if hand.stock else Move("finish")
    if hand.way_out(seat) is not None:
        return _cut(hand, seat)
    lays = _lays(hand, seat, style)
    if lays:
        return Move("lay", lays)
    return Move("discard", card=_throws(hand, seat, style, rng)[0])


def _cut(hand: Hand, seat: int) -> Move:
    """Cutting, or asking first if the partner holds many cards."""
    partner = hand.config.partner(seat)
    crowded = partner is not None and len(hand.hands[partner]) >= ASK_FROM
    return Move("ask" if crowded and hand.can_ask(seat) else "cut")


def _wants(hand: Hand, lays: tuple[Lay, ...], style: Style) -> bool:
    """Whether the pile is worth taking with `lays`: more cards than a draw gives, and two
    more for each joker it costs."""
    if style.careless:
        return len(hand.pile) >= 6
    wilds = sum(1 for lay in lays for c in lay.cards if is_wild(c))
    return not hand.stock or len(hand.pile) > hand.config.draws + 2 * wilds


# --- playing the hand out -------------------------------------------------------------------


def _options(hand: Hand, seat: int, first: Move, style: Style, rng: random.Random) -> list[Move]:
    """The choices worth weighing against `first`, what the rules of thumb say."""
    match first.kind:
        case "answer":
            return [Move("answer", yes=not first.yes)]
        case "draw" | "finish" | "take":
            pass_by = Move("draw") if hand.stock else Move("finish")
            return [pass_by, *(Move("take", lays) for lays in hand.takes(seat))]
        case "cut" | "ask" if len(hand.hands[seat]) > 1:
            # Going on, for more canastas.
            lays = _lays(hand, seat, style)
            if lays:
                return [Move("lay", lays)]
            return [Move("discard", card=_throws(hand, seat, style, rng)[0])]
        case "discard":
            return [Move("discard", card=c) for c in _throws(hand, seat, style, rng)[:THROWS]]
        case _:
            return []


def _search(hand: Hand, seat: int, options: list[Move], style: Style, rng: random.Random) -> Move:
    """The option that leaves `seat`'s side the furthest ahead when the hand is played out by
    rules of thumb, over `WORLDS` deals of the hidden cards. Those are few, so another option
    replaces the first only when it does better by more than luck explains."""
    gains: list[list[float]] = [[] for _ in options]
    for _ in range(WORLDS):
        world = _deal_hidden(hand, seat, rng)
        scores = [_play_out(world.copy(), seat, move, style, rng) for move in options]
        for gain, score in zip(gains, scores, strict=True):
            gain.append(score - scores[0])
    best, edge = options[0], 0.0
    for move, gain in zip(options[1:], gains[1:], strict=True):
        ahead = mean(gain) - SURE * stdev(gain) / WORLDS**0.5
        if ahead > edge:
            best, edge = move, ahead
    return best


def _deal_hidden(hand: Hand, seat: int, rng: random.Random) -> Hand:
    """A copy of `hand` where the cards `seat` can't see are dealt again: each player keeps
    the ones everyone knows they hold."""
    world = hand.copy()
    others = [s for s in range(hand.config.players) if s != seat]
    hidden = list(hand.stock)
    for s in others:
        rest = list(hand.hands[s])
        for c in hand.known[s]:
            rest.remove(c)
        hidden += rest
    rng.shuffle(hidden)
    reds = [c for c in hidden if c.number == 3 and not is_black_three(c)]
    plain = [c for c in hidden if c.number != 3 or is_black_three(c)]
    for s in others:
        need = len(hand.hands[s]) - len(hand.known[s])
        world.hands[s] = [*hand.known[s], *(plain.pop() for _ in range(need))]
    world.stock = [*plain, *reds]  # a red three is never in a hand
    rng.shuffle(world.stock)
    return world


def _play_out(world: Hand, seat: int, move: Move, style: Style, rng: random.Random) -> float:
    """What `seat`'s side gains over the best of the others if it makes `move` here."""
    extra = 0
    if move.kind == "answer" and move.yes:
        # The partner knows how to cut, but not with the cards dealt here: they all go down.
        asker = world.config.partner(seat)
        assert asker is not None
        extra, world.hands[asker] = total(world.hands[asker]), []
        world.end(asker)
    else:
        world.play(seat, move)
    while world.to_act is not None:
        world.play(world.to_act, _play(world, world.to_act, style, rng))
    assert world.result is not None
    points = [c.points for c in world.result.counts]
    team = world.config.team_of(seat)
    return extra + points[team] - max(p for t, p in enumerate(points) if t != team)


# --- putting cards down ---------------------------------------------------------------------


def _lays(hand: Hand, seat: int, style: Style) -> tuple[Lay, ...]:
    """What to put down now, leaving two cards to go on (T5.4)."""
    team, cards = hand.config.team_of(seat), hand.hands[seat]
    if not hand.opened(team):
        found = opening(cards, hand.to_open(team))
        if found is None or sum(len(x.cards) for x in found) > len(cards) - 2:
            return ()
        return tuple(found)
    melds = hand.melds[team]
    lays = {n: list(held) for n, held in by_number(cards).items() if n in melds or len(held) >= 3}
    wilds = sorted((c for c in cards if is_wild(c)), key=value)
    if style.careless:
        _spend(melds, lays, wilds)
    else:
        _complete(melds, lays, wilds)
    return _leaving_two(melds, lays, len(cards))


def _after(melds: dict[int, Meld], lays: dict[int, list[Card]], n: int) -> tuple[int, int]:
    """How many cards, and jokers, the meld of `n` would have."""
    cards = [*(melds[n].cards if n in melds else []), *lays.get(n, [])]
    return len(cards), sum(1 for c in cards if is_wild(c))


def _complete(melds: dict[int, Meld], lays: dict[int, list[Card]], wilds: list[Card]) -> None:
    """Jokers only where they finish a canasta, the closest first."""
    sizes = {n: _after(melds, lays, n) for n in sorted({*melds, *lays})}
    for n, (size, used) in sorted(sizes.items(), key=lambda x: -x[1][0]):
        gap = CANASTA - size
        if 0 < gap <= min(len(wilds), MAX_WILDS - used):
            lays.setdefault(n, []).extend(wilds[:gap])
            del wilds[:gap]


def _spend(melds: dict[int, Meld], lays: dict[int, list[Card]], wilds: list[Card]) -> None:
    """A joker on the first meld that takes it."""
    for n in sorted({*melds, *lays}):
        if wilds and _after(melds, lays, n)[1] < MAX_WILDS:
            lays.setdefault(n, []).append(wilds[0])
            return


def _leaving_two(melds: dict[int, Meld], lays: dict[int, list[Card]], held: int) -> tuple[Lay, ...]:
    """`lays` cut down until two cards stay in the hand: what makes a canasta first, then
    what is worth the most."""
    wanted = sorted(lays, key=lambda n: (_after(melds, lays, n)[0] < CANASTA, -total(lays[n])))
    room, out = held - 2, []
    for n in wanted:
        cards = lays[n][:room] if n in melds else lays[n]
        if cards and len(cards) <= room:
            out.append(Lay(n, tuple(cards)))
            room -= len(cards)
    return tuple(out)


# --- throwing -------------------------------------------------------------------------------


def _throws(hand: Hand, seat: int, style: Style, rng: random.Random) -> list[Card]:
    """The cards of the hand, the best to throw first."""
    options = sorted(set(hand.hands[seat]), key=order)
    if style.careless:
        return sorted(options, key=lambda c: (is_wild(c), rng.random()))
    cost = {c: _cost(hand, seat, c, style) + rng.random() for c in options}
    return sorted(options, key=lambda c: cost[c])


def _cost(hand: Hand, seat: int, c: Card, style: Style) -> float:
    """How much throwing `c` would hurt: what the hand loses and what it may give away."""
    config = hand.config
    team, cards = config.team_of(seat), hand.hands[seat]
    pile = total(hand.pile) + 5 * len(hand.pile)  # what the next player would take
    if is_wild(c):
        # Freezing is worth a joker only for a big pile the rivals could take and we can't.
        rivals = any(hand.opened(t) for t in range(config.teams) if t != team)
        freeze = style.counts and rivals and not hand.frozen and not hand.opened(team)
        return 90 - (min(60, pile / 2) if freeze else 0) + value(c)
    if is_black_three(c):
        # It stops the next player: kept for a pile worth stopping.
        return 25 - pile if style.counts else 5
    same = sum(1 for x in cards if x.number == c.number and not is_wild(x))
    kept = {1: 0, 2: 25}.get(same, 40) + (30 if c.number in hand.melds[team] else 0)
    return kept - value(c) / 5 + _danger(hand, seat, c, style) * (20 + pile)


def _danger(hand: Hand, seat: int, c: Card, style: Style) -> float:
    """How likely the next player is to take the pile with `c` on top, 0 to 1."""
    after = (seat + 1) % hand.config.players
    team = hand.config.team_of(after)
    if not hand.frozen_for(team) and c.number in hand.melds[team]:
        return 1
    if not style.counts:
        return 0.1
    if sum(1 for x in hand.known[after] if x.number == c.number) >= 2:
        return 1
    down = [x for melds in hand.melds for m in melds.values() for x in m.cards]
    seen: Sequence[Card] = [*hand.hands[seat], *hand.pile, *down]
    unseen = 8 - sum(1 for x in seen if x.number == c.number and not is_wild(x))
    # How many the next player holds, on average.
    held = len(hand.hands[after]) * unseen / max(1, 108 - len(seen))
    pair = min(1.0, held * held / 2)
    single = 0.0 if hand.frozen_for(team) else min(1.0, held) / 4  # with a joker
    return min(1.0, pair + single)
