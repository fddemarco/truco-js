# /// script
# requires-python = ">=3.12"
# dependencies = ["pillow"]
# ///
"""The gameplay video, `data/marketing/ignitro-video.mp4`, from what `film.mjs` and `backdrops.mjs`
leave, with the app's own music and sounds. It needs ffmpeg.

    uv run tools/marketing/video.py [--sheet]

`--sheet` makes only `work/sheet.jpg`, sixteen moments of it, to look at the cuts.
"""

import json
import subprocess
import sys
from bisect import bisect_left
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import NamedTuple

from PIL import Image, ImageDraw

REPO = Path(__file__).parents[2]
STATIC = REPO / "frontend/static"
OUT = REPO / "data/marketing"
WORK = OUT / "work"
MUSIC = STATIC / "audio/truco/el-ancho-de-espada.ogg"
FPS = 30
WIDTH, HEIGHT = 1080, 1920
# The phone, whose foot is under the edge.
LEFT, TOP, PHONE = 118, 410, 844
INK = (20, 34, 43)


class Take:
    def __init__(self, name: str) -> None:
        self.folder = WORK / "film" / name
        log = json.loads((self.folder / "log.json").read_text())
        self.frames: list[tuple[float, str]] = log["frames"]
        self.times = [t for t, _ in self.frames]
        self.sounds: list[tuple[float, str, float]] = log["sounds"]
        self.marks: dict[str, float] = log["marks"]

    def at(self, t: float) -> Image.Image:
        i = min(len(self.times) - 1, bisect_left(self.times, t))
        return Image.open(self.folder / self.frames[i][1]).convert("RGB")


class Cut(NamedTuple):
    """Part of a take, from one of its seconds to another. With `hold`, that instant for as long."""

    take: str
    caption: str
    start: float
    end: float
    hold: float | None = None

    @property
    def seconds(self) -> float:
        return self.hold or self.end - self.start


def cuts(turns: dict[str, float], win: dict[str, float]) -> list[Cut]:
    """The film's cuts. Those of the last game follow what happened in it."""
    skipped = win["envido"] + 0.1
    return [
        Cut("senas", "senas", 0.45, 1.05),
        Cut("senas", "senas", 1.05, 1.06, hold=1.2),
        Cut("senas", "senas", 1.06, 2.2),
        Cut("round", "round", turns["first"], turns["last"] + 0.15),
        Cut("win", "win", 0.5, skipped),
        # Without the pause after the envido.
        Cut("win", "win", skipped + 1.75, win["retruco"]),
        Cut("win", "retruco", win["retruco"], win["results"] + 2.4),
    ]


OPENING, CLOSING = 1.5, 3.7
# The closing's sentences: the second when each one comes in, and how far down it is.
SENTENCES = [(0.35, 1000), (1.55, 1130)]
type Frame = tuple[str, int] | tuple[Cut, float, int]


def picture(name: str) -> Image.Image:
    return Image.open(WORK / "video" / name).convert("RGB")


def rounded() -> Image.Image:
    """The phone's mask: round above, and cut by the window below."""
    tall = HEIGHT - TOP
    mask = Image.new("L", (PHONE * 2, tall * 2), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, PHONE * 2 - 1, tall * 2 + 200), 56, fill=255)
    return mask.resize((PHONE, tall))


class Film:
    def __init__(self) -> None:
        self.takes = {name: Take(name) for name in ("senas", "round", "win")}
        self.opening = [picture(f"opening-{k:02d}.png") for k in range(16)]
        self.closing = [picture(f"closing-{k}.png") for k in range(4)]
        self.sentences = [
            Image.open(WORK / "video" / f"sentence-{i}.png").convert("RGBA")
            for i in range(len(SENTENCES))
        ]
        captions = ("senas", "round", "win", "retruco")
        self.captions = {name: picture(f"caption-{name}.png") for name in captions}
        self.mask = rounded()
        self.frames: list[Frame] = [("opening", i) for i in range(round(OPENING * FPS))]
        self.sounds: list[tuple[float, str, float]] = []
        caption = None
        for cut in cuts(self.takes["round"].marks, self.takes["win"].marks):
            began = len(self.frames) / FPS
            count = round(cut.seconds * FPS)
            for i in range(count):
                t = cut.start + (cut.end - cut.start) * i / count
                # A new caption's phone comes up in its first frames.
                rise = i if cut.caption != caption and i < 8 else 8
                self.frames.append((cut, t, rise))
            if not cut.hold:
                self.sounds += [
                    (began + t - cut.start, file, volume)
                    for t, file, volume in self.takes[cut.take].sounds
                    if cut.start - 0.1 <= t < cut.end
                ]
            caption = cut.caption
        self.frames += [("closing", i) for i in range(round(CLOSING * FPS))]
        self.seconds = len(self.frames) / FPS

    def draw(self, frame: Frame) -> Image.Image:
        if len(frame) == 2:
            part, i = frame
            if part == "closing":
                return self.close(i)
            lit = i * 11 // FPS
            return self.opening[lit if lit < 12 else 12 + i // 3 % 4]
        cut, t, rise = frame
        screen = self.takes[cut.take].at(t)
        down = round(420 * (1 - rise / 8) ** 3)
        image = self.captions[cut.caption].copy()
        edge = (LEFT - 6, TOP - 6 + down, LEFT + PHONE + 5, HEIGHT + 80)
        ImageDraw.Draw(image).rounded_rectangle(edge, 34, fill=INK)
        size = (PHONE, round(PHONE * screen.height / screen.width))
        screen = screen.resize(size, Image.Resampling.BILINEAR)
        image.paste(screen.crop((0, 0, PHONE, HEIGHT - TOP)), (LEFT, TOP + down), self.mask)
        return image

    def close(self, i: int) -> Image.Image:
        """The closing's frame `i`: each sentence comes up into its place in a third of a second."""
        image = self.closing[i // 3 % 4].copy()
        for (start, top), sentence in zip(SENTENCES, self.sentences, strict=True):
            come = min(1.0, (i / FPS - start) * 3)
            if come > 0:
                alpha = sentence.getchannel("A").point(lambda a, come=come: round(a * come))
                image.paste(sentence, (0, top + round(60 * (1 - come) ** 3)), alpha)
        return image

    def sheet(self) -> None:
        sheet = Image.new("RGB", (8 * 240, 2 * 427))
        for i in range(16):
            frame = self.draw(self.frames[int((i + 0.5) * len(self.frames) / 16)])
            sheet.paste(frame.resize((240, 427)), (i % 8 * 240, i // 8 * 427))
        sheet.save(WORK / "sheet.jpg")

    def sound(self) -> tuple[list[str], str]:
        """ffmpeg's inputs and filter: the music, and each sound of the app when it was played."""
        inputs = ["-stream_loop", "-1", "-i", str(MUSIC)]
        filters = [
            f"[1:a]atrim=0:{self.seconds},asetpts=PTS-STARTPTS,volume=0.9,"
            f"afade=t=out:st={self.seconds - 1.3}:d=1.3[music]"
        ]
        names = "[music]"
        for i, (t, file, loud) in enumerate(self.sounds):
            inputs += ["-i", str(STATIC / file.lstrip("/"))]
            filters.append(
                f"[{i + 2}:a]aresample=48000,volume={loud * 0.9},"
                f"adelay={max(0, round(t * 1000))}:all=1[s{i}]"
            )
            names += f"[s{i}]"
        filters.append(
            f"{names}amix=inputs={len(self.sounds) + 1}:normalize=0:duration=first,volume=1.5,"
            "alimiter=limit=.9:level=0,aresample=48000[sound]"
        )
        return inputs, ";".join(filters)

    def write(self) -> None:
        inputs, filters = self.sound()
        size = ["-s", f"{WIDTH}x{HEIGHT}", "-r", str(FPS)]
        bt709 = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]
        command = [
            *("ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", *size),
            *("-i", "-", *inputs, "-filter_complex", filters, "-map", "0:v", "-map", "[sound]"),
            *("-t", str(self.seconds), "-c:v", "libx264", "-preset", "fast", "-crf", "18"),
            *("-pix_fmt", "yuv420p", "-vf", "scale=out_color_matrix=bt709", *bt709),
            *("-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"),
            str(OUT / "ignitro-video.mp4"),
        ]
        with subprocess.Popen(command, stdin=subprocess.PIPE) as ffmpeg:  # noqa: S603
            assert ffmpeg.stdin
            with ThreadPoolExecutor(4) as pool:
                for i in range(0, len(self.frames), 32):
                    drawn = pool.map(lambda f: self.draw(f).tobytes(), self.frames[i : i + 32])
                    for data in drawn:
                        ffmpeg.stdin.write(data)
            ffmpeg.stdin.close()
        if ffmpeg.returncode:
            sys.exit("ffmpeg failed")
        print(f"ignitro-video.mp4, {self.seconds:.1f} s")


if __name__ == "__main__":
    film = Film()
    film.sheet() if "--sheet" in sys.argv else film.write()
