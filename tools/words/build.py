# /// script
# requires-python = ">=3.12"
# dependencies = ["msgpack>=1.1"]
# ///
"""Build the word game's dictionaries (backend/app/palabras/words/) from their sources.

    uv run tools/words/build.py            # download the pinned sources, write the files
    uv run tools/words/build.py --check    # the committed files are what the sources give
    uv run tools/words/build.py --dump es  # every Spanish word, to read or diff

Each source is pinned by version and SHA-256, and its licence allows a public site to ship what
is made from it (docs/adr/0015-word-lists-with-free-licences.md; the notices are in
backend/app/palabras/words/LICENSES.md):

- English: ENABLE, in the public domain, from the CPAN module Games::Word::Wordlist::Enable.
- Spanish: RLA-ES's spelling dictionary of Argentina (GPL 3 / LGPL 3 / MPL 1.1, used under the
  MPL), from the npm package dictionary-es-ar, and its general one, from dictionary-es. They
  are Hunspell dictionaries: words with flags, and the endings and prefixes each flag allows,
  which this script expands.
- Both, by hand: `en.extra.txt`, `es.extra.txt` (words in use the sources lack) and
  `es.exclude.txt` (abbreviations RLA-ES lists as words), beside this script.
- Which words are common, for the easier bots: wordfreq's data (CC BY-SA 4.0).

What it writes, per language:

- `<lang>.dawg`: every word of 2 to 15 letters as a graph with shared endings (a DAWG), one
  little-endian uint32 per edge: letter (bits 0-4, its index in ALPHABET), end of a word (bit 5),
  the node's last edge (bit 6) and the child node's first edge (bits 7-31, 0: none). Edge 0 is
  padding; the root's edges start at 1. `app/palabras/lexicon.py` reads it.
- `<lang>.common.txt`: the most common words, the most common first.

Words are written with the tiles' letters: A to Z and Ñ, without accents or diaeresis.
"""

import argparse
import gzip
import hashlib
import io
import re
import struct
import sys
import tarfile
import unicodedata
import urllib.request
import zipfile
from collections import defaultdict
from collections.abc import Iterable, Iterator
from pathlib import Path

import msgpack

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "backend" / "app" / "palabras" / "words"
CACHE = Path.home() / ".cache" / "truco-words"
ALPHABET = "abcdefghijklmnopqrstuvwxyzñ"
MIN, MAX = 2, 15
COMMON = 30_000

SOURCES = {
    "enable": (
        "https://www.cpan.org/authors/id/A/AB/ABIGAIL/Games-Word-Wordlist-Enable-2010090401.tar.gz",
        "ce5a63540c590bdc6f1ad0cd1785b21fa993b9aa2975e224f4ad63467dab25df",
    ),
    "rla-es_AR": (
        "https://registry.npmjs.org/dictionary-es-ar/-/dictionary-es-ar-2.0.0.tgz",
        "1adeb9dcea4ae0f8aa0cc3ffcc7e6994eec920d6fabb52307f203d0ccaf3a6b5",
    ),
    "rla-es": (
        "https://registry.npmjs.org/dictionary-es/-/dictionary-es-4.0.0.tgz",
        "b46986527b23ff1a578d601db7f1e6dc80cc36b728fdcb6044b5212e12e202d5",
    ),
    "wordfreq": (
        "https://files.pythonhosted.org/packages/24/61/62835c475d69872d30689f284497853fe33fe1d6dd18f57346d13305861d/"
        "wordfreq-3.1.1-py3-none-any.whl",
        "4b1c6ecffc6198be3396d5cf871c4423ca71c907c231348d352dd54d62b97473",
    ),
}


def fetch(name: str) -> bytes:
    """The pinned file, downloaded once: kept in ~/.cache under its hash."""
    url, sha = SOURCES[name]
    kept = CACHE / sha
    if kept.exists():
        data = kept.read_bytes()
    else:
        with urllib.request.urlopen(url, timeout=120) as res:  # noqa: S310 (pinned https URLs)
            data = res.read()
    if hashlib.sha256(data).hexdigest() != sha:
        sys.exit(f"{name}: {url} is not the pinned file")
    CACHE.mkdir(parents=True, exist_ok=True)
    kept.write_bytes(data)
    return data


def member(archive: bytes, name: str) -> str:
    with tarfile.open(fileobj=io.BytesIO(archive)) as tar:
        found = next(m for m in tar.getmembers() if m.name.endswith(name))
        file = tar.extractfile(found)
        assert file is not None
        return file.read().decode("utf-8")


def fold(word: str) -> str:
    """The word as its tiles spell it: no accents or diaeresis, the ñ kept."""
    kept = word.replace("ñ", "\0")
    plain = unicodedata.normalize("NFD", kept)
    return "".join(c for c in plain if not unicodedata.combining(c)).replace("\0", "ñ")


def playable(words: Iterable[str]) -> set[str]:
    """Lower-case words only: names, initials and anything with a hyphen or a point stay out."""
    letters = set(ALPHABET)
    folded = (fold(w) for w in words if w.islower())
    return {w for w in folded if MIN <= len(w) <= MAX and letters.issuperset(w)}


def by_hand(name: str) -> set[str]:
    """The words of one of our own lists (`es.extra.txt`...), as the tiles spell them."""
    lines = (HERE / name).read_text(encoding="utf-8").splitlines()
    return playable(w for line in lines if not line.startswith("#") for w in line.split())


# --- English ------------------------------------------------------------------------------


def english() -> set[str]:
    module = member(fetch("enable"), "Wordlist/Enable.pm")
    return playable(module.split("\n__DATA__\n", 1)[1].split()) | by_hand("en.extra.txt")


# --- Spanish: a Hunspell dictionary, expanded ----------------------------------------------


class Affixes:
    """The .aff file's prefixes and suffixes, by flag."""

    def __init__(self, text: str) -> None:
        self.rules: dict[str, dict[str, list[tuple[str, str, str, re.Pattern[str]]]]] = {
            "PFX": defaultdict(list),
            "SFX": defaultdict(list),
        }
        for line in text.splitlines():
            p = line.split()
            if len(p) < 5 or p[0] not in self.rules:
                continue  # a header or another directive
            kind, flag, strip, add, condition = p[:5]
            add, _, more = add.partition("/")
            pattern = f"(?:{condition})$" if kind == "SFX" else f"^(?:{condition})"
            strip, add = ("" if x == "0" else x for x in (strip, add))
            self.rules[kind][flag].append((strip, add, more, re.compile(pattern)))

    def suffixed(self, word: str, flags: str) -> Iterator[str]:
        for flag in flags:
            for strip, add, more, condition in self.rules["SFX"].get(flag, ()):
                if word.endswith(strip) and condition.search(word):
                    out = word[: len(word) - len(strip)] + add
                    yield out
                    if more:  # an ending that takes endings itself: -ción, -ciones
                        yield from self.suffixed(out, more)

    def forms(self, word: str, flags: str) -> Iterator[str]:
        bases = [word, *self.suffixed(word, flags)]
        yield from bases
        for flag in flags:
            for strip, add, _, condition in self.rules["PFX"].get(flag, ()):
                for base in bases:
                    if base.startswith(strip) and condition.search(base):
                        yield add + base[len(strip) :]


def rla(name: str) -> set[str]:
    archive = fetch(name)
    affixes = Affixes(member(archive, "index.aff"))
    words: set[str] = set()
    for line in member(archive, "index.dic").splitlines()[1:]:
        word, _, flags = line.strip().partition("/")
        # RLA-ES keeps the verbs with pronouns attached (dámelo, comerlo) under flags of their
        # own, the ones that aren't ASCII letters: those forms don't count in the game (P5.3).
        words.update(affixes.forms(word, "".join(f for f in flags if f.isascii())))
    return playable(words)


def spanish() -> set[str]:
    """Argentina's dictionary and the general one: vos and vosotros, colectivo and autobús."""
    words = rla("rla-es_AR") | rla("rla-es")
    vowels = re.compile("[aeiouy]")
    words = {w for w in words if vowels.search(w)}  # km, cm, tfno: symbols, not words
    return words - by_hand("es.exclude.txt") | by_hand("es.extra.txt")


# --- common words -------------------------------------------------------------------------


def common(lang: str) -> list[str]:
    """wordfreq's words that the tiles can spell, the most common first: its file is a header
    and then a list of words per hundredth of a decimal order, from the most frequent."""
    with zipfile.ZipFile(io.BytesIO(fetch("wordfreq"))) as wheel:
        packed = gzip.decompress(wheel.read(f"wordfreq/data/large_{lang}.msgpack.gz"))
    out: dict[str, None] = {}
    letters = set(ALPHABET)
    for bucket in msgpack.unpackb(packed, raw=False)[1:]:
        for word in sorted(fold(w) for w in bucket):
            if MIN <= len(word) <= MAX and letters.issuperset(word):
                out.setdefault(word)
        if len(out) >= COMMON:
            break
    return list(out)[:COMMON]


# --- the graph ----------------------------------------------------------------------------


def dawg(words: Iterable[str]) -> bytes:
    """The smallest graph of `words`: nodes with the same endings are one node (Daciuk's
    incremental construction over the words in the alphabet's order)."""
    index = {c: i for i, c in enumerate(ALPHABET)}
    coded = sorted(bytes(index[c] for c in w) for w in words)
    # A node is {letter: [child, ends a word]}; once finished, its edges as a tuple of ids.
    ids: dict[tuple[tuple[int, int, bool], ...], int] = {(): 0}
    nodes: list[tuple[tuple[int, int, bool], ...]] = [()]

    def finish(node: dict[int, list]) -> int:
        edges = tuple((c, child, end) for c, (child, end) in sorted(node.items()))
        if edges not in ids:
            ids[edges] = len(nodes)
            nodes.append(edges)
        return ids[edges]

    path: list[dict[int, list]] = [{}]  # the nodes along the last word, still open
    last = b""

    def close(depth: int) -> None:
        while len(path) > depth + 1:
            done = path.pop()
            path[-1][last[len(path) - 1]][0] = finish(done)

    for word in coded:
        shared = 0
        while shared < min(len(word), len(last)) and word[shared] == last[shared]:
            shared += 1
        close(shared)
        last = word
        for i in range(shared, len(word)):
            path[-1][word[i]] = [0, i == len(word) - 1]
            path.append({})
    close(0)
    root = finish(path[0])

    # Lay the nodes out, the root first.
    order = [root, *(i for i in range(1, len(nodes)) if i != root)]
    start, at = {0: 0}, 1
    for i in order:
        start[i] = at
        at += len(nodes[i])
    out = [0]
    for i in order:
        for k, (letter, child, end) in enumerate(nodes[i]):
            is_last = k == len(nodes[i]) - 1
            out.append(letter | end << 5 | is_last << 6 | start[child] << 7)
    return struct.pack(f"<{len(out)}I", *out)


WORDS = {"en": english, "es": spanish}


def build(lang: str) -> dict[str, bytes]:
    words = WORDS[lang]()
    graph = dawg(words)
    often = common(lang)
    print(f"{lang}: {len(words)} words, {len(graph) // 1024} KB; {len(often)} common")
    return {f"{lang}.dawg": graph, f"{lang}.common.txt": ("\n".join(often) + "\n").encode()}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--check", action="store_true", help="compare instead of writing")
    parser.add_argument("--dump", choices=WORDS, help="print a language's words and stop")
    args = parser.parse_args()
    if args.dump:
        print("\n".join(sorted(WORDS[args.dump]())))
        return
    stale = []
    for lang in WORDS:
        for name, data in build(lang).items():
            path = OUT / name
            if args.check:
                if not path.exists() or path.read_bytes() != data:
                    stale.append(name)
            else:
                path.write_bytes(data)
    if stale:
        sys.exit(f"not what the sources give: {', '.join(stale)}")


if __name__ == "__main__":
    main()
