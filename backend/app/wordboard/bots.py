"""The server's bots, by level. They all look at every play their rack can make (moves.py) and
see only what a player sees: their tiles, the board, the scores and how many tiles are left.

- easy: plays short everyday words, worth under half of the best it sees.
- normal: plays everyday words, good ones but seldom the best.
- hard: knows the whole dictionary, and weighs a play's points with the tiles it keeps.

The hints of an assisted match are the hard bot's plays.
"""

import random
from collections import Counter
from dataclasses import dataclass
from enum import StrEnum

from app.wordboard.game import Match
from app.wordboard.lexicon import common, unsaid
from app.wordboard.moves import Found, plays
from app.wordboard.tiles import JOKER, RACK


class WordboardLevel(StrEnum):
    EASY = "easy"
    NORMAL = "normal"
    HARD = "hard"


# The most common words each level knows (hard: the whole dictionary).
VOCABULARY = {WordboardLevel.EASY: 6_000, WordboardLevel.NORMAL: 20_000}
# How good a play they settle for, as a share of the best one they see: they pick one of the
# `NEAR` plays closest to it.
AIM = {WordboardLevel.EASY: 0.4, WordboardLevel.NORMAL: 0.75}
NEAR = 4
SHORT = 5  # the longest word an easy bot plays
VOWELS = frozenset("AEIOU")
CHANGE_BELOW = 8  # a hard bot with nothing better than this changes tiles instead


@dataclass(frozen=True)
class Choice:
    """What a bot does: a play, or the tiles to change; neither: it passes."""

    play: Found | None = None
    change: tuple[str, ...] = ()


def choose(match: Match, seat: int, level: WordboardLevel, rng: random.Random) -> Choice:
    rack = match.racks[seat]
    found = _known(match, plays(match.board, rack, match.lexicon, match.tiles), level)
    if not found:
        return Choice(change=_to_change(match, rack, level))
    if level == WordboardLevel.HARD:
        ending = not match.bag
        best = max(found, key=lambda f: (f.points + _keep_worth(match, f, rack, ending), f.word))
        if best.points < CHANGE_BELOW and len(match.bag) >= RACK:
            return Choice(change=_to_change(match, rack, level))
        return Choice(best)
    aim = AIM[level] * max(f.points for f in found)
    nearest = sorted(found, key=lambda f: (abs(f.points - aim), f.word))[:NEAR]
    return Choice(rng.choice(nearest))


def _known(match: Match, found: list[Found], level: WordboardLevel) -> list[Found]:
    """The plays whose every word the level knows."""
    language = match.config.language
    never = unsaid(language)
    out = [f for f in found if never.isdisjoint((f.word, *f.crosses))]
    if level == WordboardLevel.HARD:
        return out
    words = common(language, VOCABULARY[level])
    out = [f for f in out if words.issuperset((f.word, *f.crosses))]
    if level == WordboardLevel.EASY:
        out = [f for f in out if len(f.word) <= SHORT] or out
    return out


def _kept(rack: list[str], used: list[str]) -> list[str]:
    return list((Counter(rack) - Counter(used)).elements())


def _keep_worth(match: Match, found: Found, rack: list[str], ending: bool) -> float:
    """What the tiles left after a play are worth to the next ones; with the bag empty, what
    they will cost."""
    kept = _kept(rack, [p.tile for p in found.placed])
    values = match.tiles.values
    if ending:
        if not kept:  # goes out: it gains what the others hold, about that much
            return 10.0
        return -1.5 * sum(values[t] for t in kept)
    return leave(kept)


def leave(kept: list[str]) -> float:
    """How good the tiles kept are for the next word: a joker and an S go anywhere, vowels and
    consonants should be about even, and repeats get in each other's way."""
    count = Counter(kept)
    worth = 18.0 * count[JOKER] + 4.0 * min(count["S"], 1)
    worth -= 2.0 * sum(n - 1 for t, n in count.items() if t != JOKER)
    letters = [t for t in kept if t != JOKER]
    vowels = sum(t in VOWELS for t in letters)
    worth -= 1.5 * max(abs(2 * vowels - len(letters)) - 1, 0)
    return worth - 4.0 * count["Q"]


def _to_change(match: Match, rack: list[str], level: WordboardLevel) -> tuple[str, ...]:
    """The tiles a bot changes: a hard one keeps a few that go well together, the others
    change them all. As many as the bag has."""
    keep: list[str] = []
    if level == WordboardLevel.HARD:
        for tile in sorted(rack, key=lambda t: (t != JOKER, match.tiles.values[t], t)):
            if len(keep) < 3 and leave([*keep, tile]) >= leave(keep):
                keep.append(tile)
    return tuple(_kept(rack, keep)[: len(match.bag)])
