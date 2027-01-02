"""Generala's boxes and what five dice are worth in each.

Rules cited as (G4.2) are in `docs/rulebook-generala.md`.
"""

from collections import Counter
from collections.abc import Collection, Mapping, Sequence
from enum import StrEnum

DICE = 5
SIDES = 6
ROLLS = 3  # (G3.2)
SERVED = 5  # a game made on the turn's first roll (G5.1)


class Box(StrEnum):
    """A box of the sheet (G1.2), in its order."""

    ONE = "one"
    TWO = "two"
    THREE = "three"
    FOUR = "four"
    FIVE = "five"
    SIX = "six"
    STRAIGHT = "straight"
    FULL = "full"
    POKER = "poker"
    GENERALA = "generala"
    DOUBLE = "double"  # an option (G1.3)


NUMBERS = {box: i for i, box in enumerate(list(Box)[:SIDES], start=1)}
WORTH = {Box.STRAIGHT: 20, Box.FULL: 30, Box.POKER: 40, Box.GENERALA: 50, Box.DOUBLE: 100}  # (G4)
STRAIGHTS = ({1, 2, 3, 4, 5}, {2, 3, 4, 5, 6}, {3, 4, 5, 6, 1})  # (G4.2)

type Sheet = Mapping[Box, int]  # the boxes used and their points: 0 is a box crossed out


def boxes(double: bool) -> list[Box]:
    """The boxes of a sheet, with or without the double generala (G1.3)."""
    return [box for box in Box if double or box != Box.DOUBLE]


def makes(box: Box, dice: Collection[int]) -> bool:
    """Whether the dice make the game of `box`; a number is always made, even with none (G6.3)."""
    counts = sorted(Counter(dice).values())
    match box:
        case Box.STRAIGHT:
            return set(dice) in STRAIGHTS
        case Box.FULL:
            return counts == [2, 3]  # (G4.3)
        case Box.POKER:
            return counts[-1] >= 4  # (G4.4)
        case Box.GENERALA | Box.DOUBLE:
            return counts == [DICE]
        case _:
            return True


def points(box: Box, dice: Sequence[int], served: bool, sheet: Sheet) -> int:
    """What the dice are worth in `box` of `sheet`; `served`: all five on the first roll."""
    if box in NUMBERS:
        return NUMBERS[box] * list(dice).count(NUMBERS[box])  # (G4.1)
    if not makes(box, dice):
        return 0
    if box == Box.DOUBLE and not sheet.get(Box.GENERALA):
        return 0  # (G4.6)
    return WORTH[box] + (SERVED if served else 0)  # (G5.1)
