"""What a sheet is still going to score, on average, played as well as it can be: how
`hard` weighs using a box now against keeping it for later.

The averages are in `averages.py`, one for each set of boxes still open, worked out from the
last box back by `tools/generala/averages.py` with the arithmetic of `odds.py`.
"""

from collections.abc import Callable

from app.generala.odds import Dice
from app.generala.sheet import Box, Sheet, points

# The boxes that don't depend on another: one bit each. The generala and its double go together,
# since the double is worth nothing until the generala is written (G4.6).
PLAIN = [box for box in Box if box not in (Box.GENERALA, Box.DOUBLE)]
STATES = 5 << len(PLAIN)


def state(sheet: Sheet, double: bool) -> int:
    """The number of a sheet in the table of averages: which boxes are open. The points already
    written don't change what the rest is worth."""
    plain = sum(1 << i for i, box in enumerate(PLAIN) if box not in sheet)
    if double and Box.DOUBLE not in sheet:
        pair = 0 if Box.GENERALA not in sheet else 1 if sheet[Box.GENERALA] else 2
    else:
        pair = 3 if Box.GENERALA not in sheet else 4
    return pair << len(PLAIN) | plain


def open_boxes(number: int) -> tuple[dict[Box, int], list[Box]]:
    """A sheet with that `state`, and its open boxes."""
    pair, plain = number >> len(PLAIN), number & ((1 << len(PLAIN)) - 1)
    free = [box for i, box in enumerate(PLAIN) if plain >> i & 1]
    if pair in (0, 3):
        free.append(Box.GENERALA)
    if pair in (0, 1, 2):
        free.append(Box.DOUBLE)
    sheet = {box: 0 for box in Box if box not in free}
    if pair == 1:
        sheet[Box.GENERALA] = 50
    return sheet, free


def writer(
    sheet: Sheet, free: list[Box], later: Callable[[Box, int], float], served: bool = False
) -> Callable[[Dice], float]:
    """What writing a roll in the best open box is worth: its points, and `later(box, points)`,
    what the rest of the sheet is worth once that box is used."""
    # A box is worth one of a few numbers, so what comes later is looked up once for each.
    known: dict[tuple[Box, int], float] = {}

    def write(roll: Dice) -> float:
        best = float("-inf")
        for box in free:
            scored = points(box, roll, served, sheet)
            key = (box, scored)
            if key not in known:
                known[key] = scored + later(box, scored)
            best = max(best, known[key])
        return best

    return write
