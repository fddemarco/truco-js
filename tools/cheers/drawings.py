# /// script
# requires-python = ">=3.12"
# dependencies = ["pillow>=11", "numpy>=2", "scipy>=1.14", "scikit-image>=0.24", "potracer>=0.0.4"]
# ///
"""Trace the painted words over the table ($lib/cheers) into drawings made of parts.

    uv run tools/cheers/drawings.py <folder with fire.png, hot.jpg...> [--only fire]

Each picture (docs/art-prompts.md, Part 6) becomes `frontend/static/cheers/<word>.svg`: its flat
inks are told apart, and every part (the paper, each letter, the match, the flames, the sparks,
the smoke) is a group of its own, which `CheerBurst.svelte` moves by its class. The flames are
drawn several times over and flicker by themselves.

What the parts of a word are is in `words/<word>.json`, in the picture's own pixels:

- `cuts`: lines across the red where two letters run into each other. The rest separate alone.
- `burning`: the letters are flames themselves.
- `matches`: from back to front. `stick` is a shape loosely around one, and `head` an ellipse
  (x, y, and its two radii) loosely around its head.
- `flames`: `base` and `tip`, the still end and the one that sways, by `sway` pixels.
  `ball` (x, y, and two radii: outside, and inside its bright ring) is the head of a fireball.
- `smoke`: the line it is drawn along (an SVG path) and how thick the brush is.
"""

import argparse
import gzip
import json
import math
from collections.abc import Callable
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import potrace
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
from skimage.color import rgb2lab

ROOT = Path(__file__).resolve().parents[2]
WORDS = Path(__file__).parent / "words"
OUT = ROOT / "frontend" / "static" / "cheers"

GREEN, CREAM, INK, RED, YELLOW, WOOD, GRAIN, DARK = range(8)
PAINTED = [
    (0, 255, 0),
    (243, 226, 196),
    (35, 31, 28),
    (219, 68, 34),
    (238, 170, 50),
    (233, 190, 115),
    (190, 125, 50),
    (176, 38, 28),
]
INKS = {
    "cream": "#f3e2c4",
    "ink": "#231f1c",
    "red": "#db4422",
    "yellow": "#eeaa32",
    "wood": "#e9be73",
    "grain": "#b97a31",
    "dark": "#b0261c",
    "shine": "#e8634a",
}
ZOOM = 3  # the outlines are smoothed on a bigger picture
FRAME = 0.12  # seconds each drawing of a flame stays

type Mask = np.ndarray
type Point = tuple[float, float]
type Curves = list[list[tuple[str, list[Point]]]]
type Move = Callable[[Point], Point]


def inks(picture: Image.Image) -> np.ndarray:
    """The ink each pixel is printed in."""
    rgb = np.asarray(picture.convert("RGB").filter(ImageFilter.MedianFilter(3)))
    painted = rgb2lab(np.array([PAINTED], np.uint8))[0]
    found = ((rgb2lab(rgb)[:, :, None] - painted) ** 2).sum(-1).argmin(-1)
    # The shadow painted on the green is still green.
    green = rgb[..., 1].astype(int) - np.maximum(rgb[..., 0], rgb[..., 2]) > 25
    return np.where(green, GREEN, found)


def grow(mask: Mask, by: int) -> Mask:
    return nd.binary_dilation(mask, iterations=by)


def close(mask: Mask, size: int) -> Mask:
    return nd.binary_closing(mask, np.ones((size, size)))


def clean(mask: Mask, least: int) -> Mask:
    """Without the specks and the pinholes smaller than `least` pixels."""
    for _ in range(2):
        labels, _n = nd.label(mask)
        small = np.bincount(labels.ravel()) < least
        small[0] = False
        mask = ~(mask & ~small[labels])
    return mask


def ellipse(shape: tuple[int, int], x: float, y: float, rx: float, ry: float) -> Mask:
    ys, xs = np.mgrid[: shape[0], : shape[1]]
    return ((xs - x) / rx) ** 2 + ((ys - y) / ry) ** 2 <= 1


def drawn(shape: tuple[int, int], points: list[Point], line: int = 0) -> Mask:
    """A polygon, or a line this thick."""
    image = Image.new("1", (shape[1], shape[0]))
    pen, pts = ImageDraw.Draw(image), [tuple(p) for p in points]
    if line:
        pen.line(pts, fill=1, width=line)
    else:
        pen.polygon(pts, fill=1)
    return np.asarray(image)


def outline(mask: Mask, smooth: float = 1.3, least: int = 40, loose: float = 0.6) -> Curves:
    """The curves around a mask, in the picture's pixels."""
    mask = clean(mask, least)
    if not mask.any():
        return []
    rows, cols = nd.find_objects(mask.astype(int))[0]
    margin = 12
    top, left = max(0, rows.start - margin), max(0, cols.start - margin)
    part = mask[top : rows.stop + margin, left : cols.stop + margin].astype(np.float32)
    soft = nd.gaussian_filter(nd.zoom(part, ZOOM, order=1), smooth * ZOOM)
    traced = potrace.Bitmap(soft <= 0.5).trace(
        turdsize=30, alphamax=1.15, opticurve=True, opttolerance=loose
    )

    def at(p) -> Point:
        return p.x / ZOOM + left, p.y / ZOOM + top

    paths = []
    for curve in traced:
        path = [("m", [at(curve.start_point)])]
        for s in curve.segments:
            if s.is_corner:
                path += [("l", [at(s.c)]), ("l", [at(s.end_point)])]
            else:
                path.append(("c", [at(s.c1), at(s.c2), at(s.end_point)]))
        paths.append(path)
    return paths


def written(paths: Curves, move: Move = lambda p: p) -> str:
    """The `d` of a path: steps from point to point in tenths, which are short to write."""
    text, here = "", (0, 0)
    for path in paths:
        start = here
        for op, points in path:
            tenths = [(round(x * 10), round(y * 10)) for x, y in map(move, points)]
            steps = [f"{(v - o) / 10:g}" for p in tenths for v, o in zip(p, here, strict=True)]
            text += op + "".join(
                s if i == 0 or s[0] == "-" else f" {s}" for i, s in enumerate(steps)
            )
            here = tenths[-1]
            if op == "m":
                start = here
        text += "z"
        here = start
    return text


def shape(ink: str, d: str, inside: str = "", more: str = "") -> str:
    return f'<path fill="{INKS[ink]}"{more} d="{d}"' + (f">{inside}</path>" if inside else "/>")


def swaying(base: Point, tip: Point, sway: float, phase: float, turn: float) -> Move:
    """The flame a moment later: its tip leans to both sides, its base stays."""
    dx, dy = tip[0] - base[0], tip[1] - base[1]
    long = math.hypot(dx, dy)
    ux, uy = dx / long, dy / long
    turn = 2 * math.pi * turn + phase

    def move(p: Point) -> Point:
        up = min(1.15, max(0.0, ((p[0] - base[0]) * ux + (p[1] - base[1]) * uy) / long))
        far = sway * up**1.5
        side = far * (math.sin(turn - up * 3.2) + 0.35 * math.sin(2 * turn - phase - up * 6))
        rise = 0.55 * far * math.sin(turn + 1.1 - up * 2)
        return p[0] - side * uy + rise * ux, p[1] + side * ux + rise * uy

    return move


def flickering(
    layers: list[tuple[str, Curves]], base: Point, tip: Point, sway: float, count: int = 6
) -> str:
    """The flame drawn `count` times, one after another."""
    text = ""
    for i, (ink, paths) in enumerate(layers):
        if not paths:
            continue
        frames = [
            written(paths, swaying(base, tip, sway, base[0] / 90 + i * 0.3, f / count))
            for f in range(count)
        ]
        text += shape(
            ink,
            frames[0],
            f'<animate attributeName="d" dur="{FRAME * count:.2f}s" repeatCount="indefinite" '
            f'calcMode="discrete" values="{";".join(frames)}"/>',
        )
    return text


class Word:
    def __init__(self, name: str, picture: Image.Image, parts: dict) -> None:
        self.name = name
        self.ink = inks(picture)
        self.size = self.ink.shape
        self.parts = parts
        self.painted = self.ink > CREAM
        self.pieces, _n = nd.label(nd.binary_opening(self.painted))

    def is_(self, *which: int) -> Mask:
        return np.isin(self.ink, which)

    def svg(self) -> str:
        paper = clean(nd.binary_fill_holes(self.ink != GREEN), 500)
        rows, cols = nd.find_objects(paper.astype(int))[0]
        self.taken = np.zeros(self.size, bool)

        matches = self.matches()
        behind, balls = self.flames()  # a match's head is in its flame, a fireball on its match
        smoke = self.smoke()
        sparks = self.sparks()
        letters = self.burning() if self.parts.get("burning") else self.letters()
        box = f"{cols.start - 2} {rows.start - 2} {cols.stop - cols.start + 4} "
        box += f"{rows.stop - rows.start + 4}"
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}" fill-rule="evenodd">\n'
            + f'<g class="paper" fill="{INKS["cream"]}"><path id="paper-{self.name}" '
            + f'd="{written(outline(paper, 2.2, 500))}"/></g>\n'
            + "".join(f"{g}\n" for g in [*letters, *behind, *matches, *balls, *sparks, *smoke])
            + "</svg>\n"
        )

    def matches(self) -> list[str]:
        """Ink goes around a match without a gap: what it closes in is the match."""
        self.heads = np.zeros(self.size, bool)
        self.sticks = np.zeros(self.size, bool)
        groups = []
        for i, match in enumerate(self.parts.get("matches", [])):
            near = drawn(self.size, match["stick"])
            head = np.zeros(self.size, bool)
            if "head" in match:
                head = ellipse(self.size, *match["head"])
            ring = nd.binary_fill_holes(self.is_(INK) & (near | head))
            # Another match over it can leave it in pieces.
            whole = grow(clean(nd.binary_opening(ring, iterations=2), 200), 2) & ring
            self.heads |= whole & head
            self.sticks |= whole & ~head
            self.taken |= whole
            wood = whole & self.is_(WOOD, GRAIN, YELLOW, CREAM) & ~head
            art = shape("ink", written(outline(whole)))
            art += shape("wood", written(outline(wood, 0.9, 12)))
            art += shape("grain", written(outline(wood & self.is_(GRAIN), 0.8, 14)))
            if "head" in match:
                x, y, rx, ry = match["head"]
                tip = whole & head & ~self.is_(INK) & ~self.is_(WOOD, CREAM)
                art += shape("dark", written(outline(nd.binary_closing(tip, iterations=2))))
                shine = f"M{x - rx * 0.38:.1f} {y - ry * 0.2:.1f}q{rx * 0.06:.1f}-{ry * 0.24:.1f}"
                shine += f" {rx * 0.36:.1f}-{ry * 0.3:.1f}"
                art += (
                    f'<path fill="none" stroke="{INKS["shine"]}" stroke-width="{rx * 0.17:.1f}" '
                    f'stroke-linecap="round" d="{shine}"/>'
                )
            groups.append(f'<g class="match" style="--i:{i}">{art}</g>')
        return groups

    def flames(self) -> tuple[list[str], list[str]]:
        self.fires: list[Point] = []
        behind, balls = [], []
        for i, flame in enumerate(self.parts.get("flames", [])):
            base, tip = flame["base"], flame["tip"]
            ball = flame.get("ball")
            free = self.painted & ~self.taken
            if ball:
                free |= self.painted & ellipse(self.size, *ball[:2], ball[2], ball[2])
            labels, _n = nd.label(nd.binary_opening(free))
            x, y = flame.get("at", base)
            near = labels[y - 12 : y + 13, x - 12 : x + 13]
            body = grow(labels == np.bincount(near[near > 0]).argmax(), 2) & free
            self.taken |= body
            self.fires.append((base[0], base[1]))
            # Whole behind the match's head, which is drawn over it.
            around = (slice(max(0, y - 260), y + 160), slice(max(0, x - 260), x + 260))
            head = np.zeros(self.size, bool)
            head[around] = self.heads[around]
            head &= grow(nd.binary_fill_holes(close(body | head, 7)), 1) if head.any() else head
            whole = nd.binary_fill_holes(nd.binary_closing(np.pad(body | head, 4), iterations=3))
            whole = whole[4:-4, 4:-4] & ~(self.sticks & ~body)
            if not ball and not head.any():
                whole = body
            fire = whole & ~self.is_(INK) | head
            core = np.zeros(self.size, bool)
            if ball:
                core = ellipse(self.size, *ball[:2], ball[3], ball[3])
                core &= ~close(self.is_(YELLOW, WOOD, CREAM), 3)  # its own flames lick it
                core = clean(nd.binary_opening(core, iterations=2), 200)
            fill = 9 if whole.sum() > 25_000 else 5
            bright = close(whole & self.is_(YELLOW, CREAM, WOOD) | head | core, fill) & whole
            white = whole & self.is_(CREAM, *([WOOD] if ball else [])) & ~core | head
            white = nd.binary_opening(close(white, fill - 2), np.ones((fill - 4,) * 2)) & whole
            least = max(60, int(whole.sum() / 110))
            layers = [
                ("ink", outline(grow(whole & self.is_(INK), 3) & whole)),  # open at the bottom
                ("red", outline(fire, least=least)),
                ("yellow", outline(bright, 1.8 if fill == 9 else 1.2, least, 1)),
                ("cream", outline(white, 2.4 if fill == 9 else 1.3, least, 1)),
            ]
            art = flickering(layers, base, tip, flame["sway"])
            if ball:
                art += shape("ink", written(outline(core)))
                art += shape("dark", written(outline(core & ~self.is_(INK))))
                art += shape("red", written(outline(close(core & self.is_(RED), 5), 1.6, 60)))
            kind = "flame ball" if ball else "flame"
            style = f"--i:{i};transform-origin:{base[0]}px {base[1]}px"
            (balls if ball else behind).append(f'<g class="{kind}" style="{style}">{art}</g>')
        return behind, balls

    def smoke(self) -> list[str]:
        """Shown as a brush goes along it: the mask's line, whose length counts as 1."""
        smoke = self.parts.get("smoke")
        if not smoke:
            return []
        x, y = smoke["at"]
        near = self.pieces[y - 12 : y + 13, x - 12 : x + 13]
        curl = grow(self.pieces == np.bincount(near[near > 0]).argmax(), 2) & self.painted
        self.taken |= curl
        rows, cols = nd.find_objects(curl.astype(int))[0]
        art = shape("ink", written(outline(curl)))
        box = f'x="{cols.start - 5}" y="{rows.start - 5}" width="{cols.stop - cols.start + 10}"'
        box += f' height="{rows.stop - rows.start + 10}"'
        return [
            f'<mask id="smoke-{self.name}" maskUnits="userSpaceOnUse" {box}><path class="brush" '
            f'pathLength="1" fill="none" stroke="#fff" stroke-width="{smoke["brush"]}" '
            f'stroke-linecap="round" d="{smoke["line"]}"/></mask>'
            f'<g class="smoke" mask="url(#smoke-{self.name})">{art}</g>'
        ]

    def sparks(self) -> list[str]:
        """The small red strokes around the fire. They come out of it."""
        labels, _n = nd.label(self.painted & ~self.taken)
        groups = []
        for i, place in enumerate(nd.find_objects(labels), 1):
            one = labels[place] == i
            size = one.sum()
            red = (one & np.isin(self.ink[place], [RED, DARK, GRAIN])).sum()
            if not 25 < size < 700 or red < size * 0.6:
                continue
            spark = labels == i
            self.taken |= spark
            y, x = nd.center_of_mass(spark)
            from_x, from_y = min(self.fires, key=lambda f: math.hypot(f[0] - x, f[1] - y))
            dx, dy = x - from_x, y - from_y + 40
            far = math.hypot(dx, dy) / 26
            style = f"--x:{dx / far:.0f}px;--y:{dy / far:.0f}px;--i:{len(groups)}"
            d = written(outline(grow(spark, 1), 0.8, 5))
            groups.append(f'<g class="spark" style="{style}">{shape("red", d)}</g>')
        return groups

    def burning(self) -> list[str]:
        # The whitest of the fire is as cream as the paper, but it has yellow around it.
        spots, count = nd.label(self.ink == CREAM)
        white = np.zeros(self.size, bool)
        for i, place in enumerate(nd.find_objects(spots), 1):
            around = tuple(slice(max(0, s.start - 2), s.stop + 2) for s in place)
            spot = spots[around] == i
            if spot.sum() < 2000:
                edge = grow(spot, 1) & ~spot
                if np.isin(self.ink[around][edge], [YELLOW, WOOD, GRAIN]).mean() > 0.6:
                    white[around] |= spot
        fire = (self.painted | white) & ~self.taken
        labels, count = nd.label(nd.binary_opening(fire))
        found = [labels == i for i in range(1, count + 1) if (labels == i).sum() > 2000]
        groups = []
        for i, core in enumerate(sorted(found, key=lambda m: nd.center_of_mass(m)[1])):
            letter = grow(core, 2) & fire
            hot = close(letter & self.is_(YELLOW, WOOD, GRAIN, CREAM), 5) & letter
            bright = clean(close(letter & self.is_(WOOD, CREAM), 9) & hot, 120)
            layers = [
                ("dark", outline(letter, 1.2, loose=0.9)),
                ("red", outline(letter & ~self.is_(DARK, INK), 1.2, 60, 0.9)),
                ("yellow", outline(hot, 1.4, 120, 1)),
                ("cream", outline(bright, 1.2, 60, 1)),
            ]
            rows, cols = nd.find_objects(letter.astype(int))[0]
            x = (cols.start + cols.stop) / 2
            art = flickering(layers, (x, rows.stop), (x, rows.start), 5, 4)
            groups.append(f'<g class="letter" style="--i:{i}">{art}</g>')
        return groups

    def letters(self) -> list[str]:
        """Each is one patch of red and yellow. The ink goes with the letter nearest to it."""
        left = self.painted & ~self.taken
        color = left & self.is_(RED, YELLOW)
        cut = color.copy()
        for line in self.parts.get("cuts", []):
            cut &= ~drawn(self.size, line, line=5)
        labels, count = nd.label(nd.binary_opening(cut, iterations=2))
        found = [labels == i for i in range(1, count + 1) if (labels == i).sum() > 800]
        found.sort(key=lambda m: nd.center_of_mass(m)[1])
        far = np.stack([nd.distance_transform_edt(~m) for m in found])
        pieces, _n = nd.label(nd.binary_opening(left))
        for i, core in enumerate(found):  # never the ink of a letter that doesn't touch
            far[i][pieces != np.bincount(pieces[core]).argmax()] += 1000
        nearest = far.min(0)
        groups = []
        for i, away in enumerate(far):
            letter = left & (away <= nearest + 1.5) & (away < 1000)
            edge = clean(nd.binary_opening(letter & self.is_(YELLOW), np.ones((3, 3))), 60)
            inside = grow(letter & color, 1) & letter
            to_red = nd.distance_transform_edt(~clean(letter & self.is_(RED), 80))
            red = grow(inside, 2) & letter & (to_red <= nd.distance_transform_edt(~edge))
            art = shape("ink", written(outline(letter, loose=0.8)))
            art += shape("yellow", written(outline(inside, loose=0.8)))
            art += shape("red", written(outline(red, least=80, loose=0.8)))
            art += shape("cream", specks(letter), more=' opacity=".5"')
            groups.append(f'<g class="letter" style="--i:{i}">{art}</g>')
        return groups


def specks(letter: Mask) -> str:
    """Where the print didn't take."""
    random = np.random.default_rng(int(letter.sum()))
    ys, xs = np.nonzero(nd.binary_erosion(letter, iterations=3))
    text = ""
    for k in random.choice(len(ys), len(ys) // 330, replace=False):
        wide, high = random.uniform(0.6, 2.2), random.uniform(0.6, 1.8)
        text += f"M{xs[k]} {ys[k]}h{wide:.1f}v{high:.1f}h-{wide * 0.8:.1f}z"
    return text


def trace(file: Path) -> str:
    parts = json.loads((WORDS / f"{file.stem}.json").read_text())
    svg = Word(file.stem, Image.open(file), parts).svg()
    (OUT / f"{file.stem}.svg").write_text(svg)
    sent = len(gzip.compress(svg.encode())) // 1024
    kinds = {k: svg.count(f'class="{k}') for k in ("letter", "match", "flame", "spark", "smoke")}
    return f"{file.stem}.svg: {len(svg) // 1024} kB ({sent} kB sent), {kinds}"


def main() -> None:
    parser = argparse.ArgumentParser(description=(__doc__ or "").split("\n")[0])
    parser.add_argument("folder", type=Path)
    parser.add_argument("--only", help="one word")
    args = parser.parse_args()
    files = [f for f in sorted(args.folder.iterdir()) if f.suffix in (".png", ".jpg", ".jpeg")]
    OUT.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor() as pool:
        for line in pool.map(trace, [f for f in files if args.only in (None, f.stem)]):
            print(line)


if __name__ == "__main__":
    main()
