"""Burako's tiles (U1): 1 to 13 in four colours, twice, and two jokers, 106 in all. Two
copies of a tile are equal, so a hand is a list where a tile may be twice."""

import random
from collections.abc import Iterable
from dataclasses import dataclass

COLORS = ("black", "blue", "red", "yellow")
JOKER_COLOR = "joker"  # the colour of the jokers, whose number is 0
TOP = 13


@dataclass(frozen=True, slots=True)
class Tile:
    number: int
    color: str

    def __post_init__(self) -> None:
        if self.color == JOKER_COLOR:
            if self.number != 0:
                raise ValueError("a joker has no number")
        elif self.color not in COLORS or not 1 <= self.number <= TOP:
            raise ValueError(f"invalid tile: {self.number} {self.color}")

    def __str__(self) -> str:
        return JOKER_COLOR if self.joker else f"{self.number} {self.color}"

    @property
    def joker(self) -> bool:
        return self.number == 0

    @property
    def wild(self) -> bool:
        """It can stand for another tile: a joker or a two (U1.2)."""
        return self.number in (0, 2)


JOKER = Tile(0, JOKER_COLOR)


def value(t: Tile) -> int:
    """What a tile is worth, down or in the hand (U1.3)."""
    if t.number in (0, 1, 2):
        return {0: 50, 1: 15, 2: 20}[t.number]
    return 10 if t.number >= 8 else 5


def total(tiles: Iterable[Tile]) -> int:
    return sum(value(t) for t in tiles)


def full_set() -> list[Tile]:
    """The 106 tiles (U1.1)."""
    numbered = [Tile(n, color) for color in COLORS for n in range(1, TOP + 1)]
    return [*numbered, *numbered, JOKER, JOKER]


def shuffled(rng: random.Random) -> list[Tile]:
    tiles = full_set()
    rng.shuffle(tiles)
    return tiles


def order(t: Tile) -> tuple[int, int]:
    """How a hand is sorted: by colour, 1 to 13, the jokers last."""
    return (len(COLORS) if t.joker else COLORS.index(t.color)), t.number
