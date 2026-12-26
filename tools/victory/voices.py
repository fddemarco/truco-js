"""The avatars' voices, for the words of their victory scenes: always in English."""

from pathlib import Path

import numpy as np
import sherpa_onnx
from instruments import RATE, band, room

# Which of the model's ten voices is whose: the first five are women's, the rest are men's.
SPEAKERS = {
    "calculadora": 0,
    "cabulera": 1,
    "cazadora": 2,
    "maniaca": 3,
    "novato": 4,
    "voltio": 5,
    "tiburon": 6,
    "fanfarron": 7,
    "sombra": 8,
    "roca": 9,
}
# What the model is given where it wouldn't read the word as it is said.
SPOKEN = {"gg": "GG!", "ez": "Easy!", "wabam": "Wah bam!", "hm": "Hmm."}


def talker(model: Path) -> sherpa_onnx.OfflineTts:
    supertonic = sherpa_onnx.OfflineTtsSupertonicModelConfig(
        duration_predictor=str(model / "duration_predictor.int8.onnx"),
        text_encoder=str(model / "text_encoder.int8.onnx"),
        vector_estimator=str(model / "vector_estimator.int8.onnx"),
        vocoder=str(model / "vocoder.int8.onnx"),
        tts_json=str(model / "tts.json"),
        unicode_indexer=str(model / "unicode_indexer.bin"),
        voice_style=str(model / "voice.bin"),
    )
    config = sherpa_onnx.OfflineTtsModelConfig(supertonic=supertonic, num_threads=4)
    tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=config))
    assert tts.sample_rate == RATE  # so nothing has to be stretched
    return tts


def say(tts: sherpa_onnx.OfflineTts, character: str, word: dict) -> np.ndarray:
    """The voice as the model says it: only its silences are cut, and it gets a little room. Never
    a shifted pitch, a stretch or a limiter, which is what makes a voice sound broken."""
    config = sherpa_onnx.GenerationConfig()
    config.sid = SPEAKERS[character]
    config.speed = 0.95
    config.num_steps = 12
    config.extra = {"lang": "en"}
    x = np.asarray(tts.generate(SPOKEN.get(word["id"], word["says"]), config).samples, float)
    heard = np.flatnonzero(np.abs(x) > 0.02 * np.abs(x).max())
    x = x[max(0, heard[0] - 400) : heard[-1] + 2600]
    x *= np.minimum(1, (len(x) - np.arange(len(x))) / 2200)
    x = band(np.concatenate([x, np.zeros(int(0.3 * RATE))]), 60, 20_000)
    x += 0.05 * np.abs(x).max() * room(x, 0.35, np.random.default_rng(7))[: len(x)]
    # As loud as the others, if its peaks have the room for it.
    return x * min(0.17 / np.sqrt((x[: len(x) // 2] ** 2).mean()), 0.92 / np.abs(x).max())
