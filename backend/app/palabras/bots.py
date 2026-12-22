"""The server's bots, by level. They all look at every play their rack can make (moves.py) and
see only what a player sees: their tiles, the board, the scores and how many tiles are left.

- facil: plays short everyday words, worth under half of the best it sees.
- normal: plays everyday words, good ones but seldom the best.
- dificil: knows the whole dictionary, and weighs a play's points with the tiles it keeps.

The hints of an assisted partida are the dificil bot's plays.
"""

import random
from collections import Counter
from dataclasses import dataclass
from enum import StrEnum

from app.palabras.game import Partida
from app.palabras.lexicon import common, unsaid
from app.palabras.moves import Found, plays
from app.palabras.tiles import COMODIN, RACK


class PalabrasLevel(StrEnum):
    FACIL = "facil"
    NORMAL = "normal"
    DIFICIL = "dificil"


# The most common words each level knows (dificil: the whole dictionary).
VOCABULARY = {PalabrasLevel.FACIL: 6_000, PalabrasLevel.NORMAL: 20_000}
# How good a play they settle for, as a share of the best one they see: they pick one of the
# `NEAR` plays closest to it.
AIM = {PalabrasLevel.FACIL: 0.4, PalabrasLevel.NORMAL: 0.75}
NEAR = 4
SHORT = 5  # the longest word a facil bot plays
VOWELS = frozenset("AEIOU")
CHANGE_BELOW = 8  # a dificil bot with nothing better than this changes tiles instead


@dataclass(frozen=True)
class Choice:
    """What a bot does: a play, or the tiles to change; neither: it passes."""

    play: Found | None = None
    change: tuple[str, ...] = ()


def choose(partida: Partida, seat: int, level: PalabrasLevel, rng: random.Random) -> Choice:
    rack = partida.racks[seat]
    found = _known(partida, plays(partida.board, rack, partida.lexicon, partida.tiles), level)
    if not found:
        return Choice(change=_to_change(partida, rack, level))
    if level == PalabrasLevel.DIFICIL:
        ending = not partida.bag
        best = max(found, key=lambda f: (f.points + _keep_worth(partida, f, rack, ending), f.word))
        if best.points < CHANGE_BELOW and len(partida.bag) >= RACK:
            return Choice(change=_to_change(partida, rack, level))
        return Choice(best)
    aim = AIM[level] * max(f.points for f in found)
    nearest = sorted(found, key=lambda f: (abs(f.points - aim), f.word))[:NEAR]
    return Choice(rng.choice(nearest))


def _known(partida: Partida, found: list[Found], level: PalabrasLevel) -> list[Found]:
    """The plays whose every word the level knows."""
    lengua = partida.config.lengua
    never = unsaid(lengua)
    out = [f for f in found if never.isdisjoint((f.word, *f.crosses))]
    if level == PalabrasLevel.DIFICIL:
        return out
    words = common(lengua, VOCABULARY[level])
    out = [f for f in out if words.issuperset((f.word, *f.crosses))]
    if level == PalabrasLevel.FACIL:
        out = [f for f in out if len(f.word) <= SHORT] or out
    return out


def _kept(rack: list[str], used: list[str]) -> list[str]:
    return list((Counter(rack) - Counter(used)).elements())


def _keep_worth(partida: Partida, found: Found, rack: list[str], ending: bool) -> float:
    """What the tiles left after a play are worth to the next ones; with the bag empty, what
    they will cost."""
    kept = _kept(rack, [p.tile for p in found.placed])
    values = partida.tiles.values
    if ending:
        if not kept:  # goes out: it gains what the others hold, about that much
            return 10.0
        return -1.5 * sum(values[t] for t in kept)
    return leave(kept)


def leave(kept: list[str]) -> float:
    """How good the tiles kept are for the next word: a comodín and an S go anywhere, vowels and
    consonants should be about even, and repeats get in each other's way."""
    count = Counter(kept)
    worth = 18.0 * count[COMODIN] + 4.0 * min(count["S"], 1)
    worth -= 2.0 * sum(n - 1 for t, n in count.items() if t != COMODIN)
    letters = [t for t in kept if t != COMODIN]
    vowels = sum(t in VOWELS for t in letters)
    worth -= 1.5 * max(abs(2 * vowels - len(letters)) - 1, 0)
    return worth - 4.0 * count["Q"]


def _to_change(partida: Partida, rack: list[str], level: PalabrasLevel) -> tuple[str, ...]:
    """The tiles a bot changes: a dificil one keeps a few that go well together, the others
    change them all. As many as the bag has."""
    keep: list[str] = []
    if level == PalabrasLevel.DIFICIL:
        for tile in sorted(rack, key=lambda t: (t != COMODIN, partida.tiles.values[t], t)):
            if len(keep) < 3 and leave([*keep, tile]) >= leave(keep):
                keep.append(tile)
    return tuple(_kept(rack, keep)[: len(partida.bag)])
