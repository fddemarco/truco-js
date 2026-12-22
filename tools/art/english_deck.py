# /// script
# requires-python = ">=3.12"
# dependencies = ["fonttools>=4.55"]
# ///
"""Draw the English deck (docs/art-prompts.md §2.7): 52 cards, two jokers and a back, all vector.

It is drawn to sit beside the Spanish deck: the same 800×1200 card, paper, frame, ink line and
palette, and court figures with the same faces. Everything is code, so a change here redraws
every card alike.

    uv run tools/art/english_deck.py            # writes assets/cards/english/*.svg
    cd frontend && pnpm import-art --partial    # renders them to static/cards/english/*.webp

The index letters are outlines taken from Liberation Serif Bold (the font of the Spanish
cards' numerals), so the SVGs need no font to render. `--font` says where it is.

What the courts carry follows the traditional English pattern, as games name wild cards by it:
the king of hearts holds his sword behind his head and has no moustache, the king of diamonds
has the axe, and the one-eyed cards (that king and the jacks of spades and hearts) wink.
"""

import argparse
import math
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
CARDS = ROOT / "assets" / "cards"
OUT = CARDS / "english"
FONT = Path("/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf")

INK = "#2b1d14"
BLACK = "#2a2320"
RED = "#b3261e"
DARK_RED = "#8f1d17"
BLUE = "#1f4e8c"
NAVY = "#17355f"
GREEN = "#2e6b30"
GOLD = "#e0b43a"
DARK_GOLD = "#c9961a"
CREAM = "#fbf7ee"
ERMINE = "#fffaf0"
SKIN = "#f2c9a0"
STEEL = "#c3cfdb"
WOOD = "#6b4226"
LEAF = "#79b25e"

SUITS = ("spades", "hearts", "diamonds", "clubs")
RANKS = {1: "A", 11: "J", 12: "Q", 13: "K"} | {n: str(n) for n in range(2, 11)}
SUIT_COLOR = {"spades": BLACK, "hearts": RED, "diamonds": RED, "clubs": BLACK}


# --- drawing helpers --------------------------------------------------------------------------


def path(d: str, fill: str = "none", width: float = 5, stroke: str = INK, extra: str = "") -> str:
    return (
        f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{width}" '
        f'stroke-linejoin="round" stroke-linecap="round" {extra}/>'
    )


def circle(x: float, y: float, r: float, fill: str, width: float = 3) -> str:
    return (
        f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{fill}" stroke="{INK}" '
        f'stroke-width="{width}"/>'
    )


def ellipse(x: float, y: float, rx: float, ry: float, fill: str, turn: float = 0) -> str:
    return (
        f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx}" ry="{ry}" fill="{fill}" stroke="{INK}" '
        f'stroke-width="3.5" transform="rotate({turn:.1f},{x:.1f},{y:.1f})"/>'
    )


def limb(d: str, color: str, width: float) -> str:
    """A thick stroke with an ink outline: the deck's way to draw arms."""
    return path(d, width=width + 10) + path(d, width=width, stroke=color)


def at(x: float, y: float, body: str, turn: float = 0, scale: float = 1) -> str:
    return f'<g transform="translate({x:.1f},{y:.1f}) rotate({turn:g}) scale({scale:g})">{body}</g>'


def both_ways(body: str) -> str:
    """`body` (in card coordinates) and its half-turn: every English card reads both ways up."""
    return f'{body}\n<g transform="rotate(180,400,600)">{body}</g>'


def polygon_star(points: int, outer: float, inner: float) -> str:
    pts = []
    for i in range(points * 2):
        a = -math.pi / 2 + i * math.pi / points
        r = inner if i % 2 else outer
        pts.append(f"{r * math.cos(a):.1f},{r * math.sin(a):.1f}")
    return "M" + " L".join(pts) + " Z"


# --- pips ---------------------------------------------------------------------------------------

# Each suit in a box about 100 tall, centred on (0, 0).
STEM = "M0,8 C-1,30 -8,43 -22,50 L22,50 C8,43 1,30 0,8 Z"
PIPS = {
    "hearts": [
        (
            "M0,50 C-13,30 -50,10 -50,-19 C-50,-38 -37,-48 -25,-48 C-12,-48 -3,-40 0,-27 "
            "C3,-40 12,-48 25,-48 C37,-48 50,-38 50,-19 C50,10 13,30 0,50 Z"
        )
    ],
    "diamonds": [
        "M0,-54 C10,-32 24,-14 41,0 C24,14 10,32 0,54 C-10,32 -24,14 -41,0 C-24,-14 -10,-32 0,-54 Z"
    ],
    "spades": [
        STEM,
        (
            "M0,-52 C12,-31 49,-12 49,14 C49,31 37,38 26,38 C14,38 5,31 0,20 "
            "C-5,31 -14,38 -26,38 C-37,38 -49,31 -49,14 C-49,-12 -12,-31 0,-52 Z"
        ),
    ],
    "clubs": [
        STEM,
        "M-10,-8 a24,24 0 1 1 20,0 L8,-1 a24,24 0 1 1 -4,20 L-4,19 a24,24 0 1 1 -4,-20 Z",
    ],
}
# Where the light falls on each, as on the Spanish deck's coins and goblets.
SHINE = {
    "hearts": "M-38,-20 C-38,-30 -32,-36 -24,-37",
    "diamonds": "M-24,-3 C-14,-12 -8,-21 -3,-31",
    "spades": "M-37,13 C-36,2 -22,-9 -11,-22",
    "clubs": "M-13,-30 C-12,-37 -7,-41 0,-42",
}


def pip(suit: str, x: float, y: float, size: float, *, turn: float = 0, shadow: bool = True) -> str:
    s = size / 100
    color = SUIT_COLOR[suit]
    shapes = "".join(f'<path d="{d}"/>' for d in PIPS[suit])
    line = min(3.4, 3.2 / s)  # an even ink line at every size, never thicker than the pip bears
    out = ""
    if shadow:
        # The shadow falls the same way on every pip, whichever way up it is.
        dx, dy = (-4, -6) if turn == 180 else (4, 6)
        out += f'<g transform="translate({dx},{dy})" fill="{INK}" opacity="0.14">{shapes}</g>'
    out += f'<g fill="{INK}" stroke="{INK}" stroke-width="{line * 2:.2f}" stroke-linejoin="round">{shapes}</g>'
    out += f'<g fill="{color}">{shapes}</g>'
    out += (
        f'<path d="{SHINE[suit]}" fill="none" stroke="#fff" stroke-width="5" '
        f'stroke-linecap="round" opacity="0.4"/>'
    )
    return at(x, y, out, turn, round(s, 4))


# Where the pips go: columns at -1, 0, 1 and rows from -1 (top) to 1.
THIRD = 1 / 3
CORNERS = [(-1, -1), (1, -1), (-1, 1), (1, 1)]
SIX = [*CORNERS, (-1, 0), (1, 0)]
EIGHT = [*CORNERS, (-1, -THIRD), (1, -THIRD), (-1, THIRD), (1, THIRD)]
LAYOUT: dict[int, list[tuple[float, float]]] = {
    2: [(0, -1), (0, 1)],
    3: [(0, -1), (0, 0), (0, 1)],
    4: CORNERS,
    5: [*CORNERS, (0, 0)],
    6: SIX,
    7: [*SIX, (0, -0.5)],
    8: [*SIX, (0, -0.5), (0, 0.5)],
    9: [*EIGHT, (0, 0)],
    10: [*EIGHT, (0, -2 * THIRD), (0, 2 * THIRD)],
}
COLUMN, ROW, PIP = 134, 396, 130


def number_card(n: int, suit: str) -> str:
    return "\n".join(
        pip(suit, 400 + cx * COLUMN, 600 + cy * ROW, PIP, turn=180 if cy > 0 else 0)
        for cx, cy in LAYOUT[n]
    )


# --- the card: paper, frame, index ----------------------------------------------------------------


def paper() -> str:
    """The Spanish deck's defs and paper, from one of its cards."""
    text = (CARDS / "oros_10.svg").read_text()
    return text[: text.index('<rect x="44"')]


def frame(color: str) -> str:
    studs = "".join(
        circle(x, y, 4.5, GOLD, 1.4) for x, y in ((70, 70), (730, 70), (730, 1130), (70, 1130))
    )
    return (
        f'<rect x="44" y="44" width="712" height="1112" rx="20" fill="none" stroke="{color}" '
        f'stroke-width="4"/>\n<rect x="54" y="54" width="692" height="1092" rx="20" fill="none" '
        f'stroke="{INK}" stroke-width="1.6"/>\n{studs}\n'
    )


class Letters:
    """Index letters as outlines."""

    def __init__(self, font: Path) -> None:
        self.font = TTFont(font)
        self.glyphs = self.font.getGlyphSet()
        self.cmap = self.font.getBestCmap()
        self.units = self.font["head"].unitsPerEm

    def draw(self, text: str, cx: float, base: float, size: float, color: str) -> str:
        """`text` centred on `cx`, standing on `base`; narrowed to fit the index column."""
        k = size / self.units
        tight = -0.05 * self.units if len(text) > 1 else 0
        x, parts = 0.0, []
        for ch in text:
            glyph = self.glyphs[self.cmap[ord(ch)]]
            pen = SVGPathPen(self.glyphs, ntos=lambda v: f"{v:g}")
            glyph.draw(pen)
            parts.append(f'<path d="{pen.getCommands()}" transform="translate({x:g},0)"/>')
            x += glyph.width + tight
        width = (x - tight) * k
        squeeze = min(1, INDEX_WIDTH / width)
        return (
            f'<g transform="translate({cx - width * squeeze / 2:.1f},{base}) '
            f'scale({k * squeeze:.5f},{-k:.5f})" fill="{color}" stroke="{INK}" '
            f'stroke-width="{2.4 / k:.0f}" paint-order="stroke" stroke-linejoin="round">'
            f"{''.join(parts)}</g>"
        )


INDEX_X, INDEX_WIDTH = 122, 100


def index(letters: Letters, rank: str, suit: str) -> str:
    return letters.draw(rank, INDEX_X, 182, 142, SUIT_COLOR[suit]) + pip(
        suit, INDEX_X, 240, 74, shadow=False
    )


def card(color: str, corner: str, body: str) -> str:
    return (
        paper()
        + frame(color)
        + body
        + "\n"
        + both_ways(corner)
        + f'\n<rect x="2.5" y="2.5" width="795" height="1195" rx="37" fill="none" '
        f'stroke="{INK}" stroke-width="5"/>\n</svg>\n'
    )


# --- aces -------------------------------------------------------------------------------------------


def sparkle(x: float, y: float, r: float) -> str:
    return at(x, y, path(polygon_star(4, r, r * 0.32), GOLD, 3))


def laurel(reach: float, height: float) -> str:
    """Two branches rising round the pip, as on the Spanish aces."""
    side = ""
    start, end, leaves = 83, -28, 10  # degrees round the ellipse, from the bottom up
    spine = [
        (reach * math.cos(math.radians(a)), height * math.sin(math.radians(a)))
        for a in range(start, end - 1, -4)
    ]
    side += path("M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in spine), width=6, stroke=INK)
    side += path("M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in spine), width=2.4, stroke=LEAF)
    for i in range(leaves):
        a = math.radians(start - 6 + (end - start) * i / (leaves - 1))
        x, y = reach * math.cos(a), height * math.sin(a)
        # The direction of growth, and a leaf leaning to each side of it.
        grow = math.degrees(math.atan2(-height * math.cos(a), reach * math.sin(a)))
        for lean in (-38, 38):
            t = math.radians(grow + lean)
            side += ellipse(x + 24 * math.cos(t), y + 24 * math.sin(t), 24, 10, LEAF, grow + lean)
    return side + f'<g transform="scale(-1,1)">{side}</g>'


def ace(suit: str) -> str:
    great = suit == "spades"  # by tradition the ornate one
    size = 440 if great else 350
    out = at(400, 612, laurel(286 if great else 252, 318 if great else 272))
    out += pip(suit, 400, 600, size)
    if great:
        # Gold filigree inside the spade: its own outline again, scrolls and a small heart of gold.
        s = size / 100
        inner = "".join(
            [
                (
                    f'<path d="{PIPS[suit][1]}" fill="none" stroke="{GOLD}" stroke-width="1.6" '
                    f'transform="translate(0,-0.5) scale(0.84)"/>'
                ),
                (
                    f'<g fill="none" stroke="{GOLD}" stroke-width="1.5" stroke-linecap="round">'
                    '<path d="M0,-30 C-3,-18 -20,-10 -25,3 C-29,14 -16,20 -12,11 C-10,5 -17,3 -18,8"/>'
                    '<path d="M0,-30 C3,-18 20,-10 25,3 C29,14 16,20 12,11 C10,5 17,3 18,8"/>'
                    '<path d="M-33,12 C-34,22 -26,27 -20,24 M33,12 C34,22 26,27 20,24"/></g>'
                ),
                f'<path d="M0,-17 L7,-3 L0,11 L-7,-3 Z" fill="{RED}" stroke="{GOLD}" stroke-width="1.6"/>',
                *(
                    f'<circle cx="{x}" cy="{y}" r="1.7" fill="{GOLD}"/>'
                    for x, y in ((0, -35), (0, 17), (-11, -4), (11, -4), (-26, 17), (26, 17))
                ),
            ]
        )
        out += at(400, 600, inner, scale=s)
    top = 600 - size * 0.54
    out += sparkle(400, top - 62, 30) + sparkle(308, top - 12, 22) + sparkle(492, top - 12, 22)
    return out


# --- courts ------------------------------------------------------------------------------------------
#
# A court is half a figure, drawn once and turned: local coordinates have (0, 0) at the card's
# centre and the panel's top edge at -PANEL_H. A slanted sash hides the join.

PANEL_W, PANEL_H, SLANT = 214, 500, 34


@dataclass(frozen=True)
class Look:
    main: str
    accent: str
    hair: str
    beard: str = ""


# The clothes take the colour of the Spanish suit each English one comes from.
WARDROBE = {
    "spades": (BLUE, RED),
    "hearts": (RED, BLUE),
    "diamonds": (DARK_GOLD, RED),
    "clubs": (GREEN, RED),
}
HAIR = {
    (13, "spades"): "#4a3324",
    (13, "hearts"): "#a8562a",
    (13, "diamonds"): "#c98f3c",
    (13, "clubs"): "#b9b2a6",
    (12, "spades"): "#3b2a22",
    (12, "hearts"): "#d6a548",
    (12, "diamonds"): "#a34a24",
    (12, "clubs"): "#6b4226",
    (11, "spades"): "#6b4226",
    (11, "hearts"): "#d6a548",
    (11, "diamonds"): "#8a4a26",
    (11, "clubs"): "#3b2a22",
}
WINKS = {(13, "diamonds"), (11, "spades"), (11, "hearts")}


def spots(points: list[tuple[float, float]]) -> str:
    return "".join(f'<path d="M{x},{y} l-5,15 l5,-4 l5,4 Z" fill="{INK}"/>' for x, y in points)


def face(*, wink: bool, smile: bool, lashes: bool = False) -> str:
    """The Spanish deck's face, on a head of radius 58 at (0, 0)."""
    out = '<circle cx="-20" cy="2" r="5.8" fill="#2b1d14"/><circle cx="-18.5" cy="0" r="1.9" fill="#fff"/>'
    if wink:
        out += path("M11,3 q9,-8 18,0", width=4)
    else:
        out += '<circle cx="20" cy="2" r="5.8" fill="#2b1d14"/><circle cx="21.5" cy="0" r="1.9" fill="#fff"/>'
    out += path("M-31,-14 q11,-8 21,-2 M10,-16 q10,-6 21,2", width=3.5)
    if lashes:
        out += path("M-26,-1 l-7,-4 M-25,4 l-7,1", width=2.6)
        if not wink:
            out += path("M26,-1 l7,-4 M25,4 l7,1", width=2.6)
    out += path("M-2,8 q6,10 -2,14", width=3)
    out += (
        '<g fill="#e8866f" opacity="0.45"><circle cx="-34" cy="21" r="10"/>'
        '<circle cx="34" cy="21" r="10"/></g>'
    )
    if lashes:
        out += path("M-12,33 Q-5,28 0,31 Q5,28 12,33 Q0,44 -12,33 Z", RED, 2.4)
    elif smile:
        out += path("M-14,31 q14,12 28,0", width=3.5)
    return out


def head() -> str:
    return circle(0, 0, 58, SKIN, 5)


def king_head(suit: str, hair: str) -> str:
    clean = suit == "hearts"
    out = path(
        "M-56,-22 C-86,10 -84,58 -66,84 C-58,94 -44,88 -42,74 L42,74 C44,88 58,94 66,84 "
        "C84,58 86,10 56,-22 Z",
        hair,
    )
    out += path("M-68,22 q-6,24 4,44 M68,22 q6,24 -4,44", width=2.5, extra='opacity="0.4"')
    out += head()
    out += path(
        "M-58,6 C-66,-44 -40,-58 0,-58 C40,-58 66,-44 58,6 C50,-20 40,-30 0,-32 "
        "C-40,-30 -50,-20 -58,6 Z",
        hair,
    )
    out += face(wink=(13, suit) in WINKS, smile=clean)
    # Under the cheeks: the king of hearts has a beard and no moustache.
    out += path(
        "M-55,14 C-56,74 -34,112 0,122 C34,112 56,74 55,14 C46,38 34,50 20,52 "
        "C10,46 -10,46 -20,52 C-34,50 -46,38 -55,14 Z"
        if clean
        else "M-55,12 C-55,82 -32,118 0,128 C32,118 55,82 55,12 C42,40 22,50 0,50 "
        "C-22,50 -42,40 -55,12 Z",
        hair,
    )
    out += path(
        "M-26,104 q8,-22 5,-42 M0,118 l0,-48 M26,104 q-8,-22 -5,-42",
        width=2.5,
        extra='opacity="0.4"',
    )
    if not clean:
        out += path(
            "M0,34 C-12,26 -34,28 -44,44 C-28,40 -13,45 0,40 C13,45 28,40 44,44 "
            "C34,28 12,26 0,34 Z",
            hair,
            3.5,
        )
        out += path("M-9,52 q9,6 18,0", width=3)
    # Crown.
    out += path(
        "M-64,-34 L-68,-104 L-38,-74 L-22,-122 L0,-80 L22,-122 L38,-74 L68,-104 L64,-34 Z", GOLD
    )
    out += f'<rect x="-66" y="-58" width="132" height="26" rx="5" fill="{DARK_GOLD}" stroke="{INK}" stroke-width="4"/>'
    out += "".join(
        circle(x, y, 7.5, GOLD) for x, y in ((-68, -108), (-22, -127), (22, -127), (68, -108))
    )
    out += (
        circle(-36, -45, 6.5, RED, 2.5)
        + circle(0, -45, 7.5, BLUE, 2.5)
        + circle(36, -45, 6.5, GREEN, 2.5)
    )
    return out


def queen_head(suit: str, hair: str) -> str:
    out = path(
        "M0,-62 C-66,-62 -84,-14 -80,34 C-78,70 -98,86 -90,112 C-78,132 -48,124 -40,100 "
        "L40,100 C48,124 78,132 90,112 C98,86 78,70 80,34 C84,-14 66,-62 0,-62 Z",
        hair,
    )
    out += path(
        "M-68,30 q-4,38 -8,70 M68,30 q4,38 8,70 M-56,60 q0,24 -6,48 M56,60 q0,24 6,48",
        width=2.5,
        extra='opacity="0.4"',
    )
    out += f'<rect x="-19" y="46" width="38" height="50" fill="{SKIN}" stroke="{INK}" stroke-width="5"/>'
    out += head()
    out += face(wink=False, smile=False, lashes=True)
    # Hair parted in the middle, falling over the temples.
    out += path(
        "M0,-46 C-22,-26 -50,-18 -54,22 C-72,-20 -52,-64 0,-64 C52,-64 72,-20 54,22 "
        "C50,-18 22,-26 0,-46 Z",
        hair,
    )
    out += circle(-60, 34, 6.5, GOLD) + circle(60, 34, 6.5, GOLD)
    # A lower, rounder crown than the kings'.
    out += path(
        "M-54,-46 C-62,-66 -60,-80 -56,-90 Q-40,-86 -32,-70 Q-24,-100 0,-112 "
        "Q24,-100 32,-70 Q40,-86 56,-90 C60,-80 62,-66 54,-46 Q0,-66 -54,-46 Z",
        GOLD,
    )
    out += circle(-57, -94, 7, ERMINE) + circle(0, -117, 8, ERMINE) + circle(57, -94, 7, ERMINE)
    out += path("M0,-92 l9,12 l-9,12 l-9,-12 Z", WARDROBE[suit][1], 2.5)
    return out


def jack_head(suit: str, hair: str, hat: str) -> str:
    out = path(
        "M-54,-30 C-80,0 -78,44 -72,66 C-62,78 -40,76 -34,60 L34,60 C40,76 62,78 72,66 "
        "C78,44 80,0 54,-30 Z",
        hair,
    )
    out += f'<rect x="-19" y="46" width="38" height="50" fill="{SKIN}" stroke="{INK}" stroke-width="5"/>'
    out += head()
    out += face(wink=(11, suit) in WINKS, smile=True)
    out += path(
        "M-60,28 C-68,-30 -46,-54 0,-54 C46,-54 68,-30 60,28 C52,4 50,-12 40,-26 "
        "C14,-20 -14,-20 -40,-26 C-50,-12 -52,4 -60,28 Z",
        hair,
    )
    # Beret and feather.
    out += path("M36,-66 C62,-92 80,-112 108,-126 C100,-96 78,-68 46,-50 Z", ERMINE, 4)
    out += path("M42,-58 C64,-78 82,-98 100,-118", width=2.5)
    out += path("M-58,-54 C-62,-104 50,-116 60,-62 Z", hat)
    out += f'<ellipse cx="0" cy="-46" rx="76" ry="21" fill="{hat}" stroke="{INK}" stroke-width="5" transform="rotate(-5,0,-46)"/>'
    out += path("M-58,-42 Q0,-32 58,-52", width=5, stroke=GOLD)
    out += circle(42, -56, 9, GOLD)
    return out


# What they carry: the grip at (0, 0), the thing itself going up.


def sword(length: float = 250) -> str:
    top = -length
    out = path(f"M-15,-18 L-15,{top + 34} L0,{top} L15,{top + 34} L15,-18 Z", STEEL)
    out += path(f"M-7,-24 L-7,{top + 40}", stroke="#ffffff", width=4, extra='opacity="0.8"')
    out += path(f"M0,-20 L0,{top + 40}", width=2, extra='opacity="0.5"')
    out += path("M-46,-24 Q0,-12 46,-24 L46,-10 Q0,2 -46,-10 Z", GOLD, 4)
    out += circle(-47, -17, 9, GOLD) + circle(47, -17, 9, GOLD)
    out += f'<rect x="-9" y="-6" width="18" height="52" rx="5" fill="{WOOD}" stroke="{INK}" stroke-width="4"/>'
    return out + circle(0, 54, 13, GOLD, 4)


def axe() -> str:
    out = limb("M0,70 L0,-262", WOOD, 13)
    out += path(
        "M8,-246 C34,-250 52,-262 62,-278 C76,-236 76,-196 62,-152 C52,-168 34,-180 8,-184 Z", STEEL
    )
    out += path(
        "M56,-258 C64,-230 64,-200 56,-172", stroke="#ffffff", width=4, extra='opacity="0.8"'
    )
    out += path("M-8,-236 L-36,-226 L-36,-204 L-8,-194 Z", STEEL)
    out += f'<rect x="-13" y="-252" width="26" height="74" rx="5" fill="{GOLD}" stroke="{INK}" stroke-width="4"/>'
    return out + circle(0, -276, 11, GOLD, 4)


def halberd() -> str:
    out = limb("M0,90 L0,-240", WOOD, 12)
    out += path("M0,-318 L15,-262 L0,-236 L-15,-262 Z", STEEL)
    out += path(
        "M8,-238 C28,-240 44,-250 50,-262 C60,-232 60,-206 50,-178 C40,-190 26,-196 8,-198 Z", STEEL
    )
    out += path("M-8,-232 C-22,-230 -34,-222 -42,-208 C-34,-206 -20,-204 -8,-206 Z", STEEL)
    out += f'<rect x="-12" y="-244" width="24" height="54" rx="5" fill="{GOLD}" stroke="{INK}" stroke-width="4"/>'
    return out + path(
        "M0,-186 C-18,-166 -10,-150 -16,-132 M0,-186 C12,-166 6,-150 10,-134", stroke=RED, width=7
    )


def sceptre() -> str:
    out = limb("M0,76 L0,-190", GOLD, 11)
    out += circle(0, -178, 13, DARK_GOLD, 4)
    out += path(
        "M0,-262 C22,-246 32,-226 28,-206 C18,-196 8,-194 0,-194 C-8,-194 -18,-196 -28,-206 "
        "C-32,-226 -22,-246 0,-262 Z",
        GOLD,
    )
    out += path("M0,-246 l10,18 l-10,18 l-10,-18 Z", RED, 3)
    return out + circle(0, -268, 9, ERMINE)


def orb() -> str:
    """Resting on the palm at (0, 0)."""
    out = path(
        "M-8,-92 L-8,-108 L-24,-108 L-24,-124 L-8,-124 L-8,-142 L8,-142 L8,-124 L24,-124 "
        "L24,-108 L8,-108 L8,-92 Z",
        GOLD,
        4,
    )
    out += circle(0, -46, 47, BLUE, 5)
    out += path(
        "M-34,-58 C-30,-72 -22,-79 -12,-82", stroke="#ffffff", width=5, extra='opacity="0.5"'
    )
    out += path("M-46,-52 Q0,-36 46,-52 L45,-36 Q0,-20 -45,-36 Z", GOLD, 3.5)
    out += path("M-7,-92 L7,-92 L7,-46 L-7,-46 Z", GOLD, 3.5)
    return out + circle(0, -36, 7, RED, 2.5)


def stem(leaves: str) -> str:
    return limb("M0,50 C6,0 -6,-60 0,-130", LEAF, 6) + path(leaves, LEAF, 3.5)


FLOWER_LEAVES = (
    "M0,-40 C20,-44 42,-62 46,-86 C22,-84 4,-68 0,-40 Z "
    "M-2,-66 C-20,-68 -38,-84 -42,-104 C-20,-104 -6,-90 -2,-66 Z"
)


def rose() -> str:
    out = stem(FLOWER_LEAVES)
    out += "".join(
        ellipse(
            31 * math.cos(math.radians(a)),
            -164 + 31 * math.sin(math.radians(a)),
            27,
            23,
            RED,
            a + 90,
        )
        for a in range(-90, 270, 60)
    )
    out += circle(0, -164, 27, RED, 3.5)
    return out + path(
        "M-14,-162 C-14,-182 16,-182 16,-164 C16,-148 -6,-148 -6,-162 C-6,-170 6,-170 7,-163",
        width=3,
    )


def tulip() -> str:
    out = stem(FLOWER_LEAVES)
    out += path(
        "M-32,-196 C-14,-190 -8,-176 0,-160 C8,-176 14,-190 32,-196 C44,-160 30,-126 0,-124 "
        "C-30,-126 -44,-160 -32,-196 Z",
        RED,
    )
    return out + path("M0,-212 C18,-190 20,-152 0,-128 C-20,-152 -18,-190 0,-212 Z", "#cf4a35", 4)


def daisy() -> str:
    out = stem(FLOWER_LEAVES)
    out += "".join(
        ellipse(
            32 * math.cos(math.radians(a)), -160 + 32 * math.sin(math.radians(a)), 23, 11, ERMINE, a
        )
        for a in range(0, 360, 36)
    )
    return out + circle(0, -160, 18, GOLD, 4)


def oak_leaf() -> str:
    out = limb("M0,44 C4,10 0,-20 0,-60", WOOD, 6)
    out += path(
        "M0,-52 C-30,-50 -44,-66 -36,-82 C-56,-90 -56,-114 -38,-120 C-52,-138 -42,-158 -24,-156 "
        "C-26,-178 -12,-192 0,-204 C12,-192 26,-178 24,-156 C42,-158 52,-138 38,-120 "
        "C56,-114 56,-90 36,-82 C44,-66 30,-50 0,-52 Z",
        LEAF,
    )
    return out + path(
        "M0,-56 L0,-184 M0,-84 l-22,-14 M0,-84 l22,-14 M0,-118 l-22,-14 M0,-118 l22,-14 "
        "M0,-148 l-12,-10 M0,-148 l12,-10",
        width=2.6,
    )


def hourglass() -> str:
    out = path(
        "M-32,-150 C-32,-106 -6,-100 -6,-86 C-6,-72 -32,-66 -32,-22 L32,-22 "
        "C32,-66 6,-72 6,-86 C6,-100 32,-106 32,-150 Z",
        "#dfeaf0",
    )
    out += path("M-25,-122 C-20,-106 -5,-98 0,-88 C5,-98 20,-106 25,-122 Z", GOLD, 2.5)
    out += path("M-28,-26 C-22,-46 -8,-54 0,-58 C8,-54 22,-46 28,-26 Z", GOLD, 2.5)
    for y in (-164, -24):
        out += f'<rect x="-44" y="{y}" width="88" height="18" rx="6" fill="{WOOD}" stroke="{INK}" stroke-width="4"/>'
    return out + path("M-38,-146 L-38,-24 M38,-146 L38,-24", width=5)


def arrow() -> str:
    out = limb("M0,84 L0,-226", WOOD, 7)
    out += path("M0,-270 L22,-216 L0,-228 L-22,-216 Z", STEEL, 4)
    for y in (40, 58, 76):
        out += path(
            f"M0,{y} L-20,{y + 16} L-20,{y + 30} L0,{y + 14} L20,{y + 30} L20,{y + 16} Z", RED, 3
        )
    return out


CARRIED: dict[tuple[int, str], Callable[[], str]] = {
    (13, "spades"): sword,
    (13, "diamonds"): axe,
    (13, "clubs"): orb,
    (12, "spades"): sceptre,
    (12, "hearts"): rose,
    (12, "diamonds"): tulip,
    (12, "clubs"): daisy,
    (11, "spades"): hourglass,
    (11, "hearts"): oak_leaf,
    (11, "diamonds"): halberd,
    (11, "clubs"): arrow,
}

ROBE = (
    "M-62,-236 C-140,-226 -178,-196 -190,-130 L-206,60 L206,60 L190,-130 "
    "C178,-196 140,-226 62,-236 Z"
)
HEAD_Y, HEAD_SCALE = -318, 1.12


def king_body(main: str, accent: str) -> str:
    out = path(ROBE, accent)
    out += path(
        "M-60,-236 C-110,-226 -130,-200 -134,-150 L-146,60 L146,60 L134,-150 "
        "C130,-200 110,-226 60,-236 Z",
        main,
    )
    out += path("M-40,-220 L40,-220 L54,60 L-54,60 Z", ERMINE, 4)
    out += path("M-52,-200 L-66,60 M52,-200 L66,60", stroke=GOLD, width=8)
    return out + spots([(0, -138), (-22, -104), (22, -104), (0, -70), (-26, -36), (26, -36)])


def queen_body(main: str, accent: str) -> str:
    out = path(
        "M-62,-222 C-132,-214 -160,-190 -170,-130 L-190,60 L190,60 L170,-130 "
        "C160,-190 132,-214 62,-222 Z",
        main,
    )
    out += path("M-46,-222 C-44,-176 -22,-158 0,-158 C22,-158 44,-176 46,-222 Z", SKIN)
    out += path("M-50,-150 L50,-150 L30,60 L-30,60 Z", ERMINE, 4)
    out += path(
        "M-44,-128 L40,-96 M44,-128 L-40,-96 M-38,-92 L34,-60 M38,-92 L-34,-60 M-32,-56 L30,-24 "
        "M32,-56 L-30,-24",
        stroke=accent,
        width=5,
    )
    out += path("M-88,-214 C-76,-168 -44,-138 0,-138 C44,-138 76,-168 88,-214", width=24)
    out += path(
        "M-88,-214 C-76,-168 -44,-138 0,-138 C44,-138 76,-168 88,-214", stroke=GOLD, width=15
    )
    out += "".join(
        circle(x, y, 5, ERMINE, 2) for x, y in ((-30, -208), (-17, -199), (17, -199), (30, -208))
    )
    return out + circle(0, -194, 8, accent, 2.5)


def jack_body(main: str, accent: str) -> str:
    out = path(ROBE, main)
    out += path(
        "M-66,-232 L-20,-232 L-20,60 L-104,60 Z M66,-232 L20,-232 L20,60 L104,60 Z", accent, 4
    )
    out += path("M-43,-226 L-60,60 M43,-226 L60,60", stroke=GOLD, width=8)
    out += path("M-20,-232 L20,-232 L20,60 L-20,60 Z", main, 4)
    return out + "".join(circle(0, y, 7, GOLD, 2.5) for y in (-172, -132, -92, -52))


def collar(rank: int, accent: str) -> str:
    if rank == 13:
        out = path(
            "M-128,-216 Q0,-262 128,-216 Q138,-176 96,-164 Q0,-142 -96,-164 Q-138,-176 -128,-216 Z",
            ERMINE,
            4,
        )
        return out + spots([(-98, -206), (-56, -190), (56, -190), (98, -206)])
    if rank == 11:
        return path(
            "M0,-206 C-26,-186 -66,-182 -88,-200 C-84,-226 -54,-240 -20,-240 L20,-240 "
            "C54,-240 84,-226 88,-200 C66,-182 26,-186 0,-206 Z",
            ERMINE,
            4,
        )
    return ""


def court(rank: int, suit: str) -> str:
    main, accent = WARDROBE[suit]
    hair = HAIR[rank, suit]
    sleeve = {13: main, 12: accent, 11: main}[rank]
    hand = (142, -112)
    out = ""
    if (rank, suit) == (13, "hearts"):
        # The "suicide king": the blade goes behind the head.
        out += at(152, -236, sword(318), turn=-80)
        hand = (152, -236)
    out += {13: king_body, 12: queen_body, 11: jack_body}[rank](main, accent)
    heads = {
        13: lambda: king_head(suit, hair),
        12: lambda: queen_head(suit, hair),
        11: lambda: jack_head(suit, hair, accent),
    }
    top = at(0, HEAD_Y, heads[rank](), scale=HEAD_SCALE)
    # A king's beard falls over his collar; a jack's collar closes over his neck.
    out += collar(rank, accent) + top if rank == 13 else top + collar(rank, accent)
    # The near arm across the chest, then the one that carries.
    cuff = GOLD if rank != 13 else ERMINE
    out += limb("M-150,-172 L-172,-84 L-96,-72", sleeve, 44)
    out += limb("M-102,-73 L-92,-72", cuff, 48)
    out += circle(-68, -72, 21, SKIN, 5)
    if (rank, suit) == (13, "hearts"):
        out += limb("M150,-172 L184,-160 L162,-204", sleeve, 44)
        out += limb("M164,-200 L162,-204", cuff, 46)
        out += circle(*hand, 21, SKIN, 5)
        return out
    out += limb("M150,-172 L176,-78 L150,-88", sleeve, 44)
    out += limb("M150,-86 L148,-90", cuff, 46)
    item = CARRIED[rank, suit]()
    if item and CARRIED[rank, suit] in (orb, hourglass):
        # Resting on an open palm.
        return out + ellipse(hand[0], hand[1] - 2, 30, 17, SKIN) + at(hand[0], hand[1] - 12, item)
    # Blades stand straight, to stay inside the panel.
    out += at(*hand, item, turn=0 if CARRIED[rank, suit] in (axe, halberd) else 6)
    return out + ellipse(hand[0], hand[1], 25, 19, SKIN, 6)


def two_ended(half: str, wash: str, sash: str, badge: str) -> str:
    """A figure and its half-turn inside the panel, joined under a slanted sash."""
    clip = (
        f'<clipPath id="half"><path d="M-{PANEL_W},-{PANEL_H} L{PANEL_W},-{PANEL_H} '
        f'L{PANEL_W},-{SLANT} L-{PANEL_W},{SLANT} Z"/></clipPath>'
        f'<clipPath id="panel"><rect x="{-PANEL_W}" y="{-PANEL_H}" width="{2 * PANEL_W}" '
        f'height="{2 * PANEL_H}" rx="16"/></clipPath>'
    )
    end = f'<g clip-path="url(#half)">{half}</g>{badge}'
    angle = math.degrees(math.atan2(-SLANT, PANEL_W))
    long = PANEL_W + 20
    band = (
        f'<g transform="rotate({angle:.2f})"><rect x="{-long}" y="-25" width="{2 * long}" height="50" '
        f'fill="{GOLD}" stroke="{INK}" stroke-width="5"/>'
        f'<rect x="{-long}" y="-15" width="{2 * long}" height="30" fill="{sash}" stroke="{INK}" '
        'stroke-width="2.5"/>'
        + "".join(
            at(x, 0, path("M0,-10 L14,0 L0,10 L-14,0 Z", GOLD, 2.5)) for x in range(-200, 201, 40)
        )
        + "</g>"
    )
    box = f'x="{-PANEL_W}" y="{-PANEL_H}" width="{2 * PANEL_W}" height="{2 * PANEL_H}" rx="16"'
    return (
        f'<defs>{clip}</defs><g transform="translate(400,600)">'
        f'<g clip-path="url(#panel)"><rect {box} fill="{wash}" opacity="0.1"/>'
        f'{end}<g transform="rotate(180)">{end}</g>{band}</g>'
        f'<rect {box} fill="none" stroke="{INK}" stroke-width="5"/>'
        f'<rect {box} fill="none" stroke="{GOLD}" stroke-width="2"/></g>'
    )


def court_card(rank: int, suit: str) -> str:
    main, _ = WARDROBE[suit]
    return two_ended(court(rank, suit), main, main, pip(suit, -152, -430, 92))


# --- jokers ------------------------------------------------------------------------------------------


def joker_half(main: str, accent: str, hair: str) -> str:
    # Harlequin tunic: lozenges in two colours, clipped to the body.
    lozenges = "".join(
        path(f"M{x},{y - 44} L{x + 30},{y} L{x},{y + 44} L{x - 30},{y} Z", accent, 2.5)
        for y in range(-220, 100, 88)
        for x in range(-210, 230, 60)
    )
    out = f'<clipPath id="tunic"><path d="{ROBE}"/></clipPath>'
    out += path(ROBE, main) + f'<g clip-path="url(#tunic)">{lozenges}</g>' + path(ROBE)
    # The marotte: his own head on a stick.
    stick = limb("M0,76 L0,-100", GOLD, 9)
    puppet = path(
        "M-24,-172 C-40,-206 -60,-196 -58,-172 M24,-172 C40,-206 60,-196 58,-172", width=4
    )
    puppet += path("M-30,-172 C-34,-214 -62,-212 -60,-180 C-48,-194 -30,-186 -22,-160 Z", main, 4)
    puppet += path("M30,-172 C34,-214 62,-212 60,-180 C48,-194 30,-186 22,-160 Z", accent, 4)
    puppet += path("M-28,-172 C-22,-206 -10,-216 0,-232 C10,-216 22,-206 28,-172 Z", GOLD, 4)
    puppet += circle(0, -164, 26, SKIN, 4)
    puppet += '<circle cx="-9" cy="-166" r="3" fill="#2b1d14"/><circle cx="9" cy="-166" r="3" fill="#2b1d14"/>'
    puppet += path("M-10,-156 q10,10 20,0", width=2.6)
    puppet += path("M-26,-142 L-14,-122 L0,-136 L14,-122 L26,-142 Z", ERMINE, 3.5)
    puppet += (
        circle(-60, -176, 6, GOLD, 2.5)
        + circle(60, -176, 6, GOLD, 2.5)
        + circle(0, -234, 6, GOLD, 2.5)
    )

    hat = path(
        "M-58,-22 C-66,-78 -120,-92 -138,-36 C-140,-20 -134,-8 -128,2 C-116,-30 -92,-30 -70,2 Z",
        main,
    )
    hat += path(
        "M58,-22 C66,-78 120,-92 138,-36 C140,-20 134,-8 128,2 C116,-30 92,-30 70,2 Z", accent
    )
    hat += path("M-62,-14 C-60,-76 -30,-98 6,-144 C22,-104 60,-76 62,-14 Q0,-44 -62,-14 Z", GOLD)
    hat += path("M-66,-8 Q0,-42 66,-8 L64,-26 Q0,-60 -64,-26 Z", ERMINE, 4)
    hat += circle(-128, 8, 11, GOLD, 4) + circle(128, 8, 11, GOLD, 4) + circle(6, -148, 11, GOLD, 4)
    grin = path("M-26,26 Q0,34 26,26 Q18,52 0,52 Q-18,52 -26,26 Z", ERMINE, 3.5)
    grin += path("M-22,36 Q0,43 22,36", width=2)
    marks = "".join(
        path(f"M{x},-22 L{x + 5},-10 L{x},2 L{x - 5},-10 Z", main, 2) for x in (-20, 20)
    )
    eyes = (
        '<circle cx="-20" cy="4" r="5.8" fill="#2b1d14"/><circle cx="20" cy="4" r="5.8" fill="#2b1d14"/>'
        '<circle cx="-18.5" cy="2" r="1.9" fill="#fff"/><circle cx="21.5" cy="2" r="1.9" fill="#fff"/>'
    )
    cheeks = f'<g fill="{RED}" opacity="0.5"><circle cx="-36" cy="22" r="10"/><circle cx="36" cy="22" r="10"/></g>'
    hair_d = "M-56,-10 C-76,10 -74,40 -62,50 L-40,40 Z M56,-10 C76,10 74,40 62,50 L40,40 Z"
    figure = (
        path(hair_d, hair) + head() + marks + eyes + cheeks + circle(0, 14, 8, RED, 3) + grin + hat
    )

    ruff = "".join(
        ellipse(
            112 * math.cos(math.radians(a)),
            -226 + 34 * math.sin(math.radians(a)),
            27,
            20,
            ERMINE,
            a + 90,
        )
        for a in (180, 158, 136, 113, 90, 67, 44, 22, 0)
    )
    ruff += path("M-100,-236 Q0,-196 100,-236 Q60,-254 0,-254 Q-60,-254 -100,-236 Z", ERMINE, 4)
    out += ruff + at(0, HEAD_Y, figure, scale=HEAD_SCALE)
    out += limb("M-150,-172 L-172,-84 L-96,-72", accent, 44) + limb(
        "M-102,-73 L-92,-72", ERMINE, 48
    )
    out += circle(-68, -72, 21, SKIN, 5)
    out += limb("M150,-172 L176,-78 L150,-88", main, 44) + limb("M150,-86 L148,-90", ERMINE, 46)
    return (
        out
        + at(142, -112, stick + at(0, 44, puppet, scale=0.95))
        + ellipse(142, -112, 25, 19, SKIN, 6)
    )


def joker(name: str) -> str:
    red = name == "joker-red"
    main, accent, frame_color = (RED, GOLD, RED) if red else (BLACK, "#d8d2c4", BLACK)
    star = path(polygon_star(5, 44, 20), GOLD if red else BLACK, 4)
    badge = "".join(
        pip(s, x, y, 46)
        for s, (x, y) in zip(
            SUITS, ((-184, -462), (-184, -408), (184, -462), (184, -408)), strict=True
        )
    )
    body = two_ended(joker_half(main, accent, "#c98f3c" if red else "#8d8577"), main, main, badge)
    return card(frame_color, at(INDEX_X, 134, star), body)


# --- the back ----------------------------------------------------------------------------------------


def back() -> str:
    """A gold lattice of the four suits on navy, the same both ways up."""
    x0, y0, w, h = 58, 58, 684, 1084
    cw, ch = w / 6, h / 8
    lattice = ""
    # Whole and half steps, so that a lozenge's centre lies on the card's.
    for i in range(-8, 9):
        lattice += f"M{400 + i * cw - 5 * cw:.1f},{600 - 5 * ch:.1f} l{10 * cw:.1f},{10 * ch:.1f} "
        lattice += f"M{400 + i * cw + 5 * cw:.1f},{600 - 5 * ch:.1f} l{-10 * cw:.1f},{10 * ch:.1f} "
    cells = ""
    for row in range(-8, 1):
        for col in range(-6, 7):
            x, y = col * cw / 2, row * ch / 2
            if (row + col) % 2 == 0 or (row == 0 and col >= 0) or math.hypot(x, y) < 150:
                continue  # no cell there, the other half's, or under the rosette
            suit = SUITS[(col + 6 + (row + 8) * 3) // 2 % 4]
            shapes = "".join(f'<path d="{d}"/>' for d in PIPS[suit])
            cells += at(400 + x, 600 + y, shapes, scale=0.42)
    rosette = circle(0, 0, 118, CREAM, 5) + circle(0, 0, 104, NAVY, 3)
    rosette += path(polygon_star(8, 100, 44), GOLD, 4)
    rosette += path(polygon_star(8, 62, 30), RED, 3, extra='transform="rotate(22.5)"')
    rosette += circle(0, 0, 24, CREAM, 4) + circle(0, 0, 12, GOLD, 3)
    rosette += "".join(
        circle(82 * math.cos(math.radians(a)), 82 * math.sin(math.radians(a)), 6, CREAM, 2)
        for a in (22.5 + 45 * i for i in range(8))
    )
    box = f'x="{x0}" y="{y0}" width="{w}" height="{h}" rx="22"'
    inner = f'x="{x0 + 22}" y="{y0 + 22}" width="{w - 44}" height="{h - 44}" rx="12"'
    return (
        paper()
        + f'<defs><clipPath id="field"><rect {inner}/></clipPath></defs>'
        + f'<rect {box} fill="{RED}" stroke="{INK}" stroke-width="5"/>'
        + f'<rect x="{x0 + 11}" y="{y0 + 11}" width="{w - 22}" height="{h - 22}" rx="16" fill="none" '
        f'stroke="{GOLD}" stroke-width="5" stroke-dasharray="1 14" stroke-linecap="round"/>'
        + f'<rect {inner} fill="{NAVY}"/>'
        + f'<g clip-path="url(#field)"><path d="{lattice}" stroke="{GOLD}" stroke-width="4" fill="none"/>'
        + f'<g fill="{GOLD}">{both_ways(cells)}</g></g>'
        + f'<rect {inner} fill="none" stroke="{INK}" stroke-width="7"/>'
        + f'<rect {inner} fill="none" stroke="{GOLD}" stroke-width="3.5"/>'
        + at(400, 600, rosette)
        + f'\n<rect x="2.5" y="2.5" width="795" height="1195" rx="37" fill="none" stroke="{INK}" '
        'stroke-width="5"/>\n</svg>\n'
    )


def deck(letters: Letters) -> dict[str, str]:
    """Every card: file name (no extension) -> SVG."""
    cards = {}
    for suit in SUITS:
        for n, rank in RANKS.items():
            body = ace(suit) if n == 1 else number_card(n, suit) if n <= 10 else court_card(n, suit)
            cards[f"{suit}_{n:02}"] = card(SUIT_COLOR[suit], index(letters, rank, suit), body)
    return cards | {name: joker(name) for name in ("joker-red", "joker-black")} | {"back": back()}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--font", type=Path, default=FONT, help="Liberation Serif Bold (.ttf)")
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    cards = deck(Letters(args.font))
    for name, svg in cards.items():
        (OUT / f"{name}.svg").write_text(svg)
    print(f"wrote {len(cards)} cards to {OUT.relative_to(ROOT)}/")


if __name__ == "__main__":
    main()
