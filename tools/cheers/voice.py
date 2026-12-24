# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy", "sherpa-onnx<2"]
# ///
"""Record the voice of the words over the table ($lib/cheers): `frontend/static/audio/cheers/`.

    uv run tools/cheers/voice.py <model folder> [--voice am_michael]

Needs ffmpeg, and the voices of Kokoro 82M (English, Apache-2.0) unpacked in a folder:
https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-en-v0_19.tar.bz2

Each word is said by that voice, made deeper and bigger, over a flame that catches: the greater
the word's level, the bigger the fire. Everything but the voice is made here, from noise.
"""

import argparse
import subprocess
from pathlib import Path

import numpy as np
import sherpa_onnx

OUT = Path(__file__).resolve().parents[2] / "frontend" / "static" / "audio" / "cheers"
# The model's voices, in its order.
VOICES = [
    "af",
    "af_bella",
    "af_nicole",
    "af_sarah",
    "af_sky",
    "am_adam",
    "am_michael",
    "bf_emma",
    "bf_isabella",
    "bm_george",
    "bm_lewis",
]
# The words of `WORDS` (frontend/src/lib/cheers/words.ts), with their level.
WORDS = {"Spicy": 1, "Hot": 1, "Fire": 2, "Fireball": 2, "Exhaust": 3, "Inferno": 3}
RATE = 24_000
# How much lower than the voice, as a part of its speed.
DEEP = 0.92
# When the voice starts, in seconds: the flame catches first.
START = 0.24


def seconds(n: float) -> np.ndarray:
    return np.arange(int(n * RATE)) / RATE


def slower(x: np.ndarray, rate: float) -> np.ndarray:
    """Played at another speed: lower and longer."""
    return np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)


def band(x: np.ndarray, low: float, high: float) -> np.ndarray:
    spectrum = np.fft.rfft(x)
    at = np.fft.rfftfreq(len(x), 1 / RATE)
    spectrum *= 1 / (1 + (at / high) ** 4) * (1 - 1 / (1 + (at / low) ** 4))
    return np.fft.irfft(spectrum, len(x))


def add(to: np.ndarray, x: np.ndarray, at: float, gain: float) -> None:
    start = int(at * RATE)
    x = x[: len(to) - start]
    to[start : start + len(x)] += gain * x


def loud(x: np.ndarray) -> np.ndarray:
    return x / max(1e-9, float(np.abs(x).max()))


def flame(level: int, length: float, hiss: bool, rng: np.random.Generator) -> np.ndarray:
    """A match struck, the fire it lights and its crackle; from the second level, a boom."""
    t = seconds(length)
    noise = rng.standard_normal(len(t))
    strike = loud(band(noise, 1800, 6000)) * np.exp(-t / 0.05) * np.minimum(1, t / 0.008)
    rise = np.minimum(1, t / 0.18) ** 2 * np.exp(-np.maximum(0, t - 0.18) / (0.22 + 0.12 * level))
    roar = loud(band(rng.standard_normal(len(t)), 60, 500 + 250 * level)) * rise
    out = 0.35 * strike + (0.45 + 0.15 * level) * roar
    if hiss:  # the nitro
        out += 0.4 * loud(band(rng.standard_normal(len(t)), 2500, 7000)) * rise
    for at in rng.uniform(0.2, length * 0.8, 6 * level):
        pop = rng.standard_normal(200) * np.exp(-np.arange(200) / 25)
        add(out, loud(pop), at, float(rng.uniform(0.05, 0.16)))
    if level > 1:
        fall = 38 + 60 * np.exp(-t / 0.12)
        boom = np.sin(2 * np.pi * np.cumsum(fall) / RATE) * np.exp(-t / (0.14 + 0.08 * level))
        add(out, boom, START * 0.8, 0.35 + 0.1 * level)
    return out


def shout(voice: np.ndarray, length: float, rng: np.random.Generator) -> np.ndarray:
    """The voice, deep and close, in a big room."""
    x = loud(slower(loud(voice), DEEP))
    x = np.tanh(1.5 * x)
    out = np.zeros(int(length * RATE))
    add(out, x, START, 1)
    t = seconds(0.9)
    room = loud(band(rng.standard_normal(len(t)), 250, 3500)) * np.exp(-t / 0.22)
    size = len(out) + len(room)
    wet = loud(np.fft.irfft(np.fft.rfft(out, size) * np.fft.rfft(room, size), size)[: len(out)])
    return loud(out) + 0.22 * wet


def main() -> None:
    parser = argparse.ArgumentParser(description=(__doc__ or "").split("\n")[0])
    parser.add_argument("model", type=Path)
    parser.add_argument("--voice", choices=VOICES, default="am_michael")
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    m = args.model
    tts = sherpa_onnx.OfflineTts(
        sherpa_onnx.OfflineTtsConfig(
            model=sherpa_onnx.OfflineTtsModelConfig(
                kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(
                    model=str(m / "model.onnx"),
                    voices=str(m / "voices.bin"),
                    tokens=str(m / "tokens.txt"),
                    data_dir=str(m / "espeak-ng-data"),
                ),
                num_threads=4,
            )
        )
    )
    args.out.mkdir(parents=True, exist_ok=True)
    for i, (word, level) in enumerate(WORDS.items()):
        rng = np.random.default_rng(i)
        said = tts.generate(f"{word}!", sid=VOICES.index(args.voice), speed=1)
        voice = np.asarray(said.samples)
        heard = np.flatnonzero(np.abs(voice) > 0.02 * np.abs(voice).max())
        voice = voice[heard[0] : heard[-1]]
        length = START + len(voice) / DEEP / RATE + 0.5 + 0.15 * level
        mix = shout(voice, length, rng) + 0.28 * flame(level, length, word == "Exhaust", rng)
        mix = 0.89 * loud(np.tanh(1.1 * mix))
        end = np.minimum(1, (length - seconds(length)) / 0.3)
        out = args.out / f"{word.lower()}.ogg"
        subprocess.run(  # noqa: S603
            ["ffmpeg", "-y",  # noqa: S607
             "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-",
             "-c:a", "libvorbis", "-q:a", "3", str(out)],
            input=(mix * end[: len(mix)]).astype("<f4").tobytes(),
            check=True,
        )  # fmt: skip
        print(f"{out.name}: {length:.2f} s, {out.stat().st_size // 1024} kB")


if __name__ == "__main__":
    main()
