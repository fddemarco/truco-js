"""The instruments and the noises of the victory scenes, made from sums and noise."""

import numpy as np

RATE = 44_100
STEP = 2 ** (1 / 12)


def note(name: str) -> float:
    """The pitch of a note by its name: `A4` is 440 Hz, `Bb3`, `F#2`."""
    half = {"C": -9, "D": -7, "E": -5, "F": -4, "G": -2, "A": 0, "B": 2}[name[0]]
    half += {"#": 1, "b": -1}.get(name[1], 0)
    return 440 * STEP ** (half + 12 * (int(name[-1]) - 4))


def score(names: str) -> list[str]:
    return names.split()


def seconds(n: float) -> np.ndarray:
    return np.arange(int(n * RATE)) / RATE


def loud(x: np.ndarray) -> np.ndarray:
    return x / max(1e-9, float(np.abs(x).max()))


def band(x: np.ndarray, low: float, high: float) -> np.ndarray:
    spectrum = np.fft.rfft(x)
    at = np.fft.rfftfreq(len(x), 1 / RATE)
    spectrum *= 1 / (1 + (at / high) ** 4) * (1 - 1 / (1 + (at / low) ** 4))
    return np.fft.irfft(spectrum, len(x))


class Mix:
    """A stereo track to put sounds on. `side` goes from -1 (left) to 1 (right)."""

    def __init__(self, length: float) -> None:
        self.track = np.zeros((2, int(length * RATE)))

    def add(self, x: np.ndarray, at: float, gain: float, side: float | np.ndarray = 0) -> None:
        start = max(0, int(at * RATE))
        x = x[: max(0, self.track.shape[1] - start)]
        side = side[: len(x)] if isinstance(side, np.ndarray) else side
        turn = (np.asarray(side) + 1) * np.pi / 4
        self.track[0, start : start + len(x)] += gain * x * np.cos(turn) * 1.414
        self.track[1, start : start + len(x)] += gain * x * np.sin(turn) * 1.414


def noise(length: float, low: float, high: float, rng: np.random.Generator) -> np.ndarray:
    return loud(band(rng.standard_normal(int(length * RATE)), low, high))


def pluck(freq: float, length: float, rng: np.random.Generator, dull: float = 0.5) -> np.ndarray:
    """A plucked string (Karplus and Strong's): noise that goes round, ever softer."""
    size = int(RATE / freq)
    ring = np.convolve(rng.uniform(-1, 1, size + 8), np.ones(9) / 9, "valid")
    out = np.empty(int(length * RATE))
    for i in range(0, len(out), size):
        part = ring[: len(out) - i]
        out[i : i + len(part)] = part
        ring = 0.994 * ((1 - dull) * ring + dull * np.roll(ring, 1))
    return loud(out) * np.minimum(1, (length - seconds(length)) / 0.05)[: len(out)]


def upright(freq: float, length: float, rng: np.random.Generator) -> np.ndarray:
    """A double bass, plucked: the string, its body and the finger."""
    t = seconds(length)
    body = np.sin(2 * np.pi * freq * t) + 0.45 * np.sin(4 * np.pi * freq * t) * np.exp(-t / 0.18)
    finger = noise(length, 300, 1400, rng) * np.exp(-t / 0.012)
    env = np.minimum(1, t / 0.006) * np.exp(-t / 0.42) * np.minimum(1, (length - t) / 0.04)
    return loud((0.8 * body + 0.7 * pluck(freq, length, rng)) * env + 0.16 * finger)


def snap(rng: np.random.Generator) -> np.ndarray:
    """Fingers that snap."""
    t = seconds(0.16)
    x = noise(0.16, 1500, 3600, rng) * np.exp(-t / 0.014)
    return loud(x + 0.5 * np.sin(2 * np.pi * 1900 * t) * np.exp(-t / 0.01))


def vibes(freq: float, length: float) -> np.ndarray:
    """A vibraphone's bar."""
    t = seconds(length)
    tremble = 1 + 0.25 * np.sin(2 * np.pi * 5.5 * t)
    x = np.sin(2 * np.pi * freq * t) * np.exp(-t / 0.9)
    x += 0.28 * np.sin(2 * np.pi * freq * 3.98 * t) * np.exp(-t / 0.16)
    return loud(x * tremble * np.minimum(1, t / 0.004) * np.minimum(1, (length - t) / 0.1))


def whoosh(length: float, low: float, high: float, rng: np.random.Generator) -> np.ndarray:
    """Something that goes by: louder and brighter in the middle."""
    t = np.linspace(0, 1, int(length * RATE))
    dark, light = (noise(length, low, high * 0.4, rng), noise(length, high * 0.4, high, rng))
    shape = np.sin(np.pi * t) ** 2
    return loud(dark * shape + 0.8 * light * shape**3)


def bell(length: float) -> np.ndarray:
    t = seconds(length)
    partials = ((2349, 1, 0.5), (3520, 0.6, 0.35), (5274, 0.45, 0.22), (7040, 0.25, 0.12))
    x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, a, d in partials)
    return loud(np.asarray(x) * np.minimum(1, t / 0.002))


def room(x: np.ndarray, length: float, rng: np.random.Generator) -> np.ndarray:
    """The echo of a room as long as it says."""
    t = seconds(length)
    echo = loud(band(rng.standard_normal(len(t)), 200, 5000)) * np.exp(-t / (length / 4))
    size = len(x) + len(echo)
    return loud(np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(echo, size), size))


def ends(length: float, up: float = 0.004, down: float = 0.03) -> np.ndarray:
    """Up from nothing and down to it, so nothing clicks."""
    t = seconds(length)
    return np.minimum(1, t / up) * np.minimum(1, (length - t) / down)


def sweep(length: float, *freqs: float) -> np.ndarray:
    """The turns, in radians, of a pitch that goes evenly over these."""
    t = np.linspace(0, len(freqs) - 1, int(length * RATE))
    return 2 * np.pi * np.cumsum(np.interp(t, np.arange(len(freqs)), freqs)) / RATE


def kick(length: float = 0.3) -> np.ndarray:
    t = seconds(length)
    turns = 2 * np.pi * np.cumsum(46 + 130 * np.exp(-t / 0.025)) / RATE
    return loud(np.sin(turns) * np.exp(-t / 0.09) * ends(length, 0.001))


def snare(rng: np.random.Generator, length: float = 0.2) -> np.ndarray:
    t = seconds(length)
    rattle = noise(length, 900, 9000, rng) * np.exp(-t / 0.045)
    return loud(rattle + 0.6 * np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.04))


def hat(rng: np.random.Generator, long: float = 0.02) -> np.ndarray:
    length = long * 6
    return noise(length, 6500, 15000, rng) * np.exp(-seconds(length) / long)


def cymbal(rng: np.random.Generator, length: float = 1.4) -> np.ndarray:
    t = seconds(length)
    return loud(noise(length, 3500, 14000, rng) * np.exp(-t / (length / 4)) * ends(length))


def tom(freq: float, length: float = 0.4) -> np.ndarray:
    t = seconds(length)
    turns = 2 * np.pi * np.cumsum(freq * (1 + 0.6 * np.exp(-t / 0.03))) / RATE
    return loud(np.sin(turns) * np.exp(-t / 0.11) * ends(length, 0.001))


def brass(freq: float, length: float, shake: float = 5.5) -> np.ndarray:
    """A trumpet, or a trombone when low: it gets brighter as it is blown."""
    t = seconds(length)
    vibrato = 1 + 0.006 * np.sin(2 * np.pi * shake * t) * np.minimum(1, t / 0.3)
    turns = 2 * np.pi * np.cumsum(freq * vibrato * (1 - 0.03 * np.exp(-t / 0.02))) / RATE
    bright = 0.25 + 0.75 * np.minimum(1, t / 0.07) * (0.8 + 0.2 * np.exp(-t / 0.2))
    x = np.zeros(len(t))
    for k in range(1, 16):
        if freq * k < 9000:
            x += np.sin(k * turns) / k**0.7 * bright ** (k * 0.55)
    return loud(x * ends(length, 0.02, 0.06))


def marimba(freq: float, length: float = 0.5) -> np.ndarray:
    t = seconds(length)
    x = np.sin(2 * np.pi * freq * t) * np.exp(-t / 0.13)
    x += 0.3 * np.sin(2 * np.pi * freq * 3.93 * t) * np.exp(-t / 0.03)
    return loud(x * ends(length, 0.002))


def musicbox(freq: float, length: float = 1.2) -> np.ndarray:
    t = seconds(length)
    parts = ((1, 1, 0.42), (2.76, 0.35, 0.16), (5.4, 0.18, 0.07))
    x = sum(a * np.sin(2 * np.pi * freq * k * t) * np.exp(-t / d) for k, a, d in parts)
    return loud(np.asarray(x) * ends(length, 0.0015, 0.1))


def twang(freq: float, length: float, rng: np.random.Generator, drive: float = 2.5) -> np.ndarray:
    """An electric guitar with its spring echo and its tremolo."""
    t = seconds(length)
    x = np.tanh(drive * pluck(freq, length, rng, 0.35)) * (1 + 0.22 * np.sin(2 * np.pi * 7 * t))
    x[int(0.09 * RATE) :] += 0.28 * x[: -int(0.09 * RATE)]
    return loud(band(x, 90, 4200) * ends(length, 0.002, 0.05))


def pulse(length: float, *freqs: float, width: float = 0.5) -> np.ndarray:
    """An old console's square wave; more than one pitch are a glide."""
    turns = sweep(length, *(freqs if len(freqs) > 1 else freqs * 2)) / (2 * np.pi)
    x = np.where(turns % 1 < width, 1.0, -1.0)
    return loud(band(x - x.mean(), 60, 9000) * ends(length, 0.002, 0.01))


def crunch(length: float, rate: float, rng: np.random.Generator) -> np.ndarray:
    """An old console's noise: a new number `rate` times a second."""
    held = np.repeat(rng.uniform(-1, 1, int(length * rate) + 2), int(RATE / rate) + 1)
    return held[: int(length * RATE)] * ends(length, 0.001, 0.02)


def blast(length: float, rng: np.random.Generator) -> np.ndarray:
    """An explosion: the blow, its roar and what falls after."""
    t = seconds(length)
    deep = np.sin(2 * np.pi * np.cumsum(28 + 95 * np.exp(-t / 0.07)) / RATE)
    x = 1.1 * deep * np.exp(-t / (length * 0.22))
    x += 0.9 * noise(length, 60, 900, rng) * np.exp(-t / (length * 0.2))
    x += 0.5 * noise(length, 900, 7000, rng) * np.exp(-t / (length * 0.07))
    return loud(np.tanh(2 * x) * ends(length, 0.001, 0.1))


def laser(length: float, high: float = 3200, low: float = 260) -> np.ndarray:
    t = seconds(length)
    turns = 2 * np.pi * np.cumsum(low + (high - low) * np.exp(-t / (length / 5))) / RATE
    x = np.sin(turns + 1.8 * np.sin(turns * 1.5))
    return loud(x * np.exp(-t / (length / 2.4)) * ends(length, 0.001))


def whistle(length: float, *freqs: float) -> np.ndarray:
    """A slide whistle, over these pitches."""
    t = seconds(length)
    return np.sin(sweep(length, *freqs) + 0.35 * np.sin(2 * np.pi * 7 * t)) * ends(length, 0.02)


def claps(length: float, rng: np.random.Generator, hands: int) -> np.ndarray:
    """A room that claps, each pair of hands at its own pace."""
    out = np.zeros(int((length + 0.1) * RATE))
    for _ in range(hands):
        at, pace = rng.uniform(0, 0.3), rng.uniform(0.17, 0.27)
        one = seconds(0.05)
        tone = rng.uniform(900, 2100)
        clap = noise(0.05, tone * 0.7, tone * 1.8, rng) * np.exp(-one / 0.008)
        gain = rng.uniform(0.3, 1)
        while at < length:
            start = int(at * RATE)
            out[start : start + len(clap)] += gain * clap[: len(out) - start]
            at += pace * rng.uniform(0.9, 1.1)
    return loud(out[: int(length * RATE)])


def voiced(length: float, pitches: tuple, formants: list[tuple[tuple, float]]) -> np.ndarray:
    """A throat: a buzz at these pitches through formants (their path and how loud) that move."""
    buzz = np.zeros(int(length * RATE))
    turns = sweep(length, *pitches)
    freq = np.gradient(turns) * RATE / (2 * np.pi)
    t = np.linspace(0, 1, len(buzz))
    for k in range(1, 40):
        level = np.zeros(len(buzz))
        for path, gain in formants:
            middle = np.interp(t, np.linspace(0, 1, len(path)), path)
            level += gain / (1 + ((k * freq - middle) / (0.11 * middle + 40)) ** 2)
        buzz += np.sin(k * turns) * level * (k * freq < 9000)
    return loud(buzz)
