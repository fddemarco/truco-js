"""Generala's server bots, at three levels. There is nothing hidden, so they differ in how well
they count:

- `easy`: keeps the number it has most of and writes the box that gives the most now.
- `normal`: goes for what the dice suggest (a straight, a full, the number it has most of) and
  weighs each box against what it usually gives, as people do.
- `hard`: the exact odds of the whole turn, with the average the rest of the sheet still
  brings (`strategy.py`): on average nobody scores more.
"""

import random
from collections import Counter
from collections.abc import Collection, Mapping, Sequence
from dataclasses import dataclass
from enum import StrEnum

from app.generala.averages import AVERAGES
from app.generala.game import Match
from app.generala.odds import Dice, before_last, best_keep
from app.generala.sheet import DICE, NUMBERS, ROLLS, STRAIGHTS, WORTH, Box
from app.generala.strategy import state, writer


class GeneralaLevel(StrEnum):
    EASY = "easy"
    NORMAL = "normal"
    HARD = "hard"


@dataclass(frozen=True)
class Choice:
    """Write `box`, or else roll again keeping the dice at the indexes `keep`."""

    box: Box | None = None
    keep: tuple[int, ...] = ()


# What a player expects of each box, for `normal`: using it for less is a loss.
USUAL: Mapping[Box, float] = {
    **{box: 2 * number for box, number in NUMBERS.items()},
    Box.STRAIGHT: 12,
    Box.FULL: 18,
    Box.POKER: 14,
    Box.GENERALA: 8,
    Box.DOUBLE: 1,
}


def choose(match: Match, seat: int, level: GeneralaLevel, rng: random.Random) -> Choice:
    """The bot's next move for `seat`."""
    if not match.rolls:
        return Choice()
    if level == GeneralaLevel.HARD:
        return _best(match, seat)
    return _by_eye(match, seat, rng, careful=level == GeneralaLevel.NORMAL)


def _best(match: Match, seat: int) -> Choice:
    """The move worth the most on average, to the end of the match."""
    sheet, double = match.sheets[seat], match.config.double

    def later(box: Box, scored: int) -> float:
        return AVERAGES[state({**sheet, box: scored}, double)] / 100

    dice, rolls_left = match.dice, ROLLS - match.rolls
    worth = {box: scored + later(box, scored) for box, scored in match.worth(seat).items()}
    box = max(worth, key=lambda b: worth[b])
    if not rolls_left:
        return Choice(box)
    kept = before_last(writer(sheet, match.open(seat), later), rolls_left)
    keep = best_keep(tuple(sorted(dice)), kept)
    return Choice(box) if worth[box] >= kept[keep] else Choice(keep=_indexes(dice, keep))


def _indexes(dice: Sequence[int], keep: Dice) -> tuple[int, ...]:
    """Where the numbers of `keep` are among the dice."""
    left = Counter(keep)
    out = []
    for i in range(DICE):
        if left[dice[i]]:
            left[dice[i]] -= 1
            out.append(i)
    return tuple(out)


def _by_eye(match: Match, seat: int, rng: random.Random, careful: bool) -> Choice:
    worth, dice = match.worth(seat), match.dice
    weighed = {box: scored - (USUAL[box] if careful else 0) for box, scored in worth.items()}
    most = max(weighed.values())
    box = rng.choice([b for b in weighed if weighed[b] == most])
    if match.rolls == ROLLS or worth[box] >= WORTH[Box.STRAIGHT]:  # out of rolls, or a game made
        return Choice(box)
    keep = _aim(dice, list(worth)) if careful else [_most_of(dice)] * DICE
    kept = _indexes(dice, tuple(keep))
    return Choice(keep=kept) if len(kept) < DICE else Choice(box)


def _most_of(dice: Sequence[int], numbers: Collection[int] = ()) -> int:
    """The number there is most of (the higher on a tie), of `numbers` if any came up."""
    counts = Counter(d for d in dice if d in numbers) or Counter(dice)
    return max(counts, key=lambda number: (counts[number], number))


def _aim(dice: Sequence[int], free: Collection[Box]) -> list[int]:
    """The numbers worth keeping for a box still open."""
    counts = Counter(dice)
    if Box.STRAIGHT in free:
        near = max((set(dice) & straight for straight in STRAIGHTS), key=len)
        if len(near) == DICE - 1:
            return list(near)
    if Box.FULL in free and sorted(counts.values()) == [1, 2, 2]:
        return [number for number in counts for _ in range(2) if counts[number] == 2]
    alike = {Box.POKER, Box.GENERALA, Box.DOUBLE} & set(free)
    open_numbers = [number for box, number in NUMBERS.items() if box in free]
    return [_most_of(dice, () if alike and max(counts.values()) > 2 else open_numbers)] * DICE
