"""The arithmetic of a turn: what every roll and every choice of dice to keep is worth, given
what writing the dice at the end is worth. Exact: every way five dice can fall is counted.

A set of dice is its sorted numbers (252 of them); a set kept is the same with fewer dice.
"""

from collections.abc import Callable
from functools import cache
from itertools import combinations, combinations_with_replacement

from app.generala.sheet import DICE, SIDES

type Dice = tuple[int, ...]
FACES = range(1, SIDES + 1)


@cache
def all_rolls() -> list[Dice]:
    return list(combinations_with_replacement(FACES, DICE))


@cache
def _tables() -> tuple[list[tuple[Dice, tuple[Dice, ...]]], dict[Dice, tuple[Dice, ...]]]:
    """Each set of fewer than five dice, the largest first, with the sets one more die makes of
    it; and for each roll, the sets that can be kept of it."""
    grown = [
        (kept, tuple(tuple(sorted((*kept, face))) for face in FACES))
        for size in range(DICE - 1, -1, -1)
        for kept in combinations_with_replacement(FACES, size)
    ]
    keeps = {
        roll: tuple(dict.fromkeys(k for n in range(DICE) for k in combinations(roll, n)))
        for roll in all_rolls()
    }
    return grown, keeps


def keeping(after: dict[Dice, float]) -> dict[Dice, float]:
    """What keeping each set is worth on average, if ending with each roll is worth `after`."""
    out = dict(after)
    for kept, grown in _tables()[0]:
        out[kept] = sum([out[g] for g in grown]) / SIDES
    return out


def best_keep(roll: Dice, kept: dict[Dice, float]) -> Dice:
    return max(_tables()[1][roll], key=lambda k: kept[k])


def before_last(write: Callable[[Dice], float], rolls_left: int) -> dict[Dice, float]:
    """What each set kept is worth with `rolls_left` rolls to come (one at least), when writing a
    roll is worth `write(roll)` and one can stop at any of them (G3.4)."""
    written = {roll: write(roll) for roll in all_rolls()}
    kept = keeping(written)
    for _ in range(rolls_left - 1):
        stop_or_roll = {
            roll: max(worth, max([kept[k] for k in _tables()[1][roll]]))
            for roll, worth in written.items()
        }
        kept = keeping(stop_or_roll)
    return kept
