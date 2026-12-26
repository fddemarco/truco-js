# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy", "sherpa-onnx<2"]
# ///
"""Record the MVP's victory scenes ($lib/victory): `frontend/static/audio/victory/`.

    uv run tools/victory/sounds.py <model folder> [scene...] [--voice em_alex]

Needs ffmpeg, and the voices of Kokoro 82M (v1.0, many languages, Apache-2.0) unpacked in a folder:
https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_0.tar.bz2

One file a scene: what the avatar says, its own short tune and the noises of what is seen, all at
the times of the scene's `cues` (frontend/src/lib/victory/scenes/<scene>.json). Everything but the
voice is made here, from sums and noise. It also writes `<scene>.speech.json`: the avatar's mouth.
"""

import argparse
import json
import re
import subprocess
from pathlib import Path

import numpy as np
import sherpa_onnx

ROOT = Path(__file__).resolve().parents[2] / "frontend"
SCENES = ROOT / "src" / "lib" / "victory" / "scenes"
OUT = ROOT / "static" / "audio" / "victory"
RATE = 44_100
# Some of the model's voices, by their number.
VOICES = {
    "ef_dora": 28,
    "em_alex": 29,
    "em_santa": 30,
    "if_sara": 35,
    "im_nicola": 36,
    "am_onyx": 17,
}
# Who speaks for each avatar: the voice, its speed, and how it is played back (lower and slower).
SPEAKERS = {"tiburon": ("em_alex", 1.03, 0.86)}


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
    dark, light = noise(length, low, high * 0.4, rng), noise(length, high * 0.4, high, rng)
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


# --- The voice --------------------------------------------------------------------------------


def talker(model: Path) -> sherpa_onnx.OfflineTts:
    kokoro = sherpa_onnx.OfflineTtsKokoroModelConfig(
        model=str(model / "model.onnx"),
        voices=str(model / "voices.bin"),
        tokens=str(model / "tokens.txt"),
        data_dir=str(model / "espeak-ng-data"),
        lexicon=f"{model / 'lexicon-us-en.txt'},{model / 'lexicon-zh.txt'}",
        lang="es",
    )
    config = sherpa_onnx.OfflineTtsModelConfig(kokoro=kokoro, num_threads=4)
    return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=config))


def say(
    tts: sherpa_onnx.OfflineTts, text: str, voice: str, speed: float, deep: float
) -> np.ndarray:
    said = tts.generate(text, sid=VOICES[voice], speed=speed)
    x = np.asarray(said.samples)
    heard = np.flatnonzero(np.abs(x) > 0.02 * np.abs(x).max())
    x = x[heard[0] : heard[-1]]
    return loud(
        np.interp(np.arange(0, len(x) - 1, said.sample_rate * deep / RATE), np.arange(len(x)), x)
    )


VOWELS = {"a": "a", "e": "e", "i": "e", "o": "o", "u": "o"}


def mouths(voice: np.ndarray, text: str, at: float) -> list[tuple[float, str]]:
    """The mouth's shapes: a syllable after another over the time that the voice sounds."""
    plain = text.lower().translate(str.maketrans("áéíóú", "aeiou"))
    vowels = [VOWELS[v] for v in re.findall("[aeiou]", plain)]
    frame = RATE // 50
    size = len(voice) // frame
    power = np.array(
        [np.sqrt((voice[i * frame : (i + 1) * frame] ** 2).mean()) for i in range(size)]
    )
    sounding = np.flatnonzero(power > 0.12 * power.max())
    out: list[tuple[float, str]] = []
    for i in range(size):
        if i in sounding:
            place = np.searchsorted(sounding, i) / len(sounding) * len(vowels)
            mouth = "rest" if place % 1 < 0.28 else vowels[int(place)]
        else:
            mouth = "rest"
        if not out or out[-1][1] != mouth:
            out.append((round(at + i * frame / RATE, 2), mouth))
    return [*out, (round(at + len(voice) / RATE, 2), "rest")]


# --- The scenes -------------------------------------------------------------------------------

D2 = 73.42
STEP = 2 ** (1 / 12)


def tiburon_fauces(mix: Mix, voice: np.ndarray, cues: dict, rng: np.random.Generator) -> None:
    """The sea, a double bass that walks with snapping fingers, and a bite on its last beat."""
    # the sea comes up and goes down
    t = seconds(1.25)
    swell = np.interp(t, [0, 0.3, 0.42, 1.25], [0, 1, 0.9, 0]) ** 1.5
    mix.add(noise(1.25, 90, 1600, rng) * swell, cues["rise"], 0.5)
    mix.add(noise(1.25, 2500, 9000, rng) * swell**2, cues["rise"], 0.16)
    t = seconds(0.8)
    burst = np.minimum(1, t / 0.01) * np.exp(-t / 0.13)
    mix.add(noise(0.8, 500, 7000, rng) * burst, cues["surface"] + 0.1, 0.42)
    for _ in range(14):  # drops that fall back
        d = seconds(0.07)
        f = rng.uniform(700, 1900)
        drop = np.sin(2 * np.pi * (f * d + 3 * f * d**2)) * np.exp(-d / 0.018)
        mix.add(
            drop,
            cues["surface"] + rng.uniform(0.35, 1.0),
            rng.uniform(0.03, 0.09),
            rng.uniform(-0.8, 0.8),
        )
    length = mix.track.shape[1] / RATE
    calm = seconds(length)
    mix.add(noise(length, 80, 700, rng) * (0.6 + 0.4 * np.sin(2 * np.pi * calm / 2.9)), 0, 0.035)

    # his tune: ten beats, from his name to the bite
    start = cues["title"]
    beat = (cues["bite"] - start) / 10
    quiet = [k * beat + start > cues["line"] - 0.05 for k in range(10)]
    for k, note in enumerate([0, 7, 3, 5, 6, 7, 10, 7, 5, 1]):
        mix.add(
            upright(D2 * STEP**note, beat * 1.15, rng), start + k * beat, 0.27 if quiet[k] else 0.5
        )
        if k % 2:
            mix.add(snap(rng), start + k * beat, 0.16 if quiet[k] else 0.3, 0.35)
        brush_t = seconds(0.09)
        for late, gain in ((0, 0.05), (beat * 0.66, 0.035)):
            tick = noise(0.09, 5000, 12000, rng) * np.exp(-brush_t / 0.02)
            mix.add(tick, start + k * beat + late, gain, -0.35)
    for i, note in enumerate((24, 27, 33, 38)):  # D, F, B and E: calm, and not quite to be trusted
        mix.add(vibes(D2 * STEP**note, 1.7), start + i * 0.018, 0.1, -0.3 + 0.2 * i)

    # three cards, each to its side and a little higher than the last
    for i, (at, side) in enumerate(zip(cues["flicks"], (-0.8, 0.8, 0), strict=True)):
        size = seconds(0.03)
        mix.add(noise(0.03, 1800, 8000, rng) * np.exp(-size / 0.006), at + 0.09, 0.4, side * 0.3)
        fly = whoosh(0.4, 500 + 150 * i, 6000 + 900 * i, rng)
        mix.add(fly, at + 0.12, 0.34, np.linspace(0, side, len(fly)))
    # the knot of his tie
    for at in (0.06, 0.24):
        mix.add(whoosh(0.15, 900, 5200, rng), cues["tie"] + at, 0.15, -0.1)

    mix.add(voice, cues["line"], 1.05)
    mix.add(room(voice, 0.5, rng), cues["line"], 0.1)
    mix.add(bell(0.9), cues["ting"], 0.2, 0.15)

    # the jaws
    bite = cues["bite"]
    t = np.linspace(0, 1, int(0.34 * RATE))
    mix.add(noise(0.34, 150, 2600, rng) * t**3, bite - 0.34, 0.6)
    t = seconds(0.7)
    fall = 34 + 90 * np.exp(-t / 0.05)
    boom = np.sin(2 * np.pi * np.cumsum(fall) / RATE) * np.exp(-t / 0.19)
    mix.add(boom, bite, 0.95)
    for late in (0, 0.012, 0.027):  # teeth against teeth
        clack = noise(0.7, 700, 5200, rng) * np.exp(-t / 0.018)
        mix.add(clack, bite + late, 0.5, rng.uniform(-0.5, 0.5))
    mix.add(whoosh(0.5, 200, 2600, rng), cues["open"], 0.22)


RECORDERS = {"tiburon-fauces": tiburon_fauces}


def main() -> None:
    parser = argparse.ArgumentParser(description=(__doc__ or "").split("\n")[0])
    parser.add_argument("model", type=Path)
    parser.add_argument("scenes", nargs="*", default=list(RECORDERS))
    parser.add_argument("--voice", choices=VOICES)
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    tts = talker(args.model)
    for scene in args.scenes:
        about = json.loads((SCENES / f"{scene}.json").read_text())
        voice_name, speed, deep = SPEAKERS[scene.split("-")[0]]
        voice = say(tts, about["says"], args.voice or voice_name, speed, deep)
        mix = Mix(about["ms"] / 1000)
        rng = np.random.default_rng(7)
        RECORDERS[scene](mix, np.tanh(1.3 * voice), about["cues"], rng)
        track = 0.89 * loud(np.tanh(1.15 * mix.track))
        track *= np.minimum(1, (track.shape[1] - np.arange(track.shape[1])) / (0.12 * RATE))
        out = args.out / f"{scene}.ogg"
        subprocess.run(  # noqa: S603
            ["ffmpeg", "-y",  # noqa: S607
             "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-",
             "-c:a", "libvorbis", "-q:a", "4", str(out)],
            input=track.T.astype("<f4").tobytes(),
            check=True,
        )  # fmt: skip
        if args.out == OUT:
            speech = mouths(voice, about["says"], about["cues"]["line"])
            lines = ",\n".join(f"  {json.dumps(m)}" for m in speech)
            (SCENES / f"{scene}.speech.json").write_text(f"[\n{lines}\n]\n")
        print(f"{out.name}: the voice {len(voice) / RATE:.2f} s, {out.stat().st_size // 1024} kB")


if __name__ == "__main__":
    main()
