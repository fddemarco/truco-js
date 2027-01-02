"""Small dictionaries and boards for the word game's tests."""

import random
import struct

from app.wordboard.board import SIZE, Board, Placed
from app.wordboard.game import Config, Match
from app.wordboard.lexicon import INDEX, Lexicon
from app.wordboard.tiles import Language


def small_lexicon(words) -> Lexicon:
    """`words` as a graph in the dictionaries' format (a plain trie: no shared endings)."""
    trie: dict = {}
    for word in words:
        node = trie
        for letter in word.upper():
            node = node.setdefault(INDEX[letter], {})
        node["end"] = True
    out, queue = [0], [trie]
    starts = {id(trie): 1}
    size = 1 + len([k for k in trie if k != "end"])
    while queue:
        node = queue.pop(0)
        edges = sorted((k, v) for k, v in node.items() if k != "end")
        for i, (letter, child) in enumerate(edges):
            after = len([k for k in child if k != "end"])
            starts[id(child)] = size if after else 0
            size += after
            last = i == len(edges) - 1
            out.append(letter | ("end" in child) << 5 | last << 6 | starts[id(child)] << 7)
            if after:
                queue.append(child)
    return Lexicon(struct.pack(f"<{len(out)}I", *out))


def word(text: str, row: int, col: int, down: bool = False) -> list[Placed]:
    """The tiles of a word from a square on; a letter in lower case is a joker, "." skips a
    square (a letter already there)."""
    return [
        Placed(row + i * down, col + i * (not down), c.upper(), c.islower())
        for i, c in enumerate(text)
        if c != "."
    ]


def board(*lines: str) -> Board:
    """A board from its first rows; the rest is empty."""
    rows = [list(line.ljust(SIZE, ".")) for line in lines]
    rows += [["."] * SIZE for _ in range(SIZE - len(rows))]
    return Board(rows)


def match(*racks: str, language=Language.ES, bag: str | None = None, to_act=0, seed=1) -> Match:
    """A dealt match with the racks given."""
    p = Match(Config(len(racks), language), random.Random(seed))
    p.deal()
    p.racks = [list(r) for r in racks]
    if bag is not None:
        p.bag = list(bag)
    p.to_act = to_act
    return p
