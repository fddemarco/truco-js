"""The tiles of each language (P1): how many of each letter, what they are worth, and the bag.

A tile is its letter in upper case, or `COMODIN` ("?"), which stands for any letter and is worth
nothing. On the board a comodín is written as its letter in lower case.

The counts and values are this game's own, worked out from how often each letter comes up in
the common words of our dictionaries. In Spanish there are no tiles for K and W (few words have
them: a comodín does), nor for CH, LL and RR, which are two tiles each.
"""

import random
from dataclasses import dataclass
from enum import StrEnum

COMODIN = "?"
RACK = 7  # tiles in hand (P2.2)
ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZÑ"


class Lengua(StrEnum):
    """The language a partida is played in, whatever the app's is."""

    ES = "es"
    EN = "en"


@dataclass(frozen=True)
class TileSet:
    counts: dict[str, int]
    values: dict[str, int]

    def bag(self) -> list[str]:
        return [tile for tile, n in self.counts.items() for _ in range(n)]


def _tiles(spec: str) -> TileSet:
    """`A10/1`: ten As, worth 1. A count of 0 is a letter only a comodín can be."""
    counts, values = {COMODIN: 2}, {COMODIN: 0}
    for item in spec.split():
        count, value = item[1:].split("/")
        counts[item[0]], values[item[0]] = int(count), int(value)
    return TileSet(counts, values)


TILES: dict[Lengua, TileSet] = {
    Lengua.ES: _tiles(
        "A10/1 E9/1 O8/1 S6/1 R6/1 I5/1 N5/1 L4/1 U4/1 T4/1 D3/2 C3/2 M2/2 P2/2 B1/3 G1/3 "
        "F1/4 H1/4 V1/4 Y1/4 Z1/5 J1/6 Q1/7 Ñ1/8 X1/8 K0/0 W0/0"
    ),
    Lengua.EN: _tiles(
        "E10/1 A8/1 I6/1 O5/1 N5/1 R5/1 S5/1 T5/1 L4/1 D4/2 U3/2 C3/2 G2/2 H2/3 M2/3 P2/3 "
        "Y2/3 B1/4 F1/4 W1/4 K1/5 V1/5 X1/7 J1/8 Q1/9 Z1/9"
    ),
}


def letters(lengua: Lengua) -> list[str]:
    """What a comodín can be."""
    return [t for t in TILES[lengua].counts if t != COMODIN]


def draw(bag: list[str], n: int, rng: random.Random) -> list[str]:
    """Take `n` tiles from the bag without looking (fewer if it runs out)."""
    out = []
    for _ in range(min(n, len(bag))):
        out.append(bag.pop(rng.randrange(len(bag))))
    return out
