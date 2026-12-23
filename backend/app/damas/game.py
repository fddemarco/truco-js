"""Damas: a partida, from the first move to a win or tablas.

Rules cited as (D4.2) are in `docs/reglamento-damas.md`.
"""

from __future__ import annotations

import random
from collections import Counter
from collections.abc import Sequence
from dataclasses import dataclass, field
from enum import StrEnum

from app.damas.board import (
    BLACK,
    DAMA,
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
QUIET_MOVES = 20  # of each player with nothing taken and no piece advanced: tablas (D7.3)
TWO_DAMAS_MOVES = 5  # that two damas have to take a lone one (D7.2)
REPEATS = 3  # times the same position comes up: tablas (D7.4)


class Comer(StrEnum):
    """What happens to who doesn't take when they could (D4.5, D6)."""

    OBLIGATORIO = "obligatorio"
    SOPLAR = "soplar"


class DamasEnd(StrEnum):
    """How a partida ended."""

    SIN_FICHAS = "sin_fichas"  # (D7.1)
    SIN_JUGADAS = "sin_jugadas"  # (D7.1)
    DAMAS = "damas"  # one dama against one (D7.2)
    DOS_DAMAS = "dos_damas"  # two that couldn't take a lone one (D7.2)
    QUIETA = "quieta"  # (D7.3)
    REPETIDA = "repetida"  # (D7.4)


@dataclass(frozen=True)
class Config:
    comer: Comer = Comer.OBLIGATORIO


class DamasError(Exception):
    """A move the rules don't allow."""


@dataclass(frozen=True)
class Event:
    """What happened, for the views and the log.

    - reparto: the partida starts; `seat` has the white pieces
    - jugar: `seat` made `move`; `crowned`, and it made a dama
    - soplar: `seat` took the piece at `cell` off because it didn't take
    - resultado: `seat` won, or nobody did (tablas); `end` is why
    """

    kind: str
    seat: int | None = None
    move: Move | None = None
    crowned: bool = False
    cell: int | None = None
    end: DamasEnd | None = None


@dataclass
class Partida:
    config: Config
    rng: random.Random
    board: Board = field(default_factory=lambda: [0] * 64)
    ids: dict[int, int] = field(default_factory=dict)  # each piece's number, by its cell
    white: int = 0  # the seat with the white pieces
    to_act: int | None = None
    turn: int = 0  # moves made
    quiet: int = 0  # moves since a piece was taken or a man advanced
    seen: Counter[tuple[int, ...]] = field(default_factory=Counter)  # positions since then
    soplables: tuple[int, ...] = ()  # pieces whoever is to move may take off (D6.2)
    end: DamasEnd | None = None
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
        if self.config.comer == Comer.OBLIGATORIO:
            return lawful(self.board, side)  # (D4.5)
        return [*captures(self.board, side), *steps(self.board, side)]  # (D6.1)

    @property
    def quiet_limit(self) -> int:
        """How many moves with nothing taken end the partida in tablas (D7.2, D7.3)."""
        mine, theirs = sorted((self.count(0), self.count(1)))
        if (mine, theirs) == (1, 2) and MAN not in map(abs, self.board):
            return TWO_DAMAS_MOVES * PLAYERS
        return QUIET_MOVES * PLAYERS

    # --- moves ------------------------------------------------------------------------------

    def deal(self) -> None:
        """The colours are drawn, and the white pieces start (D2.1)."""
        if self.dealt:
            raise DamasError("already started")
        self.board = initial()
        self.ids = {cell: cell for cell, piece in enumerate(self.board) if piece}
        self.white = self.to_act = self.rng.randrange(PLAYERS)
        self.events.append(Event("reparto", self.white))
        self._remember()

    def play(self, seat: int, path: Sequence[int]) -> Move:
        """`seat` moves a piece through every cell of `path`."""
        self._check_turn(seat)
        move = next((m for m in self.moves() if m.path == tuple(path)), None)
        if move is None:
            raise DamasError("that piece can't move there")
        due = self._due(seat, move)
        man = abs(self.board[move.start]) == MAN
        self.board = after(self.board, move)
        for cell in move.taken:
            del self.ids[cell]
        self.ids[move.end] = self.ids.pop(move.start)
        self.soplables = due
        self.turn += 1
        crowned = man and abs(self.board[move.end]) == DAMA
        self.events.append(Event("jugar", seat, move, crowned))
        if man or move.taken:
            self._forget()
        else:
            self.quiet += 1
        self.to_act = 1 - seat
        self._remember()
        self._check_end()
        return move

    def soplar(self, seat: int, cell: int) -> None:
        """`seat` takes off a rival's piece that could take and didn't, and then moves (D6.2)."""
        self._check_turn(seat)
        if cell not in self.soplables:
            raise DamasError("that piece can't be blown off")
        self.board = self.board.copy()
        self.board[cell] = 0
        del self.ids[cell]
        self.soplables = ()  # one a turn (D6.2)
        self.events.append(Event("soplar", seat, cell=cell))
        self._forget()
        self._remember()
        self._check_end()

    # --- internals --------------------------------------------------------------------------

    def _check_turn(self, seat: int) -> None:
        if self.finished:
            raise DamasError("the partida is over")
        if self.to_act != seat:
            raise DamasError("not your turn")

    def _due(self, seat: int, move: Move) -> tuple[int, ...]:
        """The pieces that had to take and, with `move`, didn't: where each is after it (D6.2)."""
        if self.config.comer != Comer.SOPLAR:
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
            return self._finish(DamasEnd.SIN_FICHAS, 1 - seat)
        if not self.count(1 - seat):  # its last piece was blown off
            return self._finish(DamasEnd.SIN_FICHAS, seat)
        if not self.moves() and not self.soplables:
            return self._finish(DamasEnd.SIN_JUGADAS, 1 - seat)
        alone = self.count(0) == self.count(1) == 1 and MAN not in map(abs, self.board)
        if alone and not captures(self.board, self.side(seat)):
            return self._finish(DamasEnd.DAMAS, None)
        limit = self.quiet_limit
        if self.quiet >= limit:
            few = limit < QUIET_MOVES * PLAYERS
            return self._finish(DamasEnd.DOS_DAMAS if few else DamasEnd.QUIETA, None)
        if self.seen[tuple(self.board)] >= REPEATS:
            return self._finish(DamasEnd.REPETIDA, None)

    def _finish(self, end: DamasEnd, winner: int | None) -> None:
        self.end, self.winner, self.to_act, self.soplables = end, winner, None, ()
        self.events.append(Event("resultado", winner, end=end))
