"""Checkers: a match, from the first move to a win or draw.

Rules cited as (D4.2) are in `docs/rulebook-checkers.md`.
"""

from __future__ import annotations

import random
from collections import Counter
from collections.abc import Sequence
from dataclasses import dataclass, field
from enum import StrEnum

from app.checkers.board import (
    BLACK,
    KING,
    MAN,
    WHITE,
    Board,
    Move,
    after,
    captures,
    initial,
    lawful,
    steps,
)

PLAYERS = 2  # (D1.1)
QUIET_MOVES = 20  # of each player with nothing taken and no piece advanced: draw (D7.3)
TWO_CHECKERS_MOVES = 5  # that two checkers have to take a lone one (D7.2)
REPEATS = 3  # times the same position comes up: draw (D7.4)


class Capture(StrEnum):
    """What happens to who doesn't take when they could (D4.5, D6)."""

    MANDATORY = "mandatory"
    HUFF = "huff"


class CheckersEnd(StrEnum):
    """How a match ended."""

    NO_PIECES = "no_pieces"  # (D7.1)
    NO_MOVES = "no_moves"  # (D7.1)
    CHECKERS = "checkers"  # one king against one (D7.2)
    TWO_KINGS = "two_kings"  # two that couldn't take a lone one (D7.2)
    NO_PROGRESS = "no_progress"  # (D7.3)
    REPETITION = "repetition"  # (D7.4)


@dataclass(frozen=True)
class Config:
    capture: Capture = Capture.MANDATORY


class CheckersError(Exception):
    """A move the rules don't allow."""


@dataclass(frozen=True)
class Event:
    """What happened, for the views and the log.

    - deal: the match starts; `seat` has the white pieces
    - play: `seat` made `move`; `crowned`, and it made a king
    - huff: `seat` took the piece at `cell` off because it didn't take
    - result: `seat` won, or nobody did (draw); `end` is why
    """

    kind: str
    seat: int | None = None
    move: Move | None = None
    crowned: bool = False
    cell: int | None = None
    end: CheckersEnd | None = None


@dataclass
class Match:
    config: Config
    rng: random.Random
    board: Board = field(default_factory=lambda: [0] * 64)
    ids: dict[int, int] = field(default_factory=dict)  # each piece's number, by its cell
    white: int = 0  # the seat with the white pieces
    to_act: int | None = None
    turn: int = 0  # moves made
    quiet: int = 0  # moves since a piece was taken or a man advanced
    seen: Counter[tuple[int, ...]] = field(default_factory=Counter)  # positions since then
    huffable: tuple[int, ...] = ()  # pieces whoever is to move may take off (D6.2)
    end: CheckersEnd | None = None
    winner: int | None = None
    events: list[Event] = field(default_factory=list)

    # --- reading ----------------------------------------------------------------------------

    @property
    def dealt(self) -> bool:
        return bool(self.ids) or self.finished

    @property
    def finished(self) -> bool:
        return self.end is not None

    def side(self, seat: int) -> int:
        return WHITE if seat == self.white else BLACK

    def count(self, seat: int) -> int:
        """How many pieces `seat` has left."""
        return sum(p * self.side(seat) > 0 for p in self.board)

    def moves(self) -> list[Move]:
        """What whoever is to move may do."""
        if self.to_act is None:
            return []
        side = self.side(self.to_act)
        if self.config.capture == Capture.MANDATORY:
            return lawful(self.board, side)  # (D4.5)
        return [*captures(self.board, side), *steps(self.board, side)]  # (D6.1)

    @property
    def quiet_limit(self) -> int:
        """How many moves with nothing taken end the match in draw (D7.2, D7.3)."""
        mine, theirs = sorted((self.count(0), self.count(1)))
        if (mine, theirs) == (1, 2) and MAN not in map(abs, self.board):
            return TWO_CHECKERS_MOVES * PLAYERS
        return QUIET_MOVES * PLAYERS

    # --- moves ------------------------------------------------------------------------------

    def deal(self) -> None:
        """The colours are drawn, and the white pieces start (D2.1)."""
        if self.dealt:
            raise CheckersError("already started")
        self.board = initial()
        self.ids = {cell: cell for cell, piece in enumerate(self.board) if piece}
        self.white = self.to_act = self.rng.randrange(PLAYERS)
        self.events.append(Event("deal", self.white))
        self._remember()

    def play(self, seat: int, path: Sequence[int]) -> Move:
        """`seat` moves a piece through every cell of `path`."""
        self._check_turn(seat)
        move = next((m for m in self.moves() if m.path == tuple(path)), None)
        if move is None:
            raise CheckersError("that piece can't move there")
        due = self._due(seat, move)
        man = abs(self.board[move.start]) == MAN
        self.board = after(self.board, move)
        for cell in move.taken:
            del self.ids[cell]
        self.ids[move.end] = self.ids.pop(move.start)
        self.huffable = due
        self.turn += 1
        crowned = man and abs(self.board[move.end]) == KING
        self.events.append(Event("play", seat, move, crowned))
        if man or move.taken:
            self._forget()
        else:
            self.quiet += 1
        self.to_act = 1 - seat
        self._remember()
        self._check_end()
        return move

    def huff(self, seat: int, cell: int) -> None:
        """`seat` takes off a rival's piece that could take and didn't, and then moves (D6.2)."""
        self._check_turn(seat)
        if cell not in self.huffable:
            raise CheckersError("that piece can't be huffed")
        self.board = self.board.copy()
        self.board[cell] = 0
        del self.ids[cell]
        self.huffable = ()  # one a turn (D6.2)
        self.events.append(Event("huff", seat, cell=cell))
        self._forget()
        self._remember()
        self._check_end()

    # --- internals --------------------------------------------------------------------------

    def _check_turn(self, seat: int) -> None:
        if self.finished:
            raise CheckersError("the match is over")
        if self.to_act != seat:
            raise CheckersError("not your turn")

    def _due(self, seat: int, move: Move) -> tuple[int, ...]:
        """The pieces that had to take and, with `move`, didn't: where each is after it (D6.2)."""
        if self.config.capture != Capture.HUFF:
            return ()
        law = lawful(self.board, self.side(seat))
        if move in law:
            return ()
        starts = sorted({m.start for m in law if m.taken})
        return tuple(move.end if c == move.start else c for c in starts)

    def _forget(self) -> None:
        self.quiet = 0
        self.seen.clear()

    def _remember(self) -> None:
        self.seen[tuple(self.board)] += 1

    def _check_end(self) -> None:
        seat = self.to_act
        assert seat is not None  # noqa: S101
        if not self.count(seat):
            return self._finish(CheckersEnd.NO_PIECES, 1 - seat)
        if not self.count(1 - seat):  # its last piece was huffed
            return self._finish(CheckersEnd.NO_PIECES, seat)
        if not self.moves() and not self.huffable:
            return self._finish(CheckersEnd.NO_MOVES, 1 - seat)
        alone = self.count(0) == self.count(1) == 1 and MAN not in map(abs, self.board)
        if alone and not captures(self.board, self.side(seat)):
            return self._finish(CheckersEnd.CHECKERS, None)
        limit = self.quiet_limit
        if self.quiet >= limit:
            few = limit < QUIET_MOVES * PLAYERS
            return self._finish(CheckersEnd.TWO_KINGS if few else CheckersEnd.NO_PROGRESS, None)
        if self.seen[tuple(self.board)] >= REPEATS:
            return self._finish(CheckersEnd.REPETITION, None)

    def _finish(self, end: CheckersEnd, winner: int | None) -> None:
        self.end, self.winner, self.to_act, self.huffable = end, winner, None, ()
        self.events.append(Event("result", winner, end=end))
