# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy", "sherpa-onnx<2"]
# ///
"""Record the MVP's victory scenes ($lib/victory): `frontend/static/audio/victory/`.

    uv run tools/victory/sounds.py <model folder> [character...] [--only tune|voice]

Needs ffmpeg, and the voices of Supertonic 3 (OpenRAIL-M) unpacked in a folder:
https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2

Each avatar has `<character>.ogg`, a couple of seconds of its own music and noise (`tunes.py`), and
one `<character>-<word>.ogg` for each of its words (frontend/src/lib/victory/scenes/<character>.json
and `voices.py`), which the scene plays at its `line` (beat.json, for all of them).
Everything but the voices is made here, from sums and noise (`instruments.py`).
"""

import argparse
import json
import subprocess
from pathlib import Path

import numpy as np
from instruments import RATE, Mix
from tunes import RECORDERS
from voices import say, talker

ROOT = Path(__file__).resolve().parents[2] / "frontend"
VICTORY = ROOT / "src" / "lib" / "victory"
OUT = ROOT / "static" / "audio" / "victory"


def save(track: np.ndarray, out: Path, quality: int) -> None:
    channels = 1 if track.ndim == 1 else 2
    subprocess.run(  # noqa: S603
        ["ffmpeg", "-y",  # noqa: S607
         "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", str(channels), "-i", "-",
         "-map_metadata", "-1", "-c:a", "libvorbis", "-q:a", str(quality), str(out)],
        input=track.T.astype("<f4").tobytes(),
        check=True,
    )  # fmt: skip


def record(character: str, beat: dict) -> np.ndarray:
    length, line = beat["ms"] / 1000, beat["line"]
    mix = Mix(length)
    RECORDERS[character](mix, np.random.default_rng(7))
    # It hits, steps back for the word, and goes with the picture.
    t = np.arange(mix.track.shape[1]) / RATE
    track = 0.62 * mix.track / np.abs(mix.track).max()
    return track * np.interp(t, [line - 0.06, line + 0.04, length - 0.3, length], [1, 0.3, 0.3, 0])


def main() -> None:
    parser = argparse.ArgumentParser(description=(__doc__ or "").split("\n")[0])
    parser.add_argument("model", type=Path)
    parser.add_argument("characters", nargs="*", default=list(RECORDERS))
    parser.add_argument("--only", choices=("tune", "voice"))
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    tts = None if args.only == "tune" else talker(args.model)
    beat = json.loads((VICTORY / "beat.json").read_text())
    for character in args.characters:
        if args.only != "voice":
            save(record(character, beat), args.out / f"{character}.ogg", 4)
        if tts is None:
            continue
        for word in json.loads((VICTORY / "scenes" / f"{character}.json").read_text())["words"]:
            save(say(tts, character, word), args.out / f"{character}-{word['id']}.ogg", 5)
        print(
            character, sum(f.stat().st_size for f in args.out.glob(f"{character}*")) // 1024, "kB"
        )


if __name__ == "__main__":
    main()
