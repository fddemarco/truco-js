"""The dictionary of each language (P5), as the graph `tools/words/build.py` writes: one uint32
per edge, words with the same endings sharing them. Half a million Spanish words take 360 KB,
load at once and need no unpacking, on the server and in the browser alike.

An edge has its letter (bits 0-4, the index in `ALPHABET`), whether a word ends there (bit 5),
whether it is its node's last (bit 6) and where the next node's edges start (bits 7-31, 0 for
none). A node is the position of its first edge; `ROOT` is the first node's.
"""

import sys
from array import array
from functools import cache
from pathlib import Path

from app.wordboard.tiles import ALPHABET, Language

WORDS = Path(__file__).parent / "words"
ROOT = 1
INDEX = {letter: i for i, letter in enumerate(ALPHABET)}

type Edge = tuple[int, int, bool]  # letter, next node (0: none), a word ends here


class Lexicon:
    def __init__(self, data: bytes) -> None:
        self._edges = array("I")
        if self._edges.itemsize != 4:  # pragma: no cover (every platform we run on has 4)
            self._edges = array("L")
        self._edges.frombytes(data)
        if sys.byteorder == "big":  # pragma: no cover (the file is little-endian)
            self._edges.byteswap()
        self._nodes: dict[int, tuple[Edge, ...]] = {0: ()}

    def node(self, at: int) -> tuple[Edge, ...]:
        """A node's edges, kept once read: a bot's search visits the same ones many times."""
        found = self._nodes.get(at)
        if found is None:
            out = []
            i = at
            while True:
                e = self._edges[i]
                out.append((e & 31, e >> 7, bool(e & 32)))
                if e & 64:
                    break
                i += 1
            found = self._nodes[at] = tuple(out)
        return found

    def __contains__(self, word: str) -> bool:
        """Whether `word`, in the tiles' letters, is in the dictionary."""
        at, end = ROOT, False
        for letter in word.upper():
            index = INDEX.get(letter)
            for edge_letter, child, is_end in self.node(at):
                if edge_letter == index:
                    at, end = child, is_end
                    break
            else:
                return False
        return end


@cache
def lexicon(language: Language) -> Lexicon:
    return Lexicon((WORDS / f"{language}.dawg").read_bytes())


def _lines(name: str) -> list[str]:
    return (WORDS / name).read_text(encoding="utf-8").upper().split()


@cache
def common(language: Language, most: int) -> frozenset[str]:
    """The `most` most common words, for the bots that don't know the whole dictionary. The list
    has names and foreign words too, so a word still has to be in the dictionary."""
    return frozenset(_lines(f"{language}.common.txt")[:most])


@cache
def unsaid(language: Language) -> frozenset[str]:
    """Slurs: people may play them if they are in the dictionary, bots and hints never do."""
    return frozenset(_lines(f"{language}.unsaid.txt"))
