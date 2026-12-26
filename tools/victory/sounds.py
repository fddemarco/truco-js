# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy", "sherpa-onnx<2"]
# ///
"""Record the MVP's victory scenes ($lib/victory): `frontend/static/audio/victory/`.

    uv run tools/victory/sounds.py <model folder> [character...] [--only tune|voice]

Needs ffmpeg, and the voices of Kokoro 82M (v1.0, many languages, Apache-2.0) unpacked in a folder:
https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_0.tar.bz2

Each avatar has `<character>.ogg`, its own short tune and the noises of what is seen (`tunes.py`),
at the times of its scene's `cues` (frontend/src/lib/victory/scenes/<character>.json), and one
`<character>-<word>.ogg` for each of its words (`voices.py`), which the scene plays at `line`.
Everything but the voices is made here, from sums and noise (`instruments.py`).
"""

import argparse
import json
import subprocess
from pathlib import Path

import numpy as np
from instruments import RATE, Mix, loud, room
from tunes import RECORDERS
from voices import say, talker

ROOT = Path(__file__).resolve().parents[2] / "frontend"
SCENES = ROOT / "src" / "lib" / "victory" / "scenes"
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


def record(character: str, about: dict) -> np.ndarray:
    length = about["ms"] / 1000
    tune, foley = Mix(length), Mix(length)
    RECORDERS[character](tune, foley, about["cues"], np.random.default_rng(7))
    # The tune steps back for the word, and doesn't quite come back.
    line = about["cues"]["line"]
    t = np.arange(tune.track.shape[1]) / RATE
    aside = np.interp(t, [line - 0.12, line, line + 1.0, line + 1.3], [1, 0.42, 0.42, 0.8])
    track = np.tanh(1.1 * (tune.track * aside + foley.track))
    track *= np.minimum(1, (track.shape[1] - np.arange(track.shape[1])) / (0.12 * RATE))
    return track * 0.72 / max(0.72, float(np.abs(track).max()))


def main() -> None:
    parser = argparse.ArgumentParser(description=(__doc__ or "").split("\n")[0])
    parser.add_argument("model", type=Path)
    parser.add_argument("characters", nargs="*", default=list(RECORDERS))
    parser.add_argument("--only", choices=("tune", "voice"))
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    tts = None if args.only == "tune" else talker(args.model)
    for character in args.characters:
        about = json.loads((SCENES / f"{character}.json").read_text())
        if args.only != "voice":
            save(record(character, about), args.out / f"{character}.ogg", 3)
        if tts is None:
            continue
        for word in about["words"]:
            voice = say(tts, character, word)
            # All as loud as each other, whatever the model made of them.
            voice = np.tanh(voice * 0.32 / np.sqrt((voice**2).mean()))
            voice = np.concatenate([voice, np.zeros(int(0.35 * RATE))])
            echo = room(voice, 0.45, np.random.default_rng(7))[: len(voice)]
            size = len(voice)
            fade = np.minimum(1, (size - np.arange(size)) / (0.1 * RATE))
            save(0.95 * loud(voice + 0.12 * echo) * fade,
                 args.out / f"{character}-{word['id']}.ogg", 3)  # fmt: skip
        print(
            character, sum(f.stat().st_size for f in args.out.glob(f"{character}*")) // 1024, "kB"
        )


if __name__ == "__main__":
    main()
