"""Burako: a hand (deal, turns, the muertos, the close or the end of the mazo) and a partida
(hands to the target).

Rules cited as (U5.2) are in `docs/reglamento-burako.md`.
"""

from __future__ import annotations

import random
from collections import Counter
from collections.abc import Sequence
from dataclasses import dataclass, field
from enum import StrEnum
from typing import Literal

from app.burako.melds import Lay, Meld, arrange, extended
from app.burako.tiles import Tile, order, shuffled, total

TARGETS = (1500, 2000, 3000)  # (U11.1)
MUERTO = 11  # (U3.2)
CLOSE_POINTS = 100  # (U10.3)
NO_MUERTO_POINTS = 100  # (U10.4)


class BurakoFormat(StrEnum):
    """Who plays (U2.1)."""

    PAREJAS = "parejas"  # 2 v 2, partners across
    MANO_A_MANO = "mano_a_mano"  # 1 v 1


@dataclass(frozen=True)
class Config:
    format: BurakoFormat = BurakoFormat.PAREJAS
    target: int = 3000  # (U11.1)

    def __post_init__(self) -> None:
        if self.target not in TARGETS:
            raise ValueError(f"target must be one of {TARGETS}")

    @property
    def pairs(self) -> bool:
        return self.format == BurakoFormat.PAREJAS

    @property
    def players(self) -> int:
        return 4 if self.pairs else 2

    @property
    def teams(self) -> int:
        return 2

    def team_of(self, seat: int) -> int:
        """Partners sit across (U2.1): seats 0 and 2, 1 and 3."""
        return seat % 2

    @property
    def hand_size(self) -> int:
        """(U3.1)"""
        return 11 if self.pairs else 12


class BurakoError(Exception):
    """A move the rules don't allow."""


class Phase(StrEnum):
    ROBAR = "robar"  # `to_act` takes a tile of the mazo or the whole pozo
    JUGAR = "jugar"  # and then puts tiles down and throws one
    TERMINADA = "terminada"


Kind = Literal["robar", "levantar", "cambiar", "bajar", "tirar"]


@dataclass(frozen=True)
class Move:
    """- robar: from the mazo
    - levantar: the pozo
    - cambiar: the hand's first tile goes to the pozo for another (U4.2)
    - bajar: `lays`
    - tirar: `tile`
    """

    kind: Kind
    lays: tuple[Lay, ...] = ()
    tile: Tile | None = None


@dataclass(frozen=True)
class Event:
    """What happened, for the views and the log.

    - reparto: a deal (`seat` starts)
    - robar: `seat` drew from the mazo (its tile is private)
    - levantar: `seat` took the pozo, `tiles`
    - cambiar: `seat` threw `tiles[0]` and drew another
    - bajar: `seat` put `tiles` in its side's juego number `meld`
    - canasta: that juego became one, `pure` or not
    - tirar: `seat` threw `tiles[0]`
    - muerto: `seat` took its side's, `direct` (in the same turn) or not
    - cerrar: `seat` went out
    - sin_mazo: the hand ended without a close
    - fin_mano: `points` each team scored
    """

    kind: str
    seat: int | None = None
    tiles: tuple[Tile, ...] = ()
    meld: int | None = None
    pure: bool | None = None
    direct: bool | None = None
    points: tuple[int, ...] = ()


@dataclass(frozen=True)
class Count:
    """What a team scored in a hand (U10)."""

    tiles: int = 0  # put down
    canastas: int = 0  # the prizes
    close: int = 0
    muerto: int = 0  # below 0 if it never took it
    left: int = 0  # the tiles still in hand, to take away

    @property
    def points(self) -> int:
        return self.tiles + self.canastas + self.close + self.muerto - self.left


@dataclass(frozen=True)
class Result:
    closer: int | None  # who went out; None: the mazo ran out
    void: bool  # nobody had a canasta: it is played again (U9.2)
    counts: tuple[Count, ...]  # by team
    left: tuple[tuple[Tile, ...], ...]  # the tiles each seat was left with


@dataclass
class Hand:
    """One hand: from the deal to the close or the end of the mazo (U3 to U10). `starter`
    plays first."""

    config: Config
    rng: random.Random
    starter: int = 0
    mazo: list[Tile] = field(default_factory=list)
    pozo: list[Tile] = field(default_factory=list)  # the last is on top
    muertos: list[list[Tile]] = field(default_factory=list)  # the ones nobody took
    hands: list[list[Tile]] = field(default_factory=list)
    melds: list[list[Meld]] = field(default_factory=list)  # by team, in the order laid
    bought: list[bool] = field(default_factory=list)  # each team, its muerto
    to_act: int | None = None
    phase: Phase = Phase.ROBAR
    # Tiles everyone saw each seat take with the pozo and not play since.
    known: list[list[Tile]] = field(default_factory=list)
    events: list[Event] = field(default_factory=list)
    result: Result | None = None
    drawn: list[Tile] = field(default_factory=list)  # what `to_act` just took
    can_swap: bool = False  # the starter may still change its first tile (U4.2)
    barred: Tile | None = None  # the only tile of the pozo just taken (U4.5)
    _first: bool = True  # nobody ended a turn yet

    def __post_init__(self) -> None:
        n, teams = self.config.players, self.config.teams
        self.mazo = shuffled(self.rng)
        take = lambda count: [self.mazo.pop() for _ in range(count)]  # noqa: E731
        self.hands = [take(self.config.hand_size) for _ in range(n)]
        self.muertos = [take(MUERTO) for _ in range(teams)]
        self.melds = [[] for _ in range(teams)]
        self.bought = [False] * teams
        self.known = [[] for _ in range(n)]
        self.events.append(Event("reparto", self.starter))
        self.to_act = self.starter

    # --- reading ------------------------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.result is not None

    def canastas(self, team: int) -> int:
        return sum(m.canasta for m in self.melds[team])

    def can_close(self, team: int) -> bool:
        """Whether the team may run out of tiles for good (U8.1)."""
        return self.bought[team] and self.canastas(team) > 0

    def throwable(self, seat: int) -> list[Tile]:
        """The tiles `seat` may throw, each once (U4.5)."""
        tiles = sorted(set(self.hands[seat]), key=order)
        return [t for t in tiles if t != self.barred] or tiles

    def refusal(self, seat: int, lays: Sequence[Lay]) -> str | None:
        """Why `lays` can't go down from the hand of `seat`, or None if they can (U5)."""
        team, tiles = self.config.team_of(seat), self.hands[seat]
        melds = self.melds[team]
        if not lays or any(not lay.tiles for lay in lays):
            return "nothing to put down"
        onto = [lay.meld for lay in lays if lay.meld is not None]
        if len(set(onto)) < len(onto) or any(not 0 <= i < len(melds) for i in onto):
            return "there is no such juego"
        if Counter(t for lay in lays for t in lay.tiles) - Counter(tiles):
            return "you don't have those tiles"
        canasta = self.canastas(team) > 0
        for lay in lays:
            if lay.meld is None:
                juego = arrange(lay.tiles)
            else:
                juego = extended(melds[lay.meld].tiles, lay.tiles)
            if juego is None:
                return "those tiles don't make a juego"
            canasta = canasta or juego.canasta
        left = len(tiles) - sum(len(lay.tiles) for lay in lays)
        if left < 2 and self.bought[team] and not canasta:
            return "you need a canasta to close: keep two tiles to go on"  # (U8.3)
        return None

    def copy(self) -> Hand:
        """The same hand to try moves on, without its past events."""
        out = object.__new__(Hand)
        out.__dict__.update(self.__dict__)
        for name in ("mazo", "pozo", "bought", "drawn"):
            setattr(out, name, list(getattr(self, name)))
        for name in ("hands", "known", "muertos"):
            setattr(out, name, [list(tiles) for tiles in getattr(self, name)])
        out.melds = [[Meld(list(m.tiles)) for m in melds] for melds in self.melds]
        out.events = []
        return out

    # --- playing ------------------------------------------------------------------------

    def play(self, seat: int, move: Move) -> None:
        if self.finished:
            raise BurakoError("the hand is over")
        if seat != self.to_act:
            raise BurakoError("not your turn")
        phase = Phase.ROBAR if move.kind in ("robar", "levantar") else Phase.JUGAR
        if phase != self.phase:
            raise BurakoError(f"you can't {move.kind} now")
        match move.kind:
            case "robar":
                self._draw(seat)
            case "levantar":
                self._take(seat)
            case "cambiar":
                self._swap(seat)
            case "bajar":
                self._lay_down(seat, move.lays)
            case "tirar":
                self._throw(seat, move.tile)

    def _draw(self, seat: int) -> None:
        """(U4.1). The mazo always has a tile here: the hand ends with its last one (U9.1)."""
        self.drawn = [self.mazo.pop()]
        self.hands[seat] += self.drawn
        self.events.append(Event("robar", seat))
        self.phase, self.can_swap = Phase.JUGAR, self._first

    def _take(self, seat: int) -> None:
        if not self.pozo:
            raise BurakoError("the pozo is empty")
        self.drawn, self.pozo = self.pozo, []
        self.barred = self.drawn[0] if len(self.drawn) == 1 else None  # (U4.5)
        self.hands[seat] += self.drawn
        self.known[seat] += self.drawn
        self.events.append(Event("levantar", seat, tuple(self.drawn)))
        self.phase = Phase.JUGAR

    def _swap(self, seat: int) -> None:
        if not self.can_swap:
            raise BurakoError("only the first tile of the hand can be changed")
        thrown = self.drawn[0]
        self._drop(seat, thrown)
        self.pozo.append(thrown)
        self.drawn = [self.mazo.pop()]
        self.hands[seat] += self.drawn
        self.can_swap = False
        self.events.append(Event("cambiar", seat, (thrown,)))

    def _lay_down(self, seat: int, lays: Sequence[Lay]) -> None:
        why = self.refusal(seat, lays)
        if why is not None:
            raise BurakoError(why)
        self.can_swap = False
        melds = self.melds[self.config.team_of(seat)]
        for lay in lays:
            for t in lay.tiles:
                self._drop(seat, t)
            index = lay.meld if lay.meld is not None else len(melds)
            if lay.meld is None:
                melds.append(Meld())
            meld = melds[index]
            was = meld.canasta
            meld.tiles += lay.tiles
            self.events.append(Event("bajar", seat, lay.tiles, index))
            if meld.canasta and not was:
                self.events.append(Event("canasta", seat, meld=index, pure=meld.juego.pure))
        if not self.hands[seat]:
            self._run_out(seat, direct=True)

    def _drop(self, seat: int, t: Tile) -> None:
        self.hands[seat].remove(t)
        if t in self.known[seat]:
            self.known[seat].remove(t)

    def _throw(self, seat: int, t: Tile | None) -> None:
        tiles, team = self.hands[seat], self.config.team_of(seat)
        if t is None or t not in tiles:
            raise BurakoError("you don't have that tile")
        if t not in self.throwable(seat):
            raise BurakoError("you just took that tile: throw another")  # (U4.5)
        if len(tiles) == 1 and self.bought[team] and not self.canastas(team):
            raise BurakoError("you need a canasta to close")  # (U8.1)
        self._drop(seat, t)
        self.pozo.append(t)
        self.events.append(Event("tirar", seat, (t,)))
        if not tiles:
            self._run_out(seat, direct=False)
        if self.finished:
            return
        self.drawn, self.can_swap, self.barred, self._first = [], False, None, False
        self.to_act, self.phase = (seat + 1) % self.config.players, Phase.ROBAR
        if not self.mazo:
            self._end(None)  # (U9.1)

    def _run_out(self, seat: int, direct: bool) -> None:
        """No tiles left: the muerto (U7) or the close (U8)."""
        team = self.config.team_of(seat)
        if self.bought[team]:
            self._end(seat)
            return
        self.bought[team] = True
        self.hands[seat] = self.muertos.pop()
        self.drawn, self.barred = [], None
        self.events.append(Event("muerto", seat, direct=direct))

    # --- the end ------------------------------------------------------------------------

    def _end(self, closer: int | None) -> None:
        """Close the hand and count it: `closer` went out, or the mazo ran out."""
        self.events.append(Event("sin_mazo" if closer is None else "cerrar", closer))
        teams = range(self.config.teams)
        void = not any(self.canastas(t) for t in teams)  # (U9.2)
        counts = tuple(Count() if void else self._count(t, closer) for t in teams)
        self.to_act, self.phase, self.drawn = None, Phase.TERMINADA, []
        left = tuple(tuple(sorted(h, key=order)) for h in self.hands)
        self.result = Result(closer, void, counts, left)
        self.events.append(Event("fin_mano", closer, points=tuple(c.points for c in counts)))

    def _count(self, team: int, closer: int | None) -> Count:
        """(U10)"""
        melds = self.melds[team]
        closed = closer is not None and self.config.team_of(closer) == team
        seats = [s for s in range(self.config.players) if self.config.team_of(s) == team]
        return Count(
            tiles=sum(total(m.tiles) for m in melds),
            canastas=sum(m.juego.bonus for m in melds),
            close=CLOSE_POINTS if closed else 0,
            muerto=0 if self.bought[team] else -NO_MUERTO_POINTS,
            left=sum(total(self.hands[s]) for s in seats),
        )


@dataclass
class Partida:
    """Hands to the target (U11)."""

    config: Config
    rng: random.Random
    score: list[int] = field(default_factory=list)
    hand: Hand | None = None
    history: list[Result] = field(default_factory=list)
    winner: int | None = None  # a team

    def __post_init__(self) -> None:
        self.score = [0] * self.config.teams

    @property
    def finished(self) -> bool:
        return self.winner is not None

    def deal(self) -> Hand:
        """The next hand; whoever follows the last starter starts (U2.2), or the same one
        after a hand that didn't count (U9.2)."""
        if self.finished:
            raise BurakoError("the partida is over")
        if self.hand is None:
            starter = self.rng.randrange(self.config.players)
        elif self.hand.result is None:
            raise BurakoError("the hand is still being played")
        else:
            starter = (self.hand.starter + (not self.hand.result.void)) % self.config.players
        self.hand = Hand(self.config, self.rng, starter)
        return self.hand

    def close(self) -> None:
        """Add a finished hand's points and see whether someone won (U11.2)."""
        hand = self.hand
        if hand is None or hand.result is None:
            raise BurakoError("no finished hand to close")
        if self.history and self.history[-1] is hand.result:
            return
        self.history.append(hand.result)
        for team, count in enumerate(hand.result.counts):
            self.score[team] += count.points
        best = max(self.score)
        if best >= self.config.target and self.score.count(best) == 1:
            self.winner = self.score.index(best)
