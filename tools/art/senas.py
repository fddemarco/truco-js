# /// script
# requires-python = ">=3.12"
# dependencies = ["pillow>=11", "numpy>=2"]
# ///
"""Draw the eight señas over any avatar's painted base, as SVG layers.

The image model paints only the neutral base. Each seña then covers the one feature it moves
(brows, eyes or mouth) with the face's skin colour and draws the new feature on top, so the rest
of the face stays pixel for pixel the painted one and the head never moves between señas. The
features are drawn in the simple style the cast shares: dot eyes with lashes, thin brows, a
line mouth. Where they go comes from a face file, `tools/art/faces/<character>.json`:

    {
      "base": "assets/bases/cabulera.png",   # the painted base, on a white background
      "frame": [172, 95, 852, 775],           # the head frame: a square box of the base
      "eyes": [[415, 459], [607, 459]],       # eye centres, the image's left one first
      "brows": [[[375, 399], [408, 379], [443, 386]], [[581, 386], [616, 379], [649, 399]]],
      "mouth": [512, 560],                    # the mouth's centre
      "skin": "#feecde",                      # the skin around the features
      "seeds": [[330, 930], [690, 930]]       # optional: white gaps enclosed by the drawing
    }

All positions are pixels of the base. Sizes scale with the distance between the eyes (192 px
for Cabulera, whose base is 1024 px wide). Then:

    uv run tools/art/senas.py <character>      # writes assets/avatars/<character>/*.svg + portrait.png
    cd frontend && pnpm import-art --partial   # renders them to static/avatars/<character>/

Right and left are the signaller's (Anexo C.1): her right is the image's left, so 02 winks the
image's left eye, 03 pulls the mouth toward the image's left and 04 toward its right.
"""

# The features are SVG markup in f-strings: one element per line reads better than wrapped.
# ruff: noqa: E501

import argparse
import base64
import io
import json
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
FACES = Path(__file__).resolve().parent / "faces"

INK = "#2d2d2d"
CREASE = "#e7b39c"
MOUTH = "#5c1f26"
TONGUE = "#e8787a"
LIP = "#e88a8f"

SENAS = ["sena_01", "sena_02", "sena_03", "sena_04", "sena_05", "sena_06", "sena_07", "sena_12"]


# --- cutting out the base --------------------------------------------------------------------


def _grow(mask: np.ndarray) -> np.ndarray:
    n = mask.copy()
    n[1:, :] |= mask[:-1, :]
    n[:-1, :] |= mask[1:, :]
    n[:, 1:] |= mask[:, :-1]
    n[:, :-1] |= mask[:, 1:]
    return n


def background(white: np.ndarray, seeds: list[list[int]]) -> np.ndarray:
    """The white pixels reachable from the border (and from the seeds)."""
    bg = np.zeros_like(white)
    bg[0, :], bg[-1, :], bg[:, 0], bg[:, -1] = white[0, :], white[-1, :], white[:, 0], white[:, -1]
    for x, y in seeds:
        bg[y, x] = white[y, x]
    while True:
        n = _grow(bg) & white
        if (n == bg).all():
            return bg
        bg = n


def cutout(path: Path, seeds: list[list[int]]) -> Image.Image:
    """The base on a transparent background, with the white un-mixed from its edge pixels."""
    rgb = np.array(Image.open(path).convert("RGB")).astype(float)
    lo = rgb.min(axis=2)
    bg = background(lo > 232, seeds)
    edge = _grow(_grow(bg)) & ~bg
    alpha = np.full(lo.shape, 255.0)
    alpha[edge] = np.clip((255 - lo[edge]) / (255 - 45), 0, 1) * 255
    alpha[bg] = 0
    a = np.maximum(alpha[..., None] / 255, 1e-3)
    col = np.where(edge[..., None], (rgb - (1 - a) * 255) / a, rgb)
    return Image.fromarray(np.dstack([np.clip(col, 0, 255), alpha]).astype(np.uint8), "RGBA")


# --- the features ----------------------------------------------------------------------------


@dataclass
class Face:
    eyes: list[list[float]]
    brows: list[list[list[float]]]
    mouth: list[float]
    skin: str

    @property
    def k(self) -> float:
        """Scale: the eyes are 192 px apart on Cabulera's 1024 px base."""
        return (self.eyes[1][0] - self.eyes[0][0]) / 192

    # erasers: the skin colour over one feature

    def erase_eye(self, i: int) -> str:
        (x, y), k = self.eyes[i], self.k
        return (
            f'<ellipse cx="{x}" cy="{y - 2 * k}" rx="{44 * k}" ry="{50 * k}" fill="{self.skin}"/>'
        )

    def erase_brow(self, i: int) -> str:
        (x0, y0), (_, ym), (x1, y1) = self.brows[i]
        k = self.k
        top, bottom = min(y0, ym, y1) - 11 * k, max(y0, ym, y1) + 13 * k
        return f'<rect x="{x0 - 14 * k}" y="{top}" width="{x1 - x0 + 28 * k}" height="{bottom - top}" rx="{18 * k}" fill="{self.skin}"/>'

    def erase_mouth(self) -> str:
        (x, y), k = self.mouth, self.k
        return (
            f'<ellipse cx="{x}" cy="{y + 2 * k}" rx="{64 * k}" ry="{26 * k}" fill="{self.skin}"/>'
        )

    # eyes and brows

    def eye(self, i: int, wide: float = 0, squint: float = 0) -> str:
        """An open dot eye with lashes on its outer side. wide makes it taller; squint pushes
        the lower lid up (the cheeks rising, for 12)."""
        (x, y), k = self.eyes[i], self.k
        s = -1 if i == 0 else 1  # outward
        ry, cy = (36 + wide) * k, y + wide * 0.4 * k
        lashes = "".join(
            f'<path d="M {x + s * dx * k} {y + dy * k} Q {x + s * (dx + 8) * k} {y + (dy - 6) * k} {x + s * (dx + 14) * k} {y + (dy - 4) * k}" fill="none" stroke="{INK}" stroke-width="{4 * k}" stroke-linecap="round"/>'
            for dx, dy in ((20, -24), (24, -14))
        )
        lid = ""
        if squint:
            b, q = y + ry, squint * k
            lid = (
                f'<path d="M {x - 30 * k} {b + 8 * k} Q {x} {b - q - 10 * k} {x + 30 * k} {b + 8 * k} L {x + 30 * k} {b + 24 * k} L {x - 30 * k} {b + 24 * k} Z" fill="{self.skin}"/>'
                f'<path d="M {x - 23 * k} {b - q * 0.55} Q {x} {b - q - 8 * k} {x + 23 * k} {b - q * 0.55}" fill="none" stroke="{INK}" stroke-width="{5 * k}" stroke-linecap="round"/>'
            )
        return (
            f'<ellipse cx="{x}" cy="{cy}" rx="{25 * k}" ry="{ry}" fill="{INK}"/>'
            f'<ellipse cx="{x - 8 * k}" cy="{cy - ry * 0.36}" rx="{7 * k}" ry="{8 * k}" fill="#ffffff"/>'
            + lashes
            + lid
        )

    def wink(self, i: int) -> str:
        (x, y), k = self.eyes[i], self.k
        s = -1 if i == 0 else 1
        return (
            f'<path d="M {x - 28 * k} {y + 12 * k} Q {x} {y - 18 * k} {x + 28 * k} {y + 12 * k}" fill="none" stroke="{INK}" stroke-width="{7 * k}" stroke-linecap="round"/>'
            f'<path d="M {x + s * 26 * k} {y + 6 * k} L {x + s * 38 * k} {y - 2 * k}" stroke="{INK}" stroke-width="{4.5 * k}" stroke-linecap="round"/>'
        )

    def brow(self, i: int, lift: float = 0, arch: float = 0, tilt: float = 0) -> str:
        """The brow moved up by lift (down if negative), arched more by arch; tilt lowers its
        inner end."""
        (x0, y0), (xm, ym), (x1, y1) = self.brows[i]
        k = self.k
        y0, ym, y1 = y0 - lift * k, ym - (lift + arch) * k, y1 - lift * k
        if i == 0:
            y1 += tilt * k
        else:
            y0 += tilt * k
        c = 2 * ym - (y0 + y1) / 2  # the curve passes through the brow's middle point
        return f'<path d="M {x0} {y0} Q {xm} {c} {x1} {y1}" fill="none" stroke="{INK}" stroke-width="{8 * k}" stroke-linecap="round"/>'

    def frown(self, i: int) -> str:
        """A flat heavy brow pulled down, its inner end lowest (12)."""
        (ex, _), k = self.eyes[i], self.k
        s = 1 if i == 0 else -1  # toward the centre
        y = min(p[1] for p in self.brows[i])
        outer, inner = (ex - s * 34 * k, y + 7 * k), (ex + s * 30 * k, y + 23 * k)
        return f'<path d="M {outer[0]} {outer[1]} Q {(outer[0] + inner[0]) / 2} {y + 7 * k} {inner[0]} {inner[1]}" fill="none" stroke="{INK}" stroke-width="{9 * k}" stroke-linecap="round"/>'

    def wrinkles(self) -> str:
        """Skin-coloured creases on the bridge of the nose (12)."""
        x = (self.eyes[0][0] + self.eyes[1][0]) / 2
        y, k = (self.eyes[0][1] + self.eyes[1][1]) / 2, self.k
        arcs = [(-22, 3, 0, 3, -11), (2, 3, 24, 3, -11), (-17, 23, 19, 23, -12)]
        return "".join(
            f'<path d="M {x + a * k} {y + ay * k} Q {x + (a + b) / 2 * k} {y + (ay + h) * k} {x + b * k} {y + by * k}" fill="none" stroke="{CREASE}" stroke-width="{5 * k}" stroke-linecap="round"/>'
            for a, ay, b, by, h in arcs
        )

    # mouths

    def slide(self, i: int) -> str:
        """The mouth pulled toward one side: that corner moves out and up."""
        (x, y), k = self.mouth, self.k
        s = -1 if i == 0 else 1
        return (
            f'<path d="M {x + s * 74 * k} {y - 22 * k} Q {x + s * 42 * k} {y + 28 * k} {x - s * 50 * k} {y - 7 * k}" fill="none" stroke="{INK}" stroke-width="{6 * k}" stroke-linecap="round"/>'
            f'<path d="M {x + s * 79 * k} {y - 32 * k} Q {x + s * 84 * k} {y - 22 * k} {x + s * 78 * k} {y - 14 * k}" fill="none" stroke="{INK}" stroke-width="{4 * k}" stroke-linecap="round"/>'
        )

    def teeth(self) -> str:
        """The four upper front teeth: a bite on the lower lip."""
        (x, y), k = self.mouth, self.k
        lines = "".join(
            f'<path d="M {x + dx * k} {y - 10 * k} L {x + dx * k} {y + 9 * k}" stroke="{INK}" stroke-width="{3.5 * k}" stroke-linecap="round"/>'
            for dx in (-13, 0, 13)
        )
        return (
            f'<path d="M {x - 27 * k} {y - 11 * k} L {x + 27 * k} {y - 11 * k} L {x + 26 * k} {y + 8 * k} Q {x} {y + 14 * k} {x - 26 * k} {y + 8 * k} Z" fill="#ffffff" stroke="{INK}" stroke-width="{5 * k}" stroke-linejoin="round"/>'
            + lines
        )

    def pucker(self) -> str:
        (x, y), k = self.mouth, self.k

        def p(dx: float, dy: float) -> str:
            return f"{x + dx * k} {y + dy * k}"

        return (
            f'<path d="M {p(0, -15)} C {p(16, -17)} {p(20, -3)} {p(12, 0)} C {p(22, 5)} {p(16, 18)} {p(0, 16)} C {p(-16, 18)} {p(-22, 5)} {p(-12, 0)} C {p(-20, -3)} {p(-16, -17)} {p(0, -15)} Z" fill="{LIP}" stroke="{INK}" stroke-width="{5 * k}" stroke-linejoin="round"/>'
            f'<path d="M {p(-10, 1)} Q {p(0, -3)} {p(10, 1)}" fill="none" stroke="{INK}" stroke-width="{4 * k}" stroke-linecap="round"/>'
            f'<path d="M {p(-28, -4)} Q {p(-30, 1)} {p(-28, 6)}" fill="none" stroke="{INK}" stroke-width="{3.5 * k}" stroke-linecap="round"/>'
            f'<path d="M {p(28, -4)} Q {p(30, 1)} {p(28, 6)}" fill="none" stroke="{INK}" stroke-width="{3.5 * k}" stroke-linecap="round"/>'
        )

    def open_mouth(self) -> str:
        (x, y), k = self.mouth, self.k
        cy, rx, ry = y + 2 * k, 18 * k, 23 * k
        return (
            f'<clipPath id="mo"><ellipse cx="{x}" cy="{cy}" rx="{rx}" ry="{ry}"/></clipPath>'
            f'<ellipse cx="{x}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{MOUTH}"/>'
            f'<ellipse cx="{x}" cy="{y + 20 * k}" rx="{15 * k}" ry="{11 * k}" fill="{TONGUE}" clip-path="url(#mo)"/>'
            f'<ellipse cx="{x}" cy="{cy}" rx="{rx}" ry="{ry}" fill="none" stroke="{INK}" stroke-width="{5.5 * k}"/>'
        )

    def flat_mouth(self) -> str:
        (x, y), k = self.mouth, self.k
        return f'<path d="M {x - 36 * k} {y} Q {x} {y + 8 * k} {x + 36 * k} {y}" fill="none" stroke="{INK}" stroke-width="{6 * k}" stroke-linecap="round"/>'

    def layers(self, sena: str) -> str:
        """What a seña draws over the base (Anexo C.2)."""
        m = self
        match sena:
            case "sena_01":  # brows up, eyes a little wider
                return "".join([m.erase_brow(0), m.erase_brow(1), m.brow(0, 16, 7), m.brow(1, 16, 7),
                                m.erase_eye(0), m.erase_eye(1), m.eye(0, wide=4), m.eye(1, wide=4)])  # fmt: skip
            case "sena_02":  # wink with her right eye: the image's left
                return m.erase_eye(0) + m.wink(0) + m.erase_brow(0) + m.brow(0, lift=-5, tilt=3)
            case "sena_03":  # mouth to her right: the image's left
                return m.erase_mouth() + m.slide(0)
            case "sena_04":
                return m.erase_mouth() + m.slide(1)
            case "sena_05":  # bite the lower lip: the upper teeth show
                return m.erase_mouth() + m.teeth()
            case "sena_06":  # pucker
                return m.erase_mouth() + m.pucker()
            case "sena_07":  # mouth slightly open
                return m.erase_mouth() + m.open_mouth()
            case "sena_12":  # wrinkle the nose
                return "".join([m.erase_brow(0), m.erase_brow(1), m.frown(0), m.frown(1),
                                m.erase_eye(0), m.erase_eye(1), m.eye(0, squint=20), m.eye(1, squint=20),
                                m.wrinkles(), m.erase_mouth(), m.flat_mouth()])  # fmt: skip
        raise ValueError(sena)


# --- output ----------------------------------------------------------------------------------


def frame_svg(png: bytes, size: tuple[int, int], frame: list[int], layers: str) -> str:
    x0, y0, x1, y1 = frame
    data = base64.b64encode(png).decode()
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="512" height="512" viewBox="{x0} {y0} {x1 - x0} {y1 - y0}">'
        f'<image width="{size[0]}" height="{size[1]}" xlink:href="data:image/png;base64,{data}"/>'
        f"{layers}</svg>\n"
    )


def build(character: str, out: Path | None = None) -> Path:
    spec = json.loads((FACES / f"{character}.json").read_text())
    face = Face(spec["eyes"], spec["brows"], spec["mouth"], spec["skin"])
    out = out or ROOT / "assets" / "avatars" / character
    out.mkdir(parents=True, exist_ok=True)
    base = cutout(ROOT / spec["base"], spec.get("seeds", []))
    buf = io.BytesIO()
    base.save(buf, "PNG")
    png = buf.getvalue()
    (out / "base.svg").write_text(frame_svg(png, base.size, spec["frame"], ""))
    for sena in SENAS:
        (out / f"{sena}.svg").write_text(
            frame_svg(png, base.size, spec["frame"], face.layers(sena))
        )
    # The portrait is the whole cut-out (import-art trims and squares it).
    base.save(out / "portrait.png")
    return out


def main() -> None:
    p = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    p.add_argument("character", help="a face file in tools/art/faces/ (without .json)")
    p.add_argument("--out", type=Path, help="default: assets/avatars/<character>/")
    a = p.parse_args()
    print(f"wrote {build(a.character, a.out)}")


if __name__ == "__main__":
    main()
