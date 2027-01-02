"""Pig's server bots, at three levels: which card each passes (a pure function of
what the seat sees: its hand and the cards it got from the right) and how fast it puts the
hand down.

- `easy`: often passes a card at random, and is slow on the table.
- `normal`: collects the number it holds most of and passes one of the number it holds
  fewest of.
- `hard`: as `normal`, and among numbers held as often collects the one coming from the
  right more (the right neighbour isn't collecting it); quick on the table.
"""

import random
from collections import Counter
from enum import StrEnum

from app.pig.cards import Card
from app.pig.game import Round


class PigLevel(StrEnum):
    EASY = "easy"
    NORMAL = "normal"
    HARD = "hard"


# How long a bot takes (ms, drawn between the two) to put its hand down with four of a kind
# (V5) and after another hand (V6).
PLANT_MS = {
    PigLevel.EASY: (1600, 3400),
    PigLevel.NORMAL: (900, 2000),
    PigLevel.HARD: (450, 1100),
}
FOLLOW_MS = {
    PigLevel.EASY: (900, 2200),
    PigLevel.NORMAL: (550, 1300),
    PigLevel.HARD: (300, 800),
}
RANDOM_PASS = {PigLevel.EASY: 0.4, PigLevel.NORMAL: 0.0, PigLevel.HARD: 0.0}


def target(rnd: Round, seat: int, level: PigLevel, rng: random.Random) -> int:
    """The number the seat collects: the one it holds most of (V5.1)."""
    counts = Counter(c.number for c in rnd.hands[seat])
    best = max(counts.values())
    tied = sorted(n for n, k in counts.items() if k == best)
    if level == PigLevel.HARD and len(tied) > 1:
        came = Counter(c.number for c in rnd.received[seat])
        most = max(came[n] for n in tied)
        tied = [n for n in tied if came[n] == most]
    return rng.choice(tied)


def choose(rnd: Round, seat: int, level: PigLevel, rng: random.Random) -> Card:
    """The card the bot passes (V4.1): always one of its own."""
    hand = rnd.hands[seat]
    if not hand:
        raise ValueError(f"seat {seat} holds no cards")
    if rng.random() < RANDOM_PASS[level]:
        return rng.choice(hand)
    keep = target(rnd, seat, level, rng)
    counts = Counter(c.number for c in hand)
    others = [c for c in hand if c.number != keep]
    fewest = min(counts[c.number] for c in others)
    return rng.choice([c for c in others if counts[c.number] == fewest])


def plant_delay(level: PigLevel, rng: random.Random) -> int:
    lo, hi = PLANT_MS[level]
    return rng.randint(lo, hi)


def follow_delay(level: PigLevel, rng: random.Random) -> int:
    lo, hi = FOLLOW_MS[level]
    return rng.randint(lo, hi)
