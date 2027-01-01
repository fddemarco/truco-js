# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy"]
# ///
"""The sound effects of the tables and the story, in `frontend/static/audio/`.

    uv run tools/sounds/effects.py [name...]

Nothing in them is recorded: they are made of noise and sines, the same every time. A card is a
slap of filtered noise over the short thump of the felt; a shuffle, some forty of them, small and
ever closer. Lifting cards is a slide and a tap, a sweep the whole table gone in one go, and a cut a
card and a knuckle on the wood. A game won is four notes up, and one lost three down. The story has
the rain on the street, which goes round, the blip of a letter in a dialog box, and its curtain:
velvet that drags, the rings that run along the rail, and a thump where the two halves meet. Needs
ffmpeg.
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


def capture() -> np.ndarray:
    """Cards drawn together over the felt, and squared with a tap."""
    rng = np.random.default_rng(17)
    track = np.zeros(round(0.42 * RATE))
    t = seconds(0.2)
    add(track, 0.22 * noise(rng, 0.2, 900, 6000) * np.sin(np.pi * t / 0.2) ** 2, 0.01)
    for at in (0.05, 0.1, 0.15):
        add(track, 0.45 * slap(rng, 0.35, 7000), at)
    add(track, slap(rng, 0.9, 3200), 0.22)
    return track


def sweep() -> np.ndarray:
    """A broom over the whole felt, and a bright pair of notes as the last card leaves."""
    rng = np.random.default_rng(23)
    track = np.zeros(round(1.0 * RATE))
    for at, level in ((0.0, 0.5), (0.2, 0.75)):
        t = seconds(0.26)
        brush = noise(rng, 0.26, 700, 7500) * np.sin(np.pi * t / 0.26) ** 2
        add(track, level * brush, at)
    add(track, tune([784, 1175], 0.09, 0.5), 0.42)
    return track


def cut() -> np.ndarray:
    """A card put down on its face, and two knocks on the table."""
    rng = np.random.default_rng(31)
    track = np.zeros(round(0.55 * RATE))
    add(track, 0.7 * slap(rng, 1, 3400), 0.005)
    t = seconds(0.14)
    wood = (np.sin(2 * np.pi * 190 * t) + 0.5 * np.sin(2 * np.pi * 410 * t)) * np.exp(-t / 0.025)
    for at in (0.16, 0.3):
        add(track, 1.5 * wood * np.minimum(t / 0.001, 1), at)
        add(track, 0.35 * slap(rng, 0.4, 1800), at)
    return track


def tune(notes: list[float], step: float, last: float) -> np.ndarray:
    """Notes of a small bell, one after another, the last one long."""
    track = np.zeros(round((step * len(notes) + last + 0.1) * RATE))
    for i, pitch in enumerate(notes):
        long = last if i == len(notes) - 1 else step * 2
        t = seconds(long)
        wave = sum(np.sin(2 * np.pi * pitch * k * t) / k**1.8 for k in (1, 2, 3))
        add(track, wave * np.minimum(t / 0.004, 1) * np.exp(-t / (long * 0.35)), i * step)
    return track


def win() -> np.ndarray:
    return tune([523.25, 659.25, 783.99, 1046.5], 0.13, 1.0)


def lose() -> np.ndarray:
    return tune([392, 349.23, 293.66], 0.22, 0.9)


def rain() -> np.ndarray:
    """Fourteen seconds of rain on the cobbles: a hiss that breathes, and drops near and far. Its
    end is folded over its beginning, so it goes round without a seam."""
    rng = np.random.default_rng(29)
    length, fold = 14.0, 2.0
    track = noise(rng, length + fold, 500, 9000) + 0.7 * noise(rng, length + fold, 120, 700)
    t = seconds(length + fold)
    track *= 1 + 0.12 * np.sin(2 * np.pi * t / 7) + 0.08 * np.sin(2 * np.pi * t / 3.5 + 1)
    for _ in range(900):
        size = rng.uniform(0.004, 0.02)
        drop = np.exp(-seconds(size * 6) / size)
        drop *= np.sin(2 * np.pi * rng.uniform(900, 4200) * seconds(size * 6))
        add(track, rng.uniform(0.4, 2.2) * drop, rng.uniform(0, length + fold - 0.2))
    over = round(fold * RATE)
    up = np.sin(np.linspace(0, np.pi / 2, over))
    track[:over] = track[:over] * up + track[-over:] * up[::-1]
    return track[:-over]


def curtain(*, closes: bool) -> np.ndarray:
    """Velvet on a stage, for the 2.7 seconds that it moves (`MOVE_MS`, Curtain.svelte): the cloth
    is loudest where it is fastest, which is early when it closes and late when it opens."""
    rng = np.random.default_rng(11 if closes else 12)
    length = 2.7
    track = np.zeros(round((length + 0.4) * RATE))
    t = seconds(length)
    u = t / length
    speed = np.sin(np.pi * u ** (0.6 if closes else 1.7)) ** 1.3
    # The folds: it comes in waves and never as one even hiss.
    folds = 0.7 + 0.3 * np.sin(2 * np.pi * (2.2 * t + 0.35 * np.sin(2 * np.pi * 0.9 * t)))
    add(track, speed * folds * noise(rng, length, 180, 1100), 0)
    add(track, 0.22 * speed * noise(rng, length, 1500, 4500), 0)
    for at in np.linspace(0.12, 0.9, 20) + rng.uniform(-0.015, 0.015, 20):
        ring = seconds(0.09)
        tone = sum(np.sin(2 * np.pi * f * rng.uniform(0.96, 1.04) * ring) for f in (2350, 3720))
        level = 0.28 * speed[round(at * length * RATE)] * rng.uniform(0.4, 1)
        add(track, level * tone * np.exp(-ring / 0.014) * np.minimum(ring / 0.001, 1), at * length)
    if closes:
        t = seconds(0.35)
        thump = np.sin(2 * np.pi * 62 * t) * np.exp(-t / 0.07)
        soft = 0.25 * noise(rng, 0.35, 120, 500) * np.exp(-t / 0.05)
        add(track, 2.2 * (thump + soft) * np.minimum(t / 0.008, 1), length * 0.93)
    return track


def letter() -> np.ndarray:
    """The blip of an old console as it writes: a short, round square wave."""
    t = seconds(0.045)
    wave = sum(np.sin(2 * np.pi * 440 * k * t) / k for k in (1, 3, 5))
    return wave * np.minimum(t / 0.002, 1) * np.exp(-t / 0.016)


# Each effect with the level (dBFS) of its loudest 50 ms: soft, since a card is heard all evening.
EFFECTS = {
    "card": (card, -25),
    "shuffle": (shuffle, -17.5),
    "capture": (capture, -24),
    "sweep": (sweep, -21),
    "cut": (cut, -22),
    "win": (win, -21),
    "lose": (lose, -24),
    "story/rain": (rain, -27),
    "story/letter": (letter, -27),
    "story/curtain-opens": (lambda: curtain(closes=False), -25),
    "story/curtain-closes": (lambda: curtain(closes=True), -25),
}
# Those that go round: nothing fades at their end.
ROUND = {"story/rain"}


def finish(x: np.ndarray, level: float, *, fade: bool = True) -> np.ndarray:
    """No click at the end, at its level, and with its peaks held under -1 dBFS."""
    if fade:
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
        input=finish(make(), level, fade=name not in ROUND).astype("<f4").tobytes(),
        check=True,
    )  # fmt: skip


if __name__ == "__main__":
    for effect in sys.argv[1:] or EFFECTS:
        save(effect)
