# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy"]
# ///
"""The sounds of the MVP's victory scenes ($lib/victory): `frontend/static/audio/victory/`.

    uv run tools/victory/sounds.py tunes [character...]
    uv run tools/victory/sounds.py voices <folder> [character...]

`tunes` makes `<character>.ogg`, the music and the noises of its scene, from sums (`tunes.py`).
`voices` imports what the avatars say, which is recorded with a voice model outside
(docs/art-prompts.md, Part 7). In the folder there is, for each avatar, one take with all its words
in the order of `frontend/src/lib/victory/scenes/<character>.json` and a pause between them
(`<character>.wav`), or a file for each word (`<character>-<word>.wav`), which wins. Any format that
ffmpeg reads will do. They are cut and set as loud as each other, a pause inside one that is too
long for its scene is shortened, and nothing else.
"""

import argparse
import json
import subprocess
import sys
from itertools import pairwise
from pathlib import Path

import numpy as np
from instruments import RATE, Mix
from tunes import RECORDERS

ROOT = Path(__file__).resolve().parents[2] / "frontend"
VICTORY = ROOT / "src" / "lib" / "victory"
OUT = ROOT / "static" / "audio" / "victory"
# A silence shorter than this (s) is never between two words.
PAUSE = 0.3


def save(track: np.ndarray, out: Path, quality: int) -> None:
    channels = 1 if track.ndim == 1 else 2
    subprocess.run(  # noqa: S603
        ["ffmpeg", "-y",  # noqa: S607
         "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", str(channels), "-i", "-",
         "-map_metadata", "-1", "-c:a", "libvorbis", "-q:a", str(quality), str(out)],
        input=track.T.astype("<f4").tobytes(),
        check=True,
    )  # fmt: skip


def load(file: Path) -> np.ndarray:
    raw = subprocess.run(  # noqa: S603
        ["ffmpeg", "-v", "error", "-i", str(file), "-f", "f32le", "-ac", "1",  # noqa: S607
         "-ar", str(RATE), "-"],
        capture_output=True,
        check=True,
    ).stdout  # fmt: skip
    return np.frombuffer(raw, "<f4").astype(float)


def record(character: str, beat: dict) -> np.ndarray:
    length, line = beat["ms"] / 1000, beat["line"]
    mix = Mix(length)
    RECORDERS[character](mix, np.random.default_rng(7))
    # It steps back for the word, and goes with the picture.
    t = np.arange(mix.track.shape[1]) / RATE
    track = 0.55 * mix.track / np.abs(mix.track).max()
    return track * np.interp(t, [line - 0.05, line + 0.05, length - 0.4, length], [1, 0.4, 0.4, 0])


def spoken(x: np.ndarray, words: int) -> list[tuple[int, int]]:
    """From where to where each of the words is: between the longest silences, since a laugh or a
    sigh beside a word has a shorter one. Fewer, if it doesn't hear as many."""
    step = RATE // 100
    level = np.sqrt((x[: len(x) // step * step].reshape(-1, step) ** 2).mean(1))
    heard = np.flatnonzero(level > 0.03 * level.max())
    cuts = np.flatnonzero(np.diff(heard) > PAUSE * 100)
    pairs = zip(heard[[0, *(cuts + 1)]], heard[[*cuts, -1]], strict=True)
    # A click is not a word.
    parts = [(int(a), int(b) + 1) for a, b in pairs if b - a >= 8]
    while len(parts) > words:
        gaps = [after[0] - before[1] for before, after in pairwise(parts)]
        i = int(np.argmin(gaps))
        parts[i : i + 2] = [(parts[i][0], parts[i + 1][1])]
    return [(a * step, b * step) for a, b in parts]


def trimmed(x: np.ndarray, start: int, end: int) -> np.ndarray:
    """One word, with a little air, as loud as the others if its peaks have the room for it."""
    x = x[max(0, start - RATE // 50) : end + RATE // 8].copy()
    edge = RATE // 100
    x[:edge] *= np.linspace(0, 1, edge)
    x[-4 * edge :] *= np.linspace(1, 0, 4 * edge)
    loud = np.sqrt(np.mean(np.sort(x**2)[len(x) // 2 :]))
    return x * min(0.2 / loud, 0.92 / np.abs(x).max())


def fitted(x: np.ndarray, room: float) -> np.ndarray:
    """One that is too long for its scene, with the silences inside it (between a laugh and its
    word) as short as it takes, but never under 0.15 s. The voice isn't touched."""
    over = len(x) - int(room * RATE)
    parts = spoken(x, sys.maxsize)
    for before, after in reversed(list(pairwise(parts))):
        cut = min(over, after[0] - before[1] - 3 * RATE // 20)
        if cut <= 0:
            continue
        middle, edge = (before[1] + after[0]) // 2, RATE // 100
        a, b = x[: middle - cut // 2 + edge], x[middle - cut // 2 + cut :]
        blend = np.linspace(0, 1, edge)
        joint = a[-edge:] * (1 - blend) + b[:edge] * blend
        x = np.concatenate([a[:-edge], joint, b[edge:]])
        over -= cut
    return x


def voices(character: str, folder: Path) -> dict[str, np.ndarray]:
    """The words found for an avatar, by their ids."""
    words = json.loads((VICTORY / "scenes" / f"{character}.json").read_text())["words"]
    files = {f.stem.lower(): f for f in sorted(folder.iterdir()) if f.is_file()}
    found = {}
    if take := files.get(character):
        x = load(take)
        parts = spoken(x, len(words))
        if len(parts) != len(words):
            sys.exit(f"{take.name}: heard {len(parts)} words, not the {len(words)} of its scene")
        found = {w["id"]: trimmed(x, *part) for w, part in zip(words, parts, strict=True)}
    for word in words:
        if own := files.get(f"{character}-{word['id']}"):
            x = load(own)
            found[word["id"]] = trimmed(x, *spoken(x, 1)[0])
    return found


def main() -> None:
    parser = argparse.ArgumentParser(description=(__doc__ or "").split("\n")[0])
    todo = parser.add_subparsers(dest="what", required=True)
    todo.add_parser("tunes").add_argument("characters", nargs="*")
    takes = todo.add_parser("voices")
    takes.add_argument("folder", type=Path)
    takes.add_argument("characters", nargs="*")
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    beat = json.loads((VICTORY / "beat.json").read_text())
    room = beat["ms"] / 1000 - beat["line"] - 0.25
    for character in args.characters or RECORDERS:
        if args.what == "tunes":
            save(record(character, beat), OUT / f"{character}.ogg", 4)
            print(character)
            continue
        for word, x in voices(character, args.folder).items():
            x = fitted(x, room)  # noqa: PLW2901
            save(x, OUT / f"{character}-{word}.ogg", 6)
            long = len(x) / RATE
            print(f"{character}-{word}: {long:.2f} s", "(too long for its scene)" * (long > room))


if __name__ == "__main__":
    main()
