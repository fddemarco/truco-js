"""Backgammon: a partida, from the first dice to the last checker, and the partido to so many
points.

Rules cited as (B8.6) are in `docs/reglamento-backgammon.md`.
"""

from __future__ import annotations

import random
from collections.abc import Sequence
from dataclasses import dataclass, field
from enum import StrEnum

from app.backgammon.board import (
    BAR,
    CHECKERS,
    HOME,
    OFF,
    SIDES,
    START,
    Move,
    Position,
    Side,
    after,
    hits,
    legal,
    plays,
    shut_out,
    to_play,
    without,
)

PLAYERS = 2
TARGETS = (1, 3, 5, 7)  # (B7.1)
MAX_CUBE = 64  # (B8.7)
SEEDS = 1 << 16  # a throw's seed: which way the dice tumble on screen, never what they show


class BackgammonError(Exception):
    """A move the rules don't allow."""


@dataclass(frozen=True)
class Config:
    target: int = 3
    cubo: bool = False  # played with the doubling cube (B8.1)

    def __post_init__(self) -> None:
        if self.target not in TARGETS:
            raise ValueError(f"target must be one of {TARGETS}")


class Phase(StrEnum):
    """What the player whose turn it is has to do."""

    TIRAR = "tirar"  # roll, or offer the cube
    MOVER = "mover"
    RESPONDER = "responder"  # to the rival's double


class Win(StrEnum):
    SIMPLE = "simple"
    GAMMON = "gammon"
    BACKGAMMON = "backgammon"
    RECHAZO = "rechazo"  # the rival refused a double (B8.3)


WORTH = {Win.SIMPLE: 1, Win.GAMMON: 2, Win.BACKGAMMON: 3, Win.RECHAZO: 1}  # (B6)


@dataclass(frozen=True)
class Moved:
    """A checker moved, by its player's numbers, and whether it hit one."""

    start: int
    end: int
    hit: bool = False


@dataclass(frozen=True)
class Event:
    """What happened, for the views and the log.

    - reparto: a partida starts; `dice` has each seat's first die and `seat` plays them (B2.2)
    - tirar: `seat` rolled `dice`; `seed` is how they tumbled
    - mover: `seat` made these `moves`
    - pasar: `seat` can't move
    - doblar: `seat` offers to play for `value`
    - aceptar, rechazar: `seat` answers it
    - fin: `seat` won the partida, by `win`, and scores `value`
    - resultado: `seat` won the partido
    """

    kind: str
    seat: int
    dice: tuple[int, ...] = ()
    seed: int = 0
    moves: tuple[Moved, ...] = ()
    value: int = 0
    win: Win | None = None


@dataclass(frozen=True)
class Result:
    winner: int
    win: Win
    points: int


def how_won(loser: Side) -> Win:
    """What the winner's partida is, by where the loser's checkers are (B6)."""
    if loser[OFF]:
        return Win.SIMPLE
    behind = any(loser[point] for point in range(BAR - HOME, BAR + 1))
    return Win.BACKGAMMON if behind else Win.GAMMON


@dataclass
class Partida:
    """One game of the partido. `cube_for` says who may double (None: either, B8.2, B8.4)."""

    rng: random.Random
    doubling: bool = False  # the cube is in play
    sides: list[Side] = field(default_factory=lambda: [START, START])
    to_act: int | None = None
    phase: Phase = Phase.MOVER
    dice: tuple[int, ...] = ()  # the last roll, by whoever's turn it is
    cube: int = 1
    cube_for: int | None = None
    result: Result | None = None
    events: list[Event] = field(default_factory=list)

    def __post_init__(self) -> None:
        """Each rolls a die until they differ, and the higher one plays them (B2.2)."""
        dice = self._throw()
        while dice[0] == dice[1]:
            dice = self._throw()
        self.dice = dice
        self.to_act = int(dice[1] > dice[0])
        self.events.append(Event("reparto", self.to_act, dice, self._seed()))

    # --- reading ----------------------------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.result is not None

    def position(self, seat: int) -> Position:
        """The board as `seat` numbers it."""
        return Position(self.sides[seat], self.sides[1 - seat])

    @property
    def stuck(self) -> bool:
        """Whoever's turn it is can only pass: what they rolled moves nothing (B3.7), or
        nothing they could roll would (B4.4)."""
        if self.to_act is None or self.phase == Phase.RESPONDER:
            return False
        at = self.position(self.to_act)
        if self.phase == Phase.TIRAR:
            return shut_out(at)
        return not legal(at, to_play(self.dice))

    def ways(self, seat: int) -> dict[Position, tuple[Move, ...]]:
        """Every board the roll can leave, each with one way of getting there."""
        return plays(self.position(seat), to_play(self.dice))

    def may_double(self, seat: int) -> bool:
        return (
            self.doubling
            and self.to_act == seat
            and self.phase == Phase.TIRAR
            and self.cube_for in (None, seat)
            and self.cube < MAX_CUBE
        )

    # --- a turn -----------------------------------------------------------------------------

    def roll(self, seat: int) -> None:
        self._turn_of(seat, Phase.TIRAR)
        self.dice = self._throw()
        self.phase = Phase.MOVER
        self.events.append(Event("tirar", seat, self.dice, self._seed()))

    def move(self, seat: int, moves: Sequence[Move]) -> None:
        """The whole turn: each checker moved, in order, with the die it uses."""
        self._turn_of(seat, Phase.MOVER)
        at, left = self.position(seat), to_play(self.dice)
        moved = []
        for move in moves:
            if move not in legal(at, left):
                raise BackgammonError("that checker can't move there")
            moved.append(Moved(move.start, move.end, hits(at, move)))
            at, left = after(at, move), without(left, move.die)
        if legal(at, left):
            raise BackgammonError("there are dice left to play")  # (B3.5)
        if not moved:
            raise BackgammonError("there is nothing to move: pass")
        self.sides[seat], self.sides[1 - seat] = at
        self.events.append(Event("mover", seat, self.dice, moves=tuple(moved)))
        if at.mine[OFF] == CHECKERS:  # (B5.5)
            self._finish(seat, how_won(at.theirs))
        else:
            self._next(seat)

    def pass_turn(self, seat: int) -> None:
        self._turn_of(seat, self.phase)
        if not self.stuck:
            raise BackgammonError("there is a move to make")  # (B3.5)
        self.events.append(Event("pasar", seat))
        self._next(seat)

    # --- the cube ---------------------------------------------------------------------------

    def double(self, seat: int) -> None:
        self._turn_of(seat, Phase.TIRAR)
        if not self.may_double(seat):
            raise BackgammonError("you can't double now")
        self.events.append(Event("doblar", seat, value=2 * self.cube))
        self.to_act, self.phase = 1 - seat, Phase.RESPONDER

    def answer(self, seat: int, take: bool) -> None:
        self._turn_of(seat, Phase.RESPONDER)
        if not take:
            self.events.append(Event("rechazar", seat, value=2 * self.cube))
            self._finish(1 - seat, Win.RECHAZO)  # (B8.3)
            return
        self.cube *= 2
        self.cube_for = seat  # (B8.4)
        self.events.append(Event("aceptar", seat, value=self.cube))
        self.to_act, self.phase = 1 - seat, Phase.TIRAR

    # --- internals --------------------------------------------------------------------------

    def _turn_of(self, seat: int, phase: Phase) -> None:
        if self.finished:
            raise BackgammonError("the partida is over")
        if self.to_act != seat:
            raise BackgammonError("not your turn")
        if self.phase != phase:
            raise BackgammonError(f"you have to {self.phase}")

    def _next(self, seat: int) -> None:
        self.to_act, self.phase = 1 - seat, Phase.TIRAR

    def _finish(self, winner: int, win: Win) -> None:
        self.to_act = None
        self.result = Result(winner, win, WORTH[win] * self.cube)  # (B8.5)
        self.events.append(Event("fin", winner, value=self.result.points, win=win))

    def _throw(self) -> tuple[int, int]:
        return self.rng.randint(1, SIDES), self.rng.randint(1, SIDES)

    def _seed(self) -> int:
        return self.rng.randrange(SEEDS)


@dataclass
class Partido:
    """Partidas until someone gets to the target (B7)."""

    config: Config
    rng: random.Random
    score: list[int] = field(default_factory=lambda: [0] * PLAYERS)
    partida: Partida | None = None
    played: int = 0  # partidas finished
    crawford: bool = False  # the one being played has no doubling (B8.6)
    crawford_done: bool = False

    @property
    def winner(self) -> int | None:
        return next(
            (s for s, points in enumerate(self.score) if points >= self.config.target), None
        )

    @property
    def finished(self) -> bool:
        return self.winner is not None

    def missing(self, seat: int) -> int:
        """The points `seat` still needs."""
        return max(0, self.config.target - self.score[seat])

    def deal(self) -> Partida:
        """The next partida starts."""
        if self.finished or (self.partida is not None and not self.partida.finished):
            raise BackgammonError("there is a partida being played")
        near = self.config.cubo and self.config.target > 1 and 1 in map(self.missing, (0, 1))
        self.crawford = near and not self.crawford_done
        self.crawford_done |= self.crawford
        self.partida = Partida(self.rng, self.config.cubo and not self.crawford)
        return self.partida

    def may_double(self, seat: int) -> bool:
        """The cube is `seat`'s to turn, and it would win them something (B8.7)."""
        partida = self.partida
        return (
            partida is not None and partida.may_double(seat) and partida.cube < self.missing(seat)
        )

    def double(self, seat: int) -> None:
        assert self.partida is not None
        if self.partida.may_double(seat) and not self.may_double(seat):
            raise BackgammonError("the partida is already worth enough")
        self.partida.double(seat)

    def close(self) -> None:
        """Score the partida that has just finished."""
        assert self.partida is not None and self.partida.result is not None
        result = self.partida.result
        self.score[result.winner] += result.points
        self.played += 1
        if self.finished:
            self.partida.events.append(Event("resultado", result.winner))
