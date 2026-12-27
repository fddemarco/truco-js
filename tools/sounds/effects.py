# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy"]
# ///
"""The table's sound effects: `card`, `shuffle` and `turn` in `frontend/static/audio/`.

    uv run tools/sounds/effects.py [name...]

Nothing in them is recorded: they are sums of noise and sines, the same every time. A card is a
slap of filtered noise over the short thump of the felt; a shuffle, some forty of them, small and
ever closer; the turn, two notes of a soft bell. Needs ffmpeg.
"""

import subprocess
import sys
from pathlib import Path

import numpy as np

RATE = 44100
OUT = Path(__file__).resolve().parents[2] / "frontend" / "static" / "audio"


def seconds(length: float) -> np.ndarray:
    return np.arange(round(length * RATE)) / RATE


def noise(rng: np.random.Generator, length: float, low: float, high: float) -> np.ndarray:
    """Noise between two frequencies, with soft shoulders, at a level of 1."""
    x = rng.standard_normal(round(length * RATE))
    f = np.maximum(np.fft.rfftfreq(len(x), 1 / RATE), 1)
    shape = 1 / np.sqrt((1 + (low / f) ** 4) * (1 + (f / high) ** 4))
    x = np.fft.irfft(np.fft.rfft(x) * shape, len(x))
    return x / x.std()


def add(track: np.ndarray, sound: np.ndarray, at: float) -> None:
    start = round(at * RATE)
    room = min(len(sound), len(track) - start)
    track[start : start + room] += sound[:room]


def slap(rng: np.random.Generator, size: float, bright: float) -> np.ndarray:
    """A piece of card that hits something: a click, and the air that it pushes. `size` is how
    long it lasts (1, a whole card on the table) and `bright` the top of its noise (Hz)."""
    t = seconds(0.16 * size)
    hit = noise(rng, 0.16 * size, 500, bright) * np.exp(-t / (0.007 * size))
    air = noise(rng, 0.16 * size, 250, 1400) * np.exp(-t / (0.022 * size))
    return (hit + 0.35 * air) * np.minimum(t / 0.0006, 1)


def card() -> np.ndarray:
    """It lands on one edge, then flat, and the felt answers."""
    rng = np.random.default_rng(3)
    track = np.zeros(round(0.2 * RATE))
    add(track, 0.3 * slap(rng, 0.4, 6000), 0.004)
    add(track, slap(rng, 1, 3400), 0.013)
    t = seconds(0.12)
    thump = np.sin(2 * np.pi * (150 * t + 2.2 * (1 - np.exp(-t / 0.012)))) * np.exp(-t / 0.009)
    add(track, 1.1 * thump * np.minimum(t / 0.001, 1), 0.013)
    return track


def shuffle() -> np.ndarray:
    """A riffle: the two halves fall into each other, faster and faster, and then slide home."""
    rng = np.random.default_rng(11)
    track = np.zeros(round(1.1 * RATE))
    at = 0.03
    for i in range(36):
        done = i / 35
        level = (0.45 + 0.55 * done) * rng.uniform(0.6, 1)
        add(track, level * slap(rng, rng.uniform(0.25, 0.45), rng.uniform(7000, 12000)), at)
        at += (0.027 - 0.019 * done) * rng.uniform(0.7, 1.3)
    # The slide: a breath of noise with the edges of the cards still ticking in it.
    t = seconds(0.2)
    slide = noise(rng, 0.2, 2000, 10000) * np.sin(np.pi * t / 0.2) ** 2
    add(track, 0.13 * slide, at + 0.02)
    for _ in range(9):
        add(track, 0.4 * slap(rng, 0.25, 9000), at + 0.02 + rng.uniform(0.03, 0.17))
    # And a tap on the table to square them.
    add(track, 0.8 * slap(rng, 0.8, 3500), at + 0.24)
    return track


def bell(pitch: float, length: float) -> np.ndarray:
    """A bar of metal hit with a soft mallet: its high partials die first."""
    t = seconds(length)
    partials = [(1, 1, 0.5), (2, 0.28, 0.35), (3.93, 0.16, 0.14), (9.2, 0.03, 0.04)]
    x = sum(
        level * np.sin(2 * np.pi * pitch * ratio * t) * np.exp(-t / fade)
        for ratio, level, fade in partials
    )
    return x * np.minimum(t / 0.004, 1)


def turn() -> np.ndarray:
    """Two notes going up a fourth: it's your move."""
    track = np.zeros(round(1.6 * RATE))
    add(track, 0.8 * bell(880, 1.6), 0.01)
    add(track, bell(1174.66, 1.5), 0.13)
    return track


# Each effect with the level (dBFS) of its loudest 50 ms: as loud as each other to the ear.
EFFECTS = {"card": (card, -17), "shuffle": (shuffle, -14), "turn": (turn, -13)}


def finish(x: np.ndarray, level: float) -> np.ndarray:
    """No click at the end, at its level, and with its peaks held under -1 dBFS."""
    tail = min(len(x) // 3, round(0.3 * RATE))
    x[-tail:] *= np.cos(np.linspace(0, np.pi / 2, tail)) ** 2
    window = np.ones(round(0.05 * RATE)) / round(0.05 * RATE)
    x = x * 10 ** (level / 20) / np.sqrt(np.convolve(x**2, window, "same").max())
    top = 10 ** (-1 / 20)
    return top * np.tanh(x / top)


def save(name: str) -> None:
    make, level = EFFECTS[name]
    subprocess.run(  # noqa: S603
        ["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "1",  # noqa: S607
         "-i", "-", "-map_metadata", "-1", "-c:a", "libvorbis", "-q:a", "6",
         str(OUT / f"{name}.ogg")],
        input=finish(make(), level).astype("<f4").tobytes(),
        check=True,
    )  # fmt: skip


if __name__ == "__main__":
    for effect in sys.argv[1:] or EFFECTS:
        save(effect)
