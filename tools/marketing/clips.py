# /// script
# requires-python = ">=3.12"
# ///
"""The clips of the avatars' cards and of the two pupils, from the frames that `cards.mjs` leaves,
with the app's own music and voices, all as loud as each other. It needs ffmpeg.

    uv run tools/marketing/clips.py [name...]
"""

import json
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import NamedTuple

REPO = Path(__file__).parents[2]
LIB = REPO / "frontend/src/lib"
AUDIO = REPO / "frontend/static/audio"
OUT = REPO / "data/marketing"
FPS = 30
LOUDNESS = -15.0  # LUFS


class Sound(NamedTuple):
    file: Path
    at: float
    volume: float


def sounds_of(name: str) -> tuple[str, list[Sound]]:
    """The clip's folder and what is heard in it."""
    if name.startswith("de-"):
        tune = AUDIO / "victory/novato.ogg"
        return "story-mode", [Sound(AUDIO / "card.ogg", 0.95, 1), Sound(tune, 1, 0.8)]
    word = json.loads((LIB / "published.json").read_text())["voices"][name][0]
    line = json.loads((LIB / "victory/beat.json").read_text())["line"]
    tune = Sound(AUDIO / f"victory/{name}.ogg", 0, 0.8)
    return "social/avatars", [tune, Sound(AUDIO / f"victory/{name}-{word}.ogg", line, 1.15)]


def loudness(arguments: list[str]) -> float:
    command = ["ffmpeg", "-hide_banner", *arguments, "-f", "null", "-"]
    said = subprocess.run(command, capture_output=True, text=True, check=True).stderr  # noqa: S603
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", said)[-1])


def make(frames: Path) -> None:
    name = frames.name
    folder, sounds = sounds_of(name)
    seconds = len(list(frames.glob("*.jpg"))) / FPS
    inputs = [part for sound in sounds for part in ("-i", str(sound.file))]
    each = [
        f"[{i}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={sound.volume},"
        f"adelay={round(sound.at * 1000)}:all=1[s{i}]"
        for i, sound in enumerate(sounds)
    ]
    names = "".join(f"[s{i}]" for i in range(len(sounds)))
    mix = (
        ";".join(each) + f";{names}amix=inputs={len(sounds)}:normalize=0,apad,atrim=0:{seconds},"
        f"afade=t=out:st={seconds - 0.5}:d=0.5"
    )
    gain = LOUDNESS - loudness([*inputs, "-filter_complex", f"{mix},ebur128"])
    louder = f"{mix},volume={gain}dB,alimiter=limit=.85:level=0,aresample=48000[sound]"
    bt709 = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]
    file = OUT / folder / f"{name}.mp4"
    file.parent.mkdir(parents=True, exist_ok=True)
    command = [
        *("ffmpeg", "-y", "-v", "error", *inputs, "-framerate", str(FPS)),
        *("-i", str(frames / "%04d.jpg"), "-filter_complex", louder),
        *("-map", f"{len(sounds)}:v", "-map", "[sound]", "-t", str(seconds)),
        *("-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p"),
        *("-vf", "scale=out_color_matrix=bt709:out_range=tv", *bt709),
        *("-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(file)),
    ]
    subprocess.run(command, check=True)  # noqa: S603
    print(f"{folder}/{name}.mp4")


if __name__ == "__main__":
    only = sys.argv[1:]
    found = sorted((OUT / "work/clips").iterdir())
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(make, [f for f in found if not only or f.name in only]))
