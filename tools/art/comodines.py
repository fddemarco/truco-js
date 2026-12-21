# /// script
# requires-python = ">=3.12"
# dependencies = ["pillow>=11", "numpy>=2", "scipy>=1.14"]
# ///
"""Put two painted comodines (docs/art-prompts.md §2.4) on the deck's own card.

The image model paints a whole card: a figure on its own paper, inside its own frame. This tool
keeps only the figure and puts it on the deck's card, so the comodines share the other cards'
paper, frame and corners:

1. The painted card's paper is turned into transparency against the deck's paper colour (a
   multiply: white areas vanish, ink and colour stay, a soft shadow stays soft).
2. Its frame and corner ornaments are dropped: everything outside the frame, and every stroke
   still touching it.
3. The figure is cropped to its bounding box, quantized to 256 colours and embedded as a PNG in
   an SVG with the deck's paper and frame (from `assets/cards/oros_10.svg`), a frame in the
   comodín's colour and a gold star in two corners in place of the numerals.

    uv run tools/art/comodines.py <painted comodín 1> <painted comodín 2>
        # writes assets/cards/comodin-{1,2}.svg and a preview to assets/work/comodines.png

Then `cd frontend && pnpm import-art --partial` renders them to `frontend/static/cards/`.
Keep the painted cards in `assets/work/` (gitignored): the SVGs are the committed source.
"""

import argparse
import base64
import io
import math
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
CARDS = ROOT / "assets" / "cards"
WORK = ROOT / "assets" / "work"

INK = "#2b1d14"
GOLD = "#e0b43a"
PAPER = np.array([251, 247, 238], dtype=np.float32)  # the deck's paper, #fbf7ee
FLOOR = 0.08  # how much darker than its paper a painted pixel must be to count at all
# The comodines' frame colours: red for the first, blue for the second.
FRAMES = {"comodin-1": "#b3261e", "comodin-2": "#1f4e8c"}

# Where the figure may go on the 800×1200 card: inside the frame, clear of the corner stars.
AREA = (84, 76, 716, 1124)  # x0, y0, x1, y1
STARS = ((108, 128), (692, 1072))
STAR_R = 38


# --- cutting the figure out ------------------------------------------------------------------


def inner_frame(dark: np.ndarray) -> tuple[int, int, int, int]:
    """The painted card's inner frame line: the innermost long dark line on each side.

    Frame lines run the whole card, so a row or column near the edge that is dark along most
    of the card's middle half is one. Returns the box inside the innermost line on each side.
    """
    h, w = dark.shape
    cols = dark[h // 4 : 3 * h // 4].mean(axis=0) > 0.8
    rows = dark[:, w // 4 : 3 * w // 4].mean(axis=1) > 0.8
    xs, ys = np.flatnonzero(cols), np.flatnonzero(rows)
    left = xs[xs < w * 0.15].max() + 1
    right = xs[xs > w * 0.85].min()
    top = ys[ys < h * 0.15].max() + 1
    bottom = ys[ys > h * 0.85].min()
    return int(left), int(top), int(right), int(bottom)


def cut_out(path: Path) -> Image.Image:
    """The figure of a painted card as RGBA, cropped to its bounding box, at the painting's size."""
    rgb = np.asarray(Image.open(path).convert("RGB"), dtype=np.float32)
    # The painting's paper: the brightest common colour (the figure covers less than half).
    lum = rgb.sum(axis=2)
    paper = np.median(rgb[lum > np.percentile(lum, 60)], axis=0)

    # How much each pixel darkens the paper, per channel (a multiply), with the paper's grain
    # and its darker edges (up to about 6%) taken out.
    f = np.clip(rgb / paper, 0, 1)
    g = np.clip((1 - f - FLOOR) / (1 - FLOOR), 0, 1)
    f = 1 - g

    # Drop the painting's frame: everything outside its inner line (with a margin for the
    # line's antialiasing), then every stroke still touching that box (corner ornaments).
    left, top, right, bottom = inner_frame(g.max(axis=2) > 0.3)
    pad = 6
    keep = np.zeros(g.shape[:2], bool)
    keep[top + pad : bottom - pad, left + pad : right - pad] = True
    ink = (g.max(axis=2) > 0.1) & keep
    labels, _ = ndimage.label(ndimage.binary_dilation(ink, iterations=2))
    edge = np.zeros_like(keep)
    edge[top + pad : bottom - pad, left + pad : right - pad] = True
    edge[top + pad + 2 : bottom - pad - 2, left + pad + 2 : right - pad - 2] = False
    touching = set(np.unique(labels[edge & (labels > 0)]))
    # A corner ornament can also float free of the line: drop strokes that sit in a corner.
    h, w = keep.shape
    corner = min(right - left, bottom - top) * 0.2
    for i, box in enumerate(ndimage.find_objects(labels), start=1):
        ys, xs = box
        cx, cy = (xs.start + xs.stop) / 2, (ys.start + ys.stop) / 2
        near_x = min(cx - left, right - cx) < corner
        near_y = min(cy - top, bottom - cy) < corner
        if near_x and near_y:
            touching.add(i)
    # The figure's strokes, and their soft edges around them.
    figure = (labels > 0) & ~np.isin(labels, list(touching))
    f[~(ndimage.binary_dilation(figure, iterations=2) & keep)] = 1

    # f over the deck's paper as straight alpha: alpha * c + (1 - alpha) * paper = paper * f.
    alpha = (1 - f).max(axis=2)
    safe = np.maximum(alpha, 1e-6)[..., None]
    color = np.clip(PAPER * (f - 1 + alpha[..., None]) / safe, 0, 255)
    rgba = np.dstack([color, alpha * 255]).round().astype(np.uint8)
    rgba[alpha == 0] = 0

    ys, xs = np.nonzero(alpha > 0)
    return Image.fromarray(rgba, "RGBA").crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def png_bytes(img: Image.Image) -> bytes:
    """A small PNG: 256 colours with their alpha, then zlib at its best."""
    small = img.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    out = io.BytesIO()
    small.save(out, format="PNG", optimize=True)
    return out.getvalue()


# --- the card --------------------------------------------------------------------------------


def header() -> str:
    """The deck's defs and paper, from an existing card."""
    text = (CARDS / "oros_10.svg").read_text()
    return text[: text.index('<rect x="44"')]


def frame(color: str) -> str:
    corners = "".join(
        f'<circle cx="{x}" cy="{y}" r="4.5" fill="{GOLD}" stroke="{INK}" stroke-width="1.4"/>'
        for x, y in ((70, 70), (730, 70), (730, 1130), (70, 1130))
    )
    return (
        f'<rect x="44" y="44" width="712" height="1112" rx="20" fill="none" stroke="{color}" '
        'stroke-width="4"/>\n'
        f'<rect x="54" y="54" width="692" height="1092" rx="20" fill="none" stroke="{INK}" '
        'stroke-width="1.6"/>\n' + corners + "\n"
    )


def star(cx: float, cy: float, r: float) -> str:
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        pts.append(f"{cx + rr * math.cos(a):.1f},{cy + rr * math.sin(a):.1f}")
    return (
        f'<polygon points="{" ".join(pts)}" fill="{GOLD}" stroke="{INK}" stroke-width="3" '
        'stroke-linejoin="round"/>'
    )


def corner_stars() -> str:
    one = star(*STARS[0], STAR_R)
    return one + f'<g transform="rotate(180,400,600)">{one}</g>\n'


def place(fig: Image.Image) -> tuple[float, float, float, float]:
    """The figure's box on the card: as big as fits the area, centred, never upscaled past 1.1."""
    x0, y0, x1, y1 = AREA
    scale = min((x1 - x0) / fig.width, (y1 - y0) / fig.height, 1.1)
    w, h = fig.width * scale, fig.height * scale
    return (800 - w) / 2, y0 + (y1 - y0 - h) / 2, w, h


def clear_of_stars(fig: Image.Image, box: tuple[float, float, float, float]) -> bool:
    """No part of the figure lands on a corner star."""
    x, y, w, h = box
    alpha = np.asarray(fig.getchannel("A")) > 20
    ys, xs = np.nonzero(alpha)
    px, py = x + xs * w / fig.width, y + ys * h / fig.height
    return all(((px - sx) ** 2 + (py - sy) ** 2).min() > (STAR_R + 6) ** 2 for sx, sy in STARS)


def card(name: str, fig: Image.Image) -> str:
    box = place(fig)
    if not clear_of_stars(fig, box):
        raise SystemExit(f"{name}: the figure would cover a corner star")
    x, y, w, h = box
    data = base64.b64encode(png_bytes(fig)).decode()
    return (
        header()
        + frame(FRAMES[name])
        + corner_stars()
        + f'<image x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" '
        f'preserveAspectRatio="none" href="data:image/png;base64,{data}"/>\n'
        f'<rect x="2.5" y="2.5" width="795" height="1195" rx="37" fill="none" '
        f'stroke="{INK}" stroke-width="5"/>\n</svg>\n'
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("painted", nargs=2, type=Path, help="painted comodín 1, then 2")
    args = parser.parse_args()
    WORK.mkdir(parents=True, exist_ok=True)
    figures = []
    for name, path in zip(FRAMES, args.painted, strict=True):
        fig = cut_out(path)
        figures.append(fig)
        out = CARDS / f"{name}.svg"
        out.write_text(card(name, fig))
        size = out.stat().st_size // 1024
        print(f"{out.relative_to(ROOT)}: figure {fig.width}×{fig.height}, {size} KB")
    # A review sheet: the cut-out figures on a checkerboard, so stray paper shows.
    w = sum(f.width for f in figures) + 30 * (len(figures) + 1)
    h = max(f.height for f in figures) + 60
    sheet = Image.new("RGBA", (w, h))
    check = np.indices((h, w)).sum(axis=0) // 16 % 2
    sheet.paste(Image.fromarray(np.where(check, 200, 150).astype(np.uint8)).convert("RGBA"))
    x = 30
    for f in figures:
        sheet.alpha_composite(f, (x, 30))
        x += f.width + 30
    sheet.save(WORK / "comodines.png")
    print(f"review sheet: {(WORK / 'comodines.png').relative_to(ROOT)}")


if __name__ == "__main__":
    main()
