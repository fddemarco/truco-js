"""Dominó: a hand (deal, salida, turns, dominó or cierre) and a partida (hands to the target).

Rules cited as (D5.2) are in `docs/reglamento-domino.md`.
"""

from __future__ import annotations

import random
from dataclasses import dataclass, field
from enum import StrEnum
from typing import Literal

from app.domino.tiles import Tile, full_set, pips

TARGETS = (50, 100)  # (D8.1)


class DominoFormat(StrEnum):
    """Who plays (D2.1): everyone alone, or a pair against a pair."""

    MANO_A_MANO = "mano_a_mano"  # 1 v 1
    PAREJAS = "parejas"  # 2 v 2, partners across
    TRES = "tres"  # three alone
    CUATRO = "cuatro"  # four alone


PLAYERS = {
    DominoFormat.MANO_A_MANO: 2,
    DominoFormat.PAREJAS: 4,
    DominoFormat.TRES: 3,
    DominoFormat.CUATRO: 4,
}


class Side(StrEnum):
    """An end of the line."""

    IZQUIERDA = "izquierda"
    DERECHA = "derecha"


@dataclass(frozen=True)
class Config:
    format: DominoFormat = DominoFormat.MANO_A_MANO
    target: int = 100  # (D8.1)

    def __post_init__(self) -> None:
        if self.target not in TARGETS:
            raise ValueError(f"target must be one of {TARGETS}")

    @property
    def players(self) -> int:
        return PLAYERS[self.format]

    @property
    def pairs(self) -> bool:
        return self.format == DominoFormat.PAREJAS

    @property
    def teams(self) -> int:
        return 2 if self.pairs else self.players

    def team_of(self, seat: int) -> int:
        """Partners sit across (D2.1): seats 0 and 2, 1 and 3."""
        return seat % 2 if self.pairs else seat

    @property
    def hand_size(self) -> int:
        """(D3.1, D3.2)"""
        return 7 if self.pairs or self.players == 2 else 8 - self.players

    @property
    def reserve(self) -> int:
        """The tiles that are never drawn (D5.4)."""
        if self.pairs:
            return 0
        return 2 if self.players == 2 else 1


class DominoError(Exception):
    """A move the rules don't allow."""


@dataclass(frozen=True)
class Move:
    """`jugar` puts `tile` at `side`; `robar` draws one from the pozo; `pasar` says paso."""

    kind: Literal["jugar", "robar", "pasar"]
    tile: Tile | None = None
    side: Side | None = None


ROBAR = Move("robar")
PASAR = Move("pasar")


@dataclass(frozen=True)
class Event:
    """What happened, for the views and the log.

    - reparto: a deal (`seat` opens the hand)
    - jugar: `seat` put `tile` at `side`
    - robar: `seat` drew from the pozo (which tile is private)
    - pasar: `seat` could neither play nor draw
    - domino: `seat` put its last tile down
    - cierre: nobody can play any more
    - fin_mano: `points` each team scored, `team` the hand's winner (None: a tie)
    """

    kind: str
    seat: int | None = None
    tile: Tile | None = None
    side: Side | None = None
    points: tuple[int, ...] = ()
    team: int | None = None


@dataclass(frozen=True)
class Result:
    """How a hand ended (D6) and what it scored (D7)."""

    out: int | None  # who went out; None: a cierre
    winner: int | None  # a team; None: a tie (D6.4)
    points: tuple[int, ...]  # scored, by team
    left: tuple[tuple[Tile, ...], ...]  # the tiles each seat was left with


def settle(config: Config, hands: list[list[Tile]], out: int | None) -> tuple[int | None, int]:
    """The team that wins the hand and what it scores: `out` went out, or it is a cierre
    (D6, D7)."""
    totals = [0] * config.teams
    for seat, tiles in enumerate(hands):
        totals[config.team_of(seat)] += pips(tiles)
    if out is not None:
        winner = config.team_of(out)  # (D6.1)
        # What its own side holds doesn't count (D7.1).
        return winner, sum(totals) - totals[winner]
    lowest = min(totals)
    if totals.count(lowest) > 1:
        return None, 0  # (D6.4)
    winner = totals.index(lowest)  # (D6.3)
    rivals = sum(totals) - lowest
    if config.pairs:
        return winner, rivals  # (D7.2)
    return winner, rivals - lowest * (config.teams - 1)  # the difference with each (D7.2)


@dataclass
class Hand:
    """One hand: from the deal to dominó or cierre (D3 to D7). `opener` leads with any tile
    (D4.2); None: whoever holds the highest double leads with it (D4.1)."""

    config: Config
    rng: random.Random
    opener: int | None = None
    hands: list[list[Tile]] = field(default_factory=list)
    pozo: list[Tile] = field(default_factory=list)
    # The line from left to right, each tile's numbers as they lie.
    line: list[tuple[int, int]] = field(default_factory=list)
    first: int = 0  # where the salida is in `line`
    salida: Tile | None = None  # the tile that has to open the hand, if one has to
    to_act: int | None = None
    # Numbers each seat showed it doesn't have, by drawing or passing: everyone saw it.
    lacks: list[set[int]] = field(default_factory=list)
    events: list[Event] = field(default_factory=list)
    result: Result | None = None

    def __post_init__(self) -> None:
        n, size = self.config.players, self.config.hand_size
        tiles = full_set()
        self.rng.shuffle(tiles)
        self.hands = [sorted(tiles[i * size : (i + 1) * size]) for i in range(n)]
        self.pozo = tiles[n * size :]
        self.lacks = [set() for _ in range(n)]
        if self.opener is None:
            self.salida = max(
                (t for hand in self.hands for t in hand), key=lambda t: (t.double, t.b, t.a)
            )
            self.opener = next(s for s, hand in enumerate(self.hands) if self.salida in hand)
        self.to_act = self.opener
        self.events.append(Event("reparto", self.opener))

    # --- reading ------------------------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.result is not None

    @property
    def ends(self) -> tuple[int, int] | None:
        """The numbers at both ends; None before the salida."""
        return (self.line[0][0], self.line[-1][1]) if self.line else None

    @property
    def drawable(self) -> int:
        """How many tiles can still be drawn (D5.4)."""
        return max(0, len(self.pozo) - self.config.reserve)

    def fits(self, tile: Tile) -> bool:
        ends = self.ends
        return ends is None or tile.has(ends[0]) or tile.has(ends[1])

    def legal(self, seat: int) -> list[Move]:
        """The moves of `seat` now: each tile at each end it fits; if none does, drawing;
        if it can't draw, passing (D5)."""
        if self.finished or seat != self.to_act:
            return []
        ends = self.ends
        if ends is None:
            tiles = [self.salida] if self.salida is not None else self.hands[seat]  # (D4)
            return [Move("jugar", t, Side.DERECHA) for t in tiles]
        moves = [
            Move("jugar", t, side)
            for t in self.hands[seat]
            for side, end in zip(Side, ends, strict=True)
            if t.has(end)
        ]
        if moves:
            return moves  # (D5.2)
        return [ROBAR] if self.drawable else [PASAR]  # (D5.3, D5.5)

    # --- playing ------------------------------------------------------------------------

    def play(self, seat: int, move: Move) -> None:
        if self.finished:
            raise DominoError("the hand is over")
        if seat != self.to_act:
            raise DominoError("not your turn")
        if move.kind == "jugar" and move.tile not in self.hands[seat]:
            raise DominoError("you don't have that tile")
        legal = self.legal(seat)
        if move not in legal:
            raise DominoError(self._refusal(move, legal))
        if move.kind == "jugar":
            assert move.tile is not None and move.side is not None
            self._put(seat, move.tile, move.side)
        elif move.kind == "robar":
            self._draw(seat)
        else:
            assert self.ends is not None
            self.lacks[seat].update(self.ends)
            self.events.append(Event("pasar", seat))
            self.to_act = self._after(seat)

    def _refusal(self, move: Move, legal: list[Move]) -> str:
        if move.kind == "jugar":
            if self.salida is not None and not self.line:
                return f"the hand opens with the {self.salida}"  # (D4)
            return "that tile doesn't fit there"  # (D5.1)
        if any(m.kind == "jugar" for m in legal):
            return "you have a tile to play"  # (D5.2)
        return "there is nothing to draw" if move.kind == "robar" else "you can still draw"

    def _after(self, seat: int) -> int:
        return (seat + 1) % self.config.players  # (D2.2)

    def _put(self, seat: int, tile: Tile, side: Side) -> None:
        ends = self.ends
        self.hands[seat].remove(tile)
        if ends is None:
            self.line = [(tile.a, tile.b)]
        elif side == Side.IZQUIERDA:
            self.line.insert(0, (tile.other(ends[0]), ends[0]))
            self.first += 1
        else:
            self.line.append((ends[1], tile.other(ends[1])))
        self.events.append(Event("jugar", seat, tile, side))
        if not self.hands[seat]:
            self.events.append(Event("domino", seat))
            self._close(seat)
        elif self._blocked():
            self.events.append(Event("cierre", seat))
            self._close(None)
        else:
            self.to_act = self._after(seat)

    def _draw(self, seat: int) -> None:
        assert self.ends is not None
        # Whoever draws has neither end; what it drew before may be anything else.
        self.lacks[seat] = set(self.ends)
        self.hands[seat].append(self.pozo.pop())
        self.events.append(Event("robar", seat))
        if self._blocked():
            self.events.append(Event("cierre", seat))
            self._close(None)

    def _blocked(self) -> bool:
        """Nobody can play any tile (D6.2): none left anywhere fits, or none in a hand does
        and nothing can be drawn."""
        held = [t for hand in self.hands for t in hand]
        reachable = [*held, *self.pozo] if self.drawable else held
        return not any(self.fits(t) for t in reachable)

    def _close(self, out: int | None) -> None:
        winner, scored = settle(self.config, self.hands, out)
        points = tuple(scored if t == winner else 0 for t in range(self.config.teams))
        self.to_act = None
        self.result = Result(out, winner, points, tuple(tuple(h) for h in self.hands))
        self.events.append(Event("fin_mano", points=points, team=winner))


@dataclass
class Partida:
    """Hands to the target (D8)."""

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
        """The next hand. In parejas, after the first, the one after the last opener leads
        (D4.2)."""
        if self.finished:
            raise DominoError("the partida is over")
        opener = None
        if self.hand is not None:
            if not self.hand.finished:
                raise DominoError("the hand is still being played")
            if self.config.pairs:
                assert self.hand.opener is not None
                opener = (self.hand.opener + 1) % self.config.players
        self.hand = Hand(self.config, self.rng, opener)
        return self.hand

    def close(self) -> None:
        """Add a finished hand's points and see whether someone won (D8.1)."""
        hand = self.hand
        if hand is None or hand.result is None:
            raise DominoError("no finished hand to close")
        if self.history and self.history[-1] is hand.result:
            return
        self.history.append(hand.result)
        for team, scored in enumerate(hand.result.points):
            self.score[team] += scored
        # Only one team scores in a hand, so two can't get there at once.
        self.winner = next((t for t, s in enumerate(self.score) if s >= self.config.target), None)
