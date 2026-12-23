"""What a board is worth, as the network `tools/backgammon/train.py` taught sees it.

The network looks at the board as the player about to roll does and answers how likely each
ending is. In a partido those are worth what they do to the chance of winning it: a gammon is
nothing more than a partida to a player who needs one point (B7.2). Rules cited as (B6.2) are in
`docs/reglamento-backgammon.md`.
"""

from collections.abc import Sequence
from dataclasses import dataclass
from functools import lru_cache
from math import exp
from operator import add, mul
from typing import NamedTuple

from app.backgammon.board import BAR, CHECKERS, OFF, POINTS, Position, Side
from app.backgammon.game import Win, how_won
from app.backgammon.network import HIDDEN, WEIGHTS

SCALE = 1000  # the weights are whole thousandths
PER_POINT = 4
PER_SIDE = PER_POINT * POINTS + 2
OUTPUTS = 5
# How often a partida between good players ends in a gammon or a backgammon.
GAMMONS, BACKGAMMONS = 0.26, 0.01


class Chances(NamedTuple):
    """Of the player about to roll. Each includes the ones worth more: a gammon is a win too."""

    win: float
    gammon: float
    backgammon: float
    lose_gammon: float
    lose_backgammon: float

    def turned(self) -> "Chances":
        """The rival's."""
        return Chances(
            1 - self.win,
            self.lose_gammon,
            self.lose_backgammon,
            self.gammon,
            self.backgammon,
        )


@dataclass(frozen=True)
class Stakes:
    """What a partida is played for, as one of the players sees it."""

    mine: int = 1  # points I need to win the partido
    theirs: int = 1
    cube: int = 1

    def turned(self) -> "Stakes":
        return Stakes(self.theirs, self.mine, self.cube)

    def won(self, times: int = 1) -> float:
        """My chance of winning the partido after winning this partida, worth `times` the cube."""
        return partido(self.mine - times * self.cube, self.theirs)

    def lost(self, times: int = 1) -> float:
        return partido(self.mine, self.theirs - times * self.cube)

    def worth(self, c: Chances) -> float:
        """My chance of winning the partido, by how this partida may end."""
        win, lose = c.win, 1 - c.win
        gammon, lose_gammon = min(c.gammon, win), min(c.lose_gammon, lose)
        back, lose_back = min(c.backgammon, gammon), min(c.lose_backgammon, lose_gammon)
        return (
            (win - gammon) * self.won()
            + (gammon - back) * self.won(2)
            + back * self.won(3)
            + (lose - lose_gammon) * self.lost()
            + (lose_gammon - lose_back) * self.lost(2)
            + lose_back * self.lost(3)
        )


@lru_cache(maxsize=None)
def partido(mine: int, theirs: int) -> float:
    """The chance of winning a partido when I need `mine` points and the rival `theirs`,
    between two who play as well."""
    if mine <= 0:
        return 1.0
    if theirs <= 0:
        return 0.0
    ways = ((1, 1 - GAMMONS - BACKGAMMONS), (2, GAMMONS), (3, BACKGAMMONS))
    return sum(
        chance * (partido(mine - n, theirs) + partido(mine, theirs - n)) / 2 for n, chance in ways
    )


# --- the network --------------------------------------------------------------------------------


def _rows(first: int, count: int) -> list[tuple[float, ...]]:
    """`count` rows of weights, one per input or output, from the `first` number on."""
    cut = [WEIGHTS[first + i * HIDDEN : first + (i + 1) * HIDDEN] for i in range(count)]
    return [tuple(n / SCALE for n in row) for row in cut]


_INPUTS = 2 * PER_SIDE
_IN = _rows(0, _INPUTS)
(_BIAS,) = _rows(_INPUTS * HIDDEN, 1)
_OUT = _rows((_INPUTS + 1) * HIDDEN, OUTPUTS)
_LAST = [n / SCALE for n in WEIGHTS[-OUTPUTS:]]


def _inputs(point: int, count: int) -> dict[int, float]:
    """How `count` checkers on a point look to the network: one, two, three or more, and how
    many more; on the bar and borne off, how many."""
    if point == BAR:
        return {PER_POINT * POINTS: count / 2}
    if point == OFF:
        return {PER_POINT * POINTS + 1: count / CHECKERS}
    base = (point - 1) * PER_POINT
    seen = {base + k: 1.0 for k in range(min(count, 3)) if k + 1 == count or k < 2}
    if count > 3:
        seen |= {base + 2: 1.0, base + 3: (count - 3) / 2}
    return seen


@lru_cache(maxsize=None)
def _pull(rival: bool, point: int, count: int) -> tuple[float, ...]:
    """What those checkers add to each hidden unit."""
    total = (0.0,) * HIDDEN
    for i, x in _inputs(point, count).items():
        total = tuple(t + w * x for t, w in zip(total, _IN[i + rival * PER_SIDE], strict=True))
    return total


@lru_cache(maxsize=4096)
def _half(rival: bool, checkers: Side) -> tuple[float, ...]:
    """What a whole side adds: most of the boards a roll leaves share one."""
    rows = [_pull(rival, point, count) for point, count in enumerate(checkers) if count]
    return tuple(map(sum, zip(*rows, strict=True)))


def _squash(x: float) -> float:
    return 1 / (1 + exp(-x))


def think(at: Position) -> Chances:
    """How the partida ends, when the player about to roll is `at.mine`."""
    pulls = map(add, map(add, _half(False, at.mine), _half(True, at.theirs)), _BIAS)
    hidden = list(map(_squash, pulls))
    return Chances(
        *(
            _squash(sum(map(mul, row, hidden)) + last)
            for row, last in zip(_OUT, _LAST, strict=True)
        )
    )


def judge(at: Position) -> Chances:
    """`think`, or the result if the rival has just borne off their last checker."""
    if at.theirs[OFF] < CHECKERS:
        return think(at)
    win = how_won(at.mine)
    return Chances(0, 0, 0, win != Win.SIMPLE, win == Win.BACKGAMMON)


def mean(chances: Sequence[tuple[Chances, int]]) -> Chances:
    """The average of some chances, each counted so many times."""
    total = sum(n for _, n in chances)
    return Chances(*(sum(c[i] * n for c, n in chances) / total for i in range(OUTPUTS)))
