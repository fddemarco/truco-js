"""Backgammon's board and what a roll lets a player do.

Each player numbers the points from their own side (B1.3), so a player's fifteen checkers are a
`Side`: how many are on each of their points, from 1 to 24, with the ones borne off at 0 and the
ones on the bar at 25. Every checker goes down the numbers, and the rival's point `p` is
`25 - p`. A `Position` is the player to move and their rival, each by their own numbers.

Rules cited as (B3.5) are in `docs/reglamento-backgammon.md`.
"""

from __future__ import annotations

from collections.abc import Iterable, Sequence
from typing import NamedTuple

POINTS = 24
OFF, BAR = 0, POINTS + 1
HOME = 6  # the last point of a player's home
CHECKERS = 15
SIDES = 6  # of a die

Side = tuple[int, ...]


class Position(NamedTuple):
    mine: Side
    theirs: Side

    def turned(self) -> Position:
        """The same board for the rival."""
        return Position(self.theirs, self.mine)


class Move(NamedTuple):
    """One checker moved by one die, from a point (or the bar) of the player who moves."""

    start: int
    die: int

    @property
    def end(self) -> int:
        return max(OFF, self.start - self.die)


def side(points: dict[int, int]) -> Side:
    """The checkers on these points; the ones left out are borne off."""
    out = [0] * (BAR + 1)
    for point, count in points.items():
        out[point] = count
    out[OFF] += CHECKERS - sum(out)
    return tuple(out)


START = side({24: 2, 13: 5, 8: 3, 6: 5})  # (B2.1)


def pips(checkers: Side) -> int:
    """How far a player still has to go."""
    return sum(point * count for point, count in enumerate(checkers))


def highest(checkers: Side) -> int:
    """Where the checker furthest behind is."""
    return max((point for point in range(1, BAR + 1) if checkers[point]), default=OFF)


def can_move(at: Position, move: Move) -> bool:
    """Whether the rules let a checker make this one move (never mind the other dice)."""
    start, die = move
    mine, theirs = at
    if not mine[start] or (mine[BAR] and start != BAR):  # (B4.2)
        return False
    end = start - die
    if end > OFF:
        return theirs[BAR - end] < 2  # (B3.3)
    last = highest(mine)
    return last <= HOME and (end == OFF or start == last)  # (B5.1) to (B5.3)


def after(at: Position, move: Move) -> Position:
    """The board once that checker has moved. A checker alone where it lands is hit (B4.1)."""
    mine, theirs = list(at.mine), at.theirs
    end = move.end
    mine[move.start] -= 1
    mine[end] += 1
    if end > OFF and theirs[BAR - end]:
        hit = list(theirs)
        hit[BAR - end] -= 1
        hit[BAR] += 1
        theirs = tuple(hit)
    return Position(tuple(mine), theirs)


def hits(at: Position, move: Move) -> bool:
    return move.end > OFF and at.theirs[BAR - move.end] == 1


def shut_out(at: Position) -> bool:
    """A checker on the bar, and every point of the rival's home held by them: no die enters."""
    return bool(at.mine[BAR]) and all(at.theirs[point] >= 2 for point in range(1, HOME + 1))


def to_play(dice: Sequence[int]) -> tuple[int, ...]:
    """The moves a roll gives: one per die, four with a double (B3.4)."""
    a, b = dice
    return (a,) * 4 if a == b else (a, b)


def without(dice: Sequence[int], die: int) -> tuple[int, ...]:
    left = list(dice)
    left.remove(die)
    return tuple(left)


def singles(at: Position, die: int) -> list[Move]:
    """Every checker that die can move by itself."""
    if at.mine[BAR]:
        starts: Iterable[int] = (BAR,)
    else:
        starts = (point for point in range(POINTS, 0, -1) if at.mine[point])
    return [move for start in starts if can_move(at, move := Move(start, die))]


def most(at: Position, dice: Sequence[int]) -> int:
    """How many of these dice can be played, at best."""
    best = 0
    for die in set(dice):
        rest = without(dice, die)
        for move in singles(at, die):
            best = max(best, 1 + (most(after(at, move), rest) if rest else 0))
            if best == len(dice):
                return best
    return best


def legal(at: Position, dice: Sequence[int]) -> list[Move]:
    """The moves that can come next with these dice still to play: the ones that leave as many
    of them playable as there can be (B3.5), and the higher die if only one can (B3.6)."""
    total = most(at, dice)
    if not total:
        return []
    out = []
    for die in sorted(set(dice), reverse=True):
        rest = without(dice, die)
        out += [m for m in singles(at, die) if 1 + most(after(at, m), rest) == total]
        if out and total == 1:
            break
    return out


def plays(at: Position, dice: Sequence[int]) -> dict[Position, tuple[Move, ...]]:
    """Every board a roll can leave, each with one way of getting there."""
    done: dict[Position, tuple[Move, ...]] = {}
    longest = 0
    for order in sorted({tuple(dice), tuple(reversed(dice))}, reverse=True):  # the higher first
        reached: dict[Position, tuple[Move, ...]] = {at: ()}
        for die in order:
            further = {
                after(board, move): (*path, move)
                for board, path in reached.items()
                for move in singles(board, die)
            }
            if not further:
                break
            reached = further
        length = len(next(iter(reached.values())))
        if length > longest:
            done, longest = reached, length
        elif length == longest and length > 1:
            done = {**reached, **done}
    return done if longest else {}
