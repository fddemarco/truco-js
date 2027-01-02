"""Backgammon: a game, from the first dice to the last checker, and the match to so many
points.

Rules cited as (B8.6) are in `docs/rulebook-backgammon.md`.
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
    with_cube: bool = False  # played with the doubling cube (B8.1)

    def __post_init__(self) -> None:
        if self.target not in TARGETS:
            raise ValueError(f"target must be one of {TARGETS}")


class Phase(StrEnum):
    """What the player whose turn it is has to do."""

    ROLL = "roll"  # roll, or offer the cube
    MOVE = "move"
    ANSWER = "answer"  # to the rival's double


class Win(StrEnum):
    SIMPLE = "simple"
    GAMMON = "gammon"
    BACKGAMMON = "backgammon"
    REJECTION = "rejection"  # the rival refused a double (B8.3)


WORTH = {Win.SIMPLE: 1, Win.GAMMON: 2, Win.BACKGAMMON: 3, Win.REJECTION: 1}  # (B6)


@dataclass(frozen=True)
class Moved:
    """A checker moved, by its player's numbers, and whether it hit one."""

    start: int
    end: int
    hit: bool = False


@dataclass(frozen=True)
class Event:
    """What happened, for the views and the log.

    - deal: a game starts; `dice` has each seat's first die and `seat` plays them (B2.2)
    - roll: `seat` rolled `dice`; `seed` is how they tumbled
    - move: `seat` made these `moves`
    - pass: `seat` can't move
    - double: `seat` offers to play for `value`
    - accept, reject: `seat` answers it
    - fin: `seat` won the game, by `win`, and scores `value`
    - result: `seat` won the match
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
    """What the winner's game is, by where the loser's checkers are (B6)."""
    if loser[OFF]:
        return Win.SIMPLE
    behind = any(loser[point] for point in range(BAR - HOME, BAR + 1))
    return Win.BACKGAMMON if behind else Win.GAMMON


@dataclass
class Game:
    """One game of the match. `cube_for` says who may double (None: either, B8.2, B8.4)."""

    rng: random.Random
    doubling: bool = False  # the cube is in play
    sides: list[Side] = field(default_factory=lambda: [START, START])
    to_act: int | None = None
    phase: Phase = Phase.MOVE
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
        self.events.append(Event("deal", self.to_act, dice, self._seed()))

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
        if self.to_act is None or self.phase == Phase.ANSWER:
            return False
        at = self.position(self.to_act)
        if self.phase == Phase.ROLL:
            return shut_out(at)
        return not legal(at, to_play(self.dice))

    def ways(self, seat: int) -> dict[Position, tuple[Move, ...]]:
        """Every board the roll can leave, each with one way of getting there."""
        return plays(self.position(seat), to_play(self.dice))

    def may_double(self, seat: int) -> bool:
        return (
            self.doubling
            and self.to_act == seat
            and self.phase == Phase.ROLL
            and self.cube_for in (None, seat)
            and self.cube < MAX_CUBE
        )

    # --- a turn -----------------------------------------------------------------------------

    def roll(self, seat: int) -> None:
        self._turn_of(seat, Phase.ROLL)
        self.dice = self._throw()
        self.phase = Phase.MOVE
        self.events.append(Event("roll", seat, self.dice, self._seed()))

    def move(self, seat: int, moves: Sequence[Move]) -> None:
        """The whole turn: each checker moved, in order, with the die it uses."""
        self._turn_of(seat, Phase.MOVE)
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
        self.events.append(Event("move", seat, self.dice, moves=tuple(moved)))
        if at.mine[OFF] == CHECKERS:  # (B5.5)
            self._finish(seat, how_won(at.theirs))
        else:
            self._next(seat)

    def pass_turn(self, seat: int) -> None:
        self._turn_of(seat, self.phase)
        if not self.stuck:
            raise BackgammonError("there is a move to make")  # (B3.5)
        self.events.append(Event("pass", seat))
        self._next(seat)

    # --- the cube ---------------------------------------------------------------------------

    def double(self, seat: int) -> None:
        self._turn_of(seat, Phase.ROLL)
        if not self.may_double(seat):
            raise BackgammonError("you can't double now")
        self.events.append(Event("double", seat, value=2 * self.cube))
        self.to_act, self.phase = 1 - seat, Phase.ANSWER

    def answer(self, seat: int, take: bool) -> None:
        self._turn_of(seat, Phase.ANSWER)
        if not take:
            self.events.append(Event("reject", seat, value=2 * self.cube))
            self._finish(1 - seat, Win.REJECTION)  # (B8.3)
            return
        self.cube *= 2
        self.cube_for = seat  # (B8.4)
        self.events.append(Event("accept", seat, value=self.cube))
        self.to_act, self.phase = 1 - seat, Phase.ROLL

    # --- internals --------------------------------------------------------------------------

    def _turn_of(self, seat: int, phase: Phase) -> None:
        if self.finished:
            raise BackgammonError("the game is over")
        if self.to_act != seat:
            raise BackgammonError("not your turn")
        if self.phase != phase:
            raise BackgammonError(f"you have to {self.phase}")

    def _next(self, seat: int) -> None:
        self.to_act, self.phase = 1 - seat, Phase.ROLL

    def _finish(self, winner: int, win: Win) -> None:
        self.to_act = None
        self.result = Result(winner, win, WORTH[win] * self.cube)  # (B8.5)
        self.events.append(Event("fin", winner, value=self.result.points, win=win))

    def _throw(self) -> tuple[int, int]:
        return self.rng.randint(1, SIDES), self.rng.randint(1, SIDES)

    def _seed(self) -> int:
        return self.rng.randrange(SEEDS)


@dataclass
class Match:
    """Games until someone gets to the target (B7)."""

    config: Config
    rng: random.Random
    score: list[int] = field(default_factory=lambda: [0] * PLAYERS)
    single_game: Game | None = None
    played: int = 0  # games finished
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

    def deal(self) -> Game:
        """The next game starts."""
        if self.finished or (self.single_game is not None and not self.single_game.finished):
            raise BackgammonError("there is a game being played")
        near = self.config.with_cube and self.config.target > 1 and 1 in map(self.missing, (0, 1))
        self.crawford = near and not self.crawford_done
        self.crawford_done |= self.crawford
        self.single_game = Game(self.rng, self.config.with_cube and not self.crawford)
        return self.single_game

    def may_double(self, seat: int) -> bool:
        """The cube is `seat`'s to turn, and it would win them something (B8.7)."""
        single_game = self.single_game
        return (
            single_game is not None
            and single_game.may_double(seat)
            and single_game.cube < self.missing(seat)
        )

    def double(self, seat: int) -> None:
        assert self.single_game is not None
        if self.single_game.may_double(seat) and not self.may_double(seat):
            raise BackgammonError("the game is already worth enough")
        self.single_game.double(seat)

    def close(self) -> None:
        """Score the game that has just finished."""
        assert self.single_game is not None and self.single_game.result is not None
        result = self.single_game.result
        self.score[result.winner] += result.points
        self.played += 1
        if self.finished:
            self.single_game.events.append(Event("result", result.winner))
