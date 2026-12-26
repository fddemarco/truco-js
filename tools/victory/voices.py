"""The avatars' voices, for the words of their victory scenes: always in English."""

from pathlib import Path
from typing import NamedTuple

import numpy as np
import sherpa_onnx
from instruments import RATE, band, loud, noise, seconds


class Speaker(NamedTuple):
    """One of the model's voices (its number), its speed, and how it is played back: under 1 is
    lower and slower, over 1 higher and faster."""

    sid: int
    speed: float
    pitch: float


SPEAKERS = {
    "tiburon": Speaker(17, 0.95, 0.94),  # am_onyx
    "maniaca": Speaker(7, 0.85, 1.12),  # af_nova
    "roca": Speaker(24, 0.95, 0.84),  # bm_daniel
    "novato": Speaker(18, 0.8, 1.18),  # am_puck
    "calculadora": Speaker(21, 0.95, 1.0),  # bf_emma
    "fanfarron": Speaker(14, 0.92, 1.0),  # am_fenrir
    "cabulera": Speaker(3, 0.95, 1.07),  # af_heart
    "sombra": Speaker(27, 0.9, 0.86),  # bm_lewis
    "cazadora": Speaker(9, 0.95, 0.93),  # af_sarah
    "voltio": Speaker(15, 1.0, 1.05),  # am_liam
}
# What the model is given where it wouldn't read the word as it is said.
SPOKEN = {
    "gg": "G G!",
    "ez": "Easy!",
    "wabam": "Wah-BAM!!",
    "hm": "Hmm.",
    "cough": "Kuhh, kuh-hum!",
}


def talker(model: Path) -> sherpa_onnx.OfflineTts:
    kokoro = sherpa_onnx.OfflineTtsKokoroModelConfig(
        model=str(model / "model.onnx"),
        voices=str(model / "voices.bin"),
        tokens=str(model / "tokens.txt"),
        data_dir=str(model / "espeak-ng-data"),
        lexicon=f"{model / 'lexicon-us-en.txt'},{model / 'lexicon-zh.txt'}",
        lang="en-us",
    )
    config = sherpa_onnx.OfflineTtsModelConfig(kokoro=kokoro, num_threads=4)
    return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=config))


def whispered(x: np.ndarray, air: float, rng: np.random.Generator) -> np.ndarray:
    """The same mouth with more air than voice: in each bit of `x`, noise through its shape."""
    y = np.pad(band(x, 60, 10_000)[::2], (0, 1024))
    out, window = np.zeros(len(y)), np.hanning(1024)
    for at in range(0, len(y) - 1024, 256):
        bit = y[at : at + 1024] * window
        level = np.sqrt((bit**2).mean())
        if level < 1e-5:
            continue
        # the shape of the mouth, as a filter of 26 poles
        same = np.correlate(bit, bit, "full")[1023 : 1024 + 26]
        same[0] = same[0] * 1.0005 + 1e-9
        lags = np.abs(np.subtract.outer(np.arange(26), np.arange(26)))
        poles = np.fft.rfft(np.concatenate([[1], -np.linalg.solve(same[lags], same[1:])]), 2048)
        breath = np.fft.rfft(rng.standard_normal(1024) * window, 2048)
        said = np.fft.irfft(breath / poles)[:1024]
        out[at : at + 1024] += said / np.sqrt((said**2).mean()) * level * window
    breathed = np.interp(np.arange(len(x)), np.arange(len(out)) * 2, out)
    return loud(air * loud(breathed) + (1 - air) * loud(x))


def shush() -> np.ndarray:
    rng = np.random.default_rng(5)
    t = seconds(0.85)
    shape = np.interp(t, [0, 0.09, 0.5, 0.85], [0, 1, 0.75, 0])
    hiss = noise(0.85, 1900, 4200, rng) + 0.45 * noise(0.85, 4200, 8500, rng)
    return loud(hiss * shape)


def say(tts: sherpa_onnx.OfflineTts, character: str, word: dict) -> np.ndarray:
    if word["id"] == "shh":  # no text says it well
        return shush()
    speaker = SPEAKERS[character]
    text = SPOKEN.get(word["id"], word["says"])
    said = tts.generate(
        text, sid=speaker.sid, speed=1.15 if word["id"] == "cough" else speaker.speed
    )
    x = np.asarray(said.samples)
    heard = np.flatnonzero(np.abs(x) > 0.02 * np.abs(x).max())
    x = x[max(0, heard[0] - 200) : heard[-1] + 1200]
    places = np.arange(0, len(x) - 1, said.sample_rate * speaker.pitch / RATE)
    x = np.interp(places, np.arange(len(x)), x)
    if word["id"] == "cough":
        x = whispered(x, 0.85, np.random.default_rng(1))
    fade = np.minimum(1, (len(x) - np.arange(len(x))) / (0.04 * RATE))
    return loud(band(x, 70, 11000) * fade)
