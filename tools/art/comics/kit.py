"""What the comics are drawn with: panels, light, bursts, and what is around in several of them."""

# ruff: noqa: E501

import base64
import io
import math
import random
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path

from PIL import Image
from victories.kit import (
    C,
    box,
    brush,
    curve,
    disc,
    ellipse,
    flat,
    n,
    outlined,
    poly,
    put,
    stroke,
)

INK = "#17100f"
PAGE = (900, 1600)
CARDS = Path(__file__).resolve().parents[3] / "frontend/static/cards"

# What a panel is drawn with: the hero's id, which is one of two.
Draw = Callable[[str], str]


@dataclass(frozen=True)
class Panel:
    """One drawing. `box` is its place on the page, and `cut` how far each corner goes in (top
    left, top right, bottom right, bottom left), which is what makes the page look drawn."""

    id: str
    box: tuple[float, float, float, float]
    draw: Draw
    hero: bool = True  # whether the hero is in it: then there are two of it
    cut: tuple[tuple[float, float], ...] = ((0, 0), (0, 0), (0, 0), (0, 0))

    def svg(self, hero: str) -> str:
        _, _, w, h = self.box
        a, b, c, d = self.cut
        edge = 5
        frame = poly(
            [
                (edge + a[0], edge + a[1]),
                (w - edge - b[0], edge + b[1]),
                (w - edge - c[0], h - edge - c[1]),
                (edge + d[0], h - edge - d[1]),
            ]
        )
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n(w)} {n(h)}">'
            f'<clipPath id="panel"><path d="{frame}"/></clipPath>'
            f'<g clip-path="url(#panel)">{self.draw(hero)}</g>'
            f"{stroke(frame, 9, INK)}</svg>\n"
        )


def rect(x: float, y: float, w: float, h: float, colour: str) -> str:
    return box(x, y, w, h, colour)


def glow(name: str, x: float, y: float, r: float, colour: str, strong: float = 0.9) -> str:
    """Light from a point."""
    return (
        f'<radialGradient id="{name}"><stop offset="0" stop-color="{colour}" stop-opacity="{strong}"/>'
        f'<stop offset="1" stop-color="{colour}" stop-opacity="0"/></radialGradient>'
        + ellipse(x, y, r, r, f"url(#{name})")
    )


def dots(name: str, x: float, y: float, w: float, h: float, colour: str, step: float = 16, grow: tuple[float, float] = (1, 6.4)) -> str:  # fmt: skip
    """The printed dots of a comic, larger from the top (`grow[0]`) to the bottom (`grow[1]`)."""
    out = []
    rows = int(h / (step / 2))
    for i in range(rows + 1):
        r = grow[0] + (grow[1] - grow[0]) * i / max(rows, 1)
        if r < 0.5:
            continue
        for j in range(int(w / step) + 2):
            cx = x + j * step + (step / 2 if i % 2 else 0)
            cy = y + i * step / 2
            out.append(f"M{n(cx - r)} {n(cy)}a{n(r)} {n(r)} 0 1 0 {n(2 * r)} 0a{n(r)} {n(r)} 0 1 0 {n(-2 * r)} 0")  # fmt: skip
    return f'<path id="{name}" fill="{colour}" d="{"".join(out)}"/>'


def rays(x: float, y: float, colours: tuple[str, str], count: int = 14, turn: float = 0) -> str:
    """The background of something loud: rays from a point."""
    out = [rect(-20, -20, 900, 1640, colours[0])]
    for i in range(count):
        a = 2 * math.pi * i / count + math.radians(turn)
        b = a + math.pi / count
        out.append(
            flat(poly([(x, y), (x + 2400 * math.cos(a), y + 2400 * math.sin(a)), (x + 2400 * math.cos(b), y + 2400 * math.sin(b))]), colours[1])
        )  # fmt: skip
    return "".join(out)


def speed(x: float, y: float, inner: float, colour: str, count: int = 60, seed: int = 3, flatten: float = 0.7) -> str:  # fmt: skip
    """Lines that all go to a point, and stop before it."""
    draw = random.Random(seed)  # noqa: S311 (a drawing, always the same)
    out = []
    for i in range(count):
        a = 2 * math.pi * (i + draw.random() * 0.7) / count
        r = inner * (1 + draw.random() * 0.35)
        wide = 0.008 + draw.random() * 0.014
        ux, uy = math.cos(a), math.sin(a)
        out.append(
            poly([(x + r * ux, y + r * uy * flatten), (x + 1400 * math.cos(a - wide), y + 1400 * math.sin(a - wide)), (x + 1400 * math.cos(a + wide), y + 1400 * math.sin(a + wide))])
        )  # fmt: skip
    return flat("".join(out), colour)


def boom(x: float, y: float, r: float, fill: str, points: int = 13, deep: float = 0.72, seed: int = 1, width: float = 8, squash: float = 0.75) -> str:  # fmt: skip
    """The jagged shape of a blow."""
    draw = random.Random(seed)  # noqa: S311
    at = []
    for i in range(points * 2):
        k = r * (deep if i % 2 else 1) * (0.92 + draw.random() * 0.2)
        a = math.pi * i / points
        at.append((x + k * math.cos(a), y + k * math.sin(a) * squash))
    return outlined(poly(at), fill, width, INK)


def card(which: str, x: float, y: float, w: float, turn: float = 0) -> str:
    """A card of the game's own deck, its middle at x, y."""
    image = Image.open(CARDS / f"{which}.webp").convert("RGBA").resize((300, 450))
    file = io.BytesIO()
    image.save(file, "PNG")
    data = base64.b64encode(file.getvalue()).decode()
    h = w * 1.5
    edge = w * 0.022
    return put(
        x, y,
        box(-w / 2 - edge, -h / 2 - edge, w + 2 * edge, h + 2 * edge, INK, r=w * 0.08),
        f'<image href="data:image/png;base64,{data}" x="{n(-w / 2)}" y="{n(-h / 2)}" width="{n(w)}" height="{n(h)}"/>',
        turn=turn,
    )  # fmt: skip


DIGITS = {
    "2": "M4 14C6 0 30 -2 30 14C30 28 6 34 4 50H32",
    "9": "M30 16C30 0 4 0 4 16C4 30 30 30 30 14C32 34 24 48 10 50",
    "3": "M4 4H30L16 20C36 20 36 50 14 50C8 50 4 46 2 42",
    "-": "M6 26H26",
}


def score(x: float, y: float, size: float, colour: str) -> str:
    """29 - 3, drawn: it is a clue, so it isn't text that a language changes."""
    out, at = [], 0
    for digit in "29-3":
        out.append(f'<g transform="translate({at} 0)">{stroke(DIGITS[digit], 7, colour)}</g>')
        at += 42
    return put(x, y, *out, size=size)


def lamp(x: float, y: float, size: float = 1) -> str:
    """A lamp of tin over a table, and its cone of light."""
    return put(
        x, y,
        flat(poly([(-60, 10), (60, 10), (330, 620), (-330, 620)]), "#ffe9a8").replace("<path", '<path opacity="0.22"'),
        stroke("M0 -900V-60", 6, INK),
        ellipse(0, 12, 58, 14, "#fff3c4", f'stroke="{INK}" stroke-width="6"'),
        outlined("M-24 -62H24L88 10Q0 -10 -88 10Z", "#2f6b52", 7, INK),
        stroke("M-34 -30Q-52 -14 -62 -6", 5, "#7fc3a0"),
        size=size,
    )  # fmt: skip


def table(y: float, w: float, h: float, colours: tuple[str, str, str] = ("#8a4f2a", "#6b3a1e", "#a9683a")) -> str:  # fmt: skip
    """The edge of a wooden table, over what is behind it."""
    wood, dark, light = colours
    grain = "".join(
        stroke(f"M{x} {y + 30 + (x * 13) % 60}q60 {8 - (x % 5) * 4} 130 0", 4, dark)
        for x in range(-40, int(w) + 40, 190)
    )
    return (
        outlined(f"M-30 {y}H{w + 30}V{y + h}H-30Z", wood, 9, INK)
        + flat(f"M-30 {y + 5}H{w + 30}V{y + 17}H-30Z", light)
        + grain
    )


def photo(x: float, y: float, w: float, inside: str, turn: float = 0) -> str:
    """A photo in a frame on the wall, with the score under it. `inside` is in a square of 200."""
    return put(
        x, y,
        box(-112, -112, 224, 276, "#c79a4a", 8, 6, INK),
        box(-92, -92, 184, 184, "#e9ddc3", 6, 0, INK),
        '<clipPath id="photo"><path d="M-90 -90H90V90H-90Z"/></clipPath>',
        f'<g clip-path="url(#photo)">{inside}</g>',
        flat("M-90 -90H-20L-70 90H-90Z", "#ffffff").replace("<path", '<path opacity="0.16"'),
        box(-62, 106, 124, 44, "#f3e4c6", 5, 4, INK),
        score(-50, 113, 0.62, INK),
        turn=turn, size=w / 224,
    )  # fmt: skip


__all__ = [
    "C", "DIGITS", "Draw", "INK", "PAGE", "Panel", "boom", "box", "brush", "card", "curve", "disc", "dots", "ellipse",
    "flat", "glow", "lamp", "n", "outlined", "photo", "poly", "put", "rays", "rect", "score", "speed", "stroke", "table",
]  # fmt: skip


# --- Light, weather and lettering ---------------------------------------------------------------


def grade(colour: str, strong: float = 1) -> str:
    """The light of a scene, over everything in it: what is white takes this colour."""
    return f'<rect x="-20" y="-20" width="940" height="1640" fill="{colour}" opacity="{strong}" style="mix-blend-mode:multiply"/>'


def shine(name: str, x: float, y: float, r: float, colour: str, strong: float = 0.7) -> str:
    """Light over what is already drawn."""
    return f'<g style="mix-blend-mode:screen">{glow(name, x, y, r, colour, strong)}</g>'


def dim(name: str, x: float, y: float, r: float, colour: str = "#1a0d16", strong: float = 0.75) -> str:  # fmt: skip
    """Shadow all around a point: what matters is in the middle of the light."""
    return (
        f'<radialGradient id="{name}" gradientUnits="userSpaceOnUse" cx="{n(x)}" cy="{n(y)}" r="{n(r)}">'
        f'<stop offset="0.45" stop-color="{colour}" stop-opacity="0"/><stop offset="1" stop-color="{colour}" stop-opacity="{strong}"/></radialGradient>'
        f'<rect x="-20" y="-20" width="940" height="1640" fill="url(#{name})"/>'
    )


def rain(w: float, h: float, count: int = 70, seed: int = 2, colour: str = "#bcd3f2") -> str:
    draw = random.Random(seed)  # noqa: S311
    thin, thick = [], []
    for i in range(count):
        x, y, long = draw.uniform(-20, w + 60), draw.uniform(-40, h), draw.uniform(26, 74)
        (thick if i % 4 == 0 else thin).append(f"M{n(x)} {n(y)}l{n(-long * 0.22)} {n(long)}")
    return f'<g opacity="0.7">{stroke("".join(thin), 2.4, colour)}{stroke("".join(thick), 4.4, colour)}</g>'


LETTERS = {
    "T": (62, "M4 6H58M31 6V74"), "R": (58, "M8 74V6H30C56 6 56 40 30 40H8M30 40L54 74"),
    "U": (60, "M6 6V48C6 82 54 82 54 48V6"), "C": (58, "M54 18C44 0 6 0 6 40C6 80 44 80 54 62"),
    "O": (66, "M33 5C70 5 70 75 33 75C-4 75 -4 5 33 5Z"), "Q": (68, "M33 5C70 5 70 75 33 75C-4 75 -4 5 33 5ZM42 56L64 80"),
    "I": (18, "M9 6V74"), "E": (50, "M46 6H8V74H46M8 40H40"), "¡": (18, "M9 6V8M9 32V74"), "!": (18, "M9 6V48M9 72V74"),
}  # fmt: skip


def shout(word: str, x: float, y: float, size: float, fill: str = "#fff4e2", deep: str = "#c8322b", turn: float = -6, arc: float = 0) -> str:  # fmt: skip
    """A canto, lettered by hand, its middle at x, y. Cantos are the same in every language."""
    gap = 30
    wide = sum(LETTERS[c][0] + gap for c in word) - gap
    at, spots = -wide / 2, []
    for i, c in enumerate(word):
        t = (at + LETTERS[c][0] / 2) / (wide / 2)
        lift = arc * t * t + (5 if i % 2 else -5)
        spots.append((c, at, lift, t * arc * 0.35 + (2 if i % 2 else -2)))
        at += LETTERS[c][0] + gap

    def layer(width: float, colour: str, dx: float = 0, dy: float = 0) -> str:
        return "".join(
            f'<g transform="translate({n(a + dx)} {n(b - 40 + dy)}) rotate({n(r)} 30 40)">{stroke(LETTERS[c][1], width, colour)}</g>'
            for c, a, b, r in spots
        )

    return put(
        x, y,
        layer(47, INK, 7, 9), layer(47, INK), layer(33, deep, 6, 8), layer(33, deep), layer(21, fill),
        turn=turn, size=size,
    )  # fmt: skip


__all__ += ["dim", "grade", "rain", "shine", "shout"]
