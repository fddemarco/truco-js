# /// script
# requires-python = ">=3.12"
# ///
"""Draw the two comodines (docs/art-prompts.md §2.4) as SVG cards in the deck's style.

The deck's paper, frame and ink come from an existing card (`assets/cards/oros_10.svg`), so the
comodines share its look: cream paper with its texture filters, the double frame, flat colours
with a dark ink outline. No corner numerals: a gold star in two corners tells a comodín apart at
the table's size.

- comodin-1: a grinning jester in red and gold harlequin, juggling the four suit symbols.
- comodin-2: a jester in blue and green harlequin doing a handstand, balancing a goblet on one
  foot.

    uv run tools/art/comodines.py        # writes assets/cards/comodin-{1,2}.svg

Then `cd frontend && pnpm import-art` renders them to `frontend/static/cards/`.
"""

import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CARDS = ROOT / "assets" / "cards"

INK = "#2b1d14"
SKIN = "#f2c9a0"
GOLD = "#e0b43a"
GOLD_DARK = "#c9961a"
RED, RED_DARK = "#b3261e", "#8f1d17"
BLUE, BLUE_DARK = "#1f4e8c", "#163a69"
GREEN, GREEN_DARK = "#2e6b30", "#1a421c"
BROWN = "#6b4226"
CHEEK = "#e8857a"


def header() -> str:
    """The deck's defs and paper, from a card that has the coin gradients."""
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


def star(cx: float, cy: float, r: float, fill: str = GOLD) -> str:
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        pts.append(f"{cx + rr * math.cos(a):.1f},{cy + rr * math.sin(a):.1f}")
    return (
        f'<polygon points="{" ".join(pts)}" fill="{fill}" stroke="{INK}" stroke-width="3" '
        'stroke-linejoin="round"/>'
    )


def corner_stars() -> str:
    one = star(108, 128, 38)
    return one + f'<g transform="rotate(180,400,600)">{one}</g>\n'


def limb(d: str, color: str, width: int) -> str:
    """An arm or a leg: a thick inked stroke."""
    return (
        f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{width + 10}" '
        'stroke-linecap="round" stroke-linejoin="round"/>'
        f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width}" '
        'stroke-linecap="round" stroke-linejoin="round"/>\n'
    )


def shape(d: str, fill: str, width: float = 5) -> str:
    return (
        f'<path d="{d}" fill="{fill}" stroke="{INK}" stroke-width="{width}" '
        'stroke-linejoin="round" stroke-linecap="round"/>\n'
    )


def bell(cx: float, cy: float, r: float = 13) -> str:
    return (
        f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{GOLD}" stroke="{INK}" stroke-width="3.5"/>'
        f'<path d="M{cx - r * 0.55},{cy + r * 0.2} L{cx + r * 0.55},{cy + r * 0.2}" '
        f'stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
        f'<circle cx="{cx - r * 0.35}" cy="{cy - r * 0.35}" r="{r * 0.25}" fill="#fff" '
        'opacity="0.7"/>\n'
    )


def harlequin(uid: str, outline: str, a: str, b: str, box: tuple[int, int, int, int]) -> str:
    """A tunic in diamonds of two colours, clipped to its outline."""
    x0, y0, x1, y1 = box
    diamonds = []
    # A checkerboard turned 45 degrees: rows of diamonds, every other row in the second colour.
    w, h = 44, 56  # one diamond's width and height
    for j, y in enumerate(range(y0 - h, y1 + h, h // 2)):
        if j % 2:
            continue
        for x in range(x0 - w, x1 + w, w):
            hw, hh = w / 2, h / 2
            diamonds.append(f"M{x},{y - hh} L{x + hw},{y} L{x},{y + hh} L{x - hw},{y} Z")
    return (
        f'<clipPath id="{uid}"><path d="{outline}"/></clipPath>'
        f'<path d="{outline}" fill="{a}"/>'
        f'<path d="{" ".join(diamonds)}" fill="{b}" clip-path="url(#{uid})"/>'
        f'<path d="{outline}" fill="none" stroke="{INK}" stroke-width="5" '
        'stroke-linejoin="round"/>\n'
    )


def ruff(x0: float, y: float, n: int, w: float, depth: float, a: str, b: str) -> str:
    out = []
    for k in range(n):
        x = x0 + k * w
        out.append(
            f'<path d="M{x},{y} L{x + w},{y} L{x + w / 2},{y + depth} Z" '
            f'fill="{a if k % 2 == 0 else b}" stroke="{INK}" stroke-width="4" '
            'stroke-linejoin="round"/>'
        )
    return "".join(out) + "\n"


def face(cx: float, cy: float, r: float = 58) -> str:
    """A round head with a wide grin, happy eyes, rosy cheeks and a red nose."""
    return (
        f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{SKIN}" stroke="{INK}" stroke-width="5"/>'
        f'<circle cx="{cx - 34}" cy="{cy + 16}" r="11" fill="{CHEEK}" opacity="0.6"/>'
        f'<circle cx="{cx + 34}" cy="{cy + 16}" r="11" fill="{CHEEK}" opacity="0.6"/>'
        f'<path d="M{cx - 30},{cy - 6} q10,-13 20,0 M{cx + 10},{cy - 6} q10,-13 20,0" '
        f'fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>'
        f'<path d="M{cx - 32},{cy + 18} Q{cx},{cy + 58} {cx + 32},{cy + 18} Z" fill="#fff" '
        f'stroke="{INK}" stroke-width="4.5" stroke-linejoin="round"/>'
        f'<path d="M{cx - 26},{cy + 26} Q{cx},{cy + 34} {cx + 26},{cy + 26}" fill="none" '
        f'stroke="{INK}" stroke-width="2.5"/>'
        f'<circle cx="{cx}" cy="{cy + 6}" r="8" fill="#d9534f" stroke="{INK}" stroke-width="3"/>\n'
    )


def shoe(x: float, y: float, color: str, flip: bool = False) -> str:
    """A curled jester shoe whose heel is at (x, y), pointing left (or right, flipped)."""
    d = (
        f"M{x + 18},{y - 8} C{x + 20},{y + 14} {x + 14},{y + 30} {x},{y + 32} "
        f"L{x - 52},{y + 32} C{x - 76},{y + 32} {x - 84},{y + 10} {x - 72},{y - 4} "
        f"C{x - 64},{y - 12} {x - 52},{y - 4} {x - 56},{y + 6} "
        f"C{x - 40},{y + 4} {x - 20},{y - 6} {x - 14},{y - 10} Z"
    )
    g = shape(d, color, 4.5) + bell(x - 56, y + 4, 9)
    if flip:
        return f'<g transform="translate({2 * x},0) scale(-1,1)">{g}</g>\n'
    return g


# --- the suit symbols, centered at the origin, about 100 units tall ----------------------


def coin(cx: float, cy: float, r: float = 44) -> str:
    rays = "".join(
        f'<ellipse cx="{cx}" cy="{cy - r * 0.48:.1f}" rx="{r * 0.13:.1f}" ry="{r * 0.3:.1f}" '
        f'fill="{GOLD_DARK}" stroke="{INK}" stroke-width="1.4" '
        f'transform="rotate({a},{cx},{cy})"/>'
        for a in range(0, 360, 45)
    )
    return (
        f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="url(#rimG)" stroke="{INK}" '
        'stroke-width="3"/>'
        f'<circle cx="{cx}" cy="{cy}" r="{r * 0.8:.1f}" fill="url(#coinG)" stroke="{INK}" '
        'stroke-width="2"/>'
        + rays
        + f'<circle cx="{cx}" cy="{cy}" r="{r * 0.2:.1f}" fill="#f7e5a6" stroke="{INK}" '
        'stroke-width="1.8"/>\n'
    )


def goblet(cx: float, cy: float, rot: float = 0, s: float = 1) -> str:
    g = (
        shape("M-36,-42 L36,-42 C36,-4 20,10 0,12 C-20,10 -36,-4 -36,-42 Z", RED, 4)
        + f'<ellipse cx="0" cy="-42" rx="36" ry="9" fill="{RED_DARK}" stroke="{INK}" '
        'stroke-width="4"/>'
        + '<path d="M-22,-20 C-20,-6 -12,2 -4,4" fill="none" stroke="#fff" stroke-width="4" '
        'stroke-linecap="round" opacity="0.45"/>'
        + shape("M-7,12 L7,12 L9,34 L-9,34 Z", GOLD, 3.5)
        + f'<ellipse cx="0" cy="40" rx="28" ry="9" fill="{GOLD}" stroke="{INK}" '
        'stroke-width="4"/>'
        + f'<circle cx="0" cy="-16" r="7" fill="{GOLD}" stroke="{INK}" stroke-width="2.5"/>'
    )
    return f'<g transform="translate({cx},{cy}) rotate({rot}) scale({s})">{g}</g>\n'


def sword(cx: float, cy: float, rot: float = 0) -> str:
    g = (
        shape("M-9,-46 L0,-64 L9,-46 L9,24 L-9,24 Z", BLUE, 4)
        + '<path d="M0,-50 L0,18" stroke="#9fc0e8" stroke-width="3.5" stroke-linecap="round"/>'
        + shape("M-32,24 L32,24 L32,34 L-32,34 Z", GOLD, 3.5)
        + shape("M-7,34 L7,34 L7,58 L-7,58 Z", BROWN, 3.5)
        + f'<circle cx="0" cy="64" r="9" fill="{GOLD}" stroke="{INK}" stroke-width="3.5"/>'
    )
    return f'<g transform="translate({cx},{cy}) rotate({rot})">{g}</g>\n'


def club(cx: float, cy: float, rot: float = 0) -> str:
    knots = "".join(
        f'<ellipse cx="{x}" cy="{y}" rx="5" ry="7" fill="{GREEN_DARK}"/>'
        for x, y in ((-10, -34), (8, -16), (-6, 4), (5, 26))
    )
    g = (
        shape(
            "M-9,60 C-13,22 -24,-16 -26,-40 C-28,-62 26,-62 24,-40 C22,-16 13,22 9,60 Z",
            GREEN,
            4,
        )
        + knots
        + '<path d="M14,-44 C12,-30 8,-12 6,6" fill="none" stroke="#fff" stroke-width="4" '
        'stroke-linecap="round" opacity="0.35"/>'
    )
    return f'<g transform="translate({cx},{cy}) rotate({rot})">{g}</g>\n'


# --- the two cards ----------------------------------------------------------------------


def comodin_1() -> str:
    """Red and gold, juggling the four suits."""
    a, b = RED, GOLD
    out = [header(), frame(RED), corner_stars()]
    out.append(f'<ellipse cx="400" cy="1046" rx="170" ry="24" fill="{INK}" opacity="0.13"/>')
    # the juggling arc and the four suits in the air
    out.append(
        f'<path d="M168,330 Q400,-10 632,330" fill="none" stroke="{INK}" stroke-width="3" '
        'stroke-dasharray="4 14" stroke-linecap="round" opacity="0.4"/>\n'
    )
    out.append(coin(168, 318))
    out.append(goblet(282, 182, -14))
    out.append(sword(520, 176, 24))
    out.append(club(632, 318, -28))
    # legs and shoes
    out.append(limb("M374,770 L360,1000", b, 40))
    out.append(limb("M426,770 L442,1000", a, 40))
    out.append(shoe(368, 1004, a))
    out.append(shoe(434, 1004, b, flip=True))
    # arms raised to juggle, sleeves crossed in colour
    out.append(limb("M338,500 L262,468 L232,394", b, 42))
    out.append(limb("M462,500 L538,468 L568,394", a, 42))
    out.append(f'<circle cx="230" cy="388" r="24" fill="{SKIN}" stroke="{INK}" stroke-width="5"/>')
    out.append(f'<circle cx="570" cy="388" r="24" fill="{SKIN}" stroke="{INK}" stroke-width="5"/>')
    # the tunic, its belt and the bells on its hem
    tunic = "M328,482 Q400,464 472,482 L508,786 Q400,812 292,786 Z"
    out.append(harlequin("harl1", tunic, a, b, (290, 464, 510, 812)))
    out.append(shape("M316,640 Q400,656 484,640 L488,668 Q400,684 312,668 Z", BROWN, 4))
    out.append(
        f'<rect x="386" y="642" width="28" height="34" rx="5" fill="{GOLD}" stroke="{INK}" '
        'stroke-width="4"/>'
    )
    for x, y in ((312, 792), (356, 802), (400, 806), (444, 802), (488, 792)):
        out.append(bell(x, y, 10))
    # neck, ruff, head
    out.append(
        f'<rect x="383" y="420" width="34" height="56" fill="{SKIN}" stroke="{INK}" '
        'stroke-width="5"/>'
    )
    out.append(ruff(316, 468, 7, 24, 46, a, b))
    out.append(face(400, 372))
    # the three-pointed hat with its bells
    out.append(shape("M344,330 C300,318 270,290 252,250 C296,262 330,282 372,300 Z", a))
    out.append(shape("M456,330 C500,318 530,290 548,250 C504,262 470,282 428,300 Z", a))
    out.append(shape("M362,316 C368,262 384,222 400,190 C416,222 432,262 438,316 Z", b))
    out.append(
        f'<ellipse cx="400" cy="324" rx="66" ry="18" fill="{b}" stroke="{INK}" stroke-width="5"/>'
    )
    out.append(bell(250, 246) + bell(550, 246) + bell(400, 184))
    out.append(
        f'<rect x="2.5" y="2.5" width="795" height="1195" rx="37" fill="none" '
        f'stroke="{INK}" stroke-width="5"/>\n</svg>\n'
    )
    return "".join(out)


def comodin_2() -> str:
    """Blue and green, in a handstand, balancing a goblet on one foot.

    The body is drawn standing with its arms straight up, then turned upside down."""
    a, b = BLUE, GREEN
    out = [header(), frame(BLUE), corner_stars()]
    out.append(f'<ellipse cx="400" cy="1046" rx="150" ry="22" fill="{INK}" opacity="0.13"/>')
    body = []
    # legs: one straight up (down here), one bent out for balance
    body.append(limb("M380,600 L306,722 L236,690", a, 40))
    body.append(limb("M420,600 L428,836", b, 40))
    body.append(shoe(236, 684, b, flip=True))
    body.append(f'<g transform="rotate(-90,428,846)">{shoe(428, 846, a)}</g>\n')
    # arms straight to the floor (up here)
    body.append(limb("M352,374 L336,282 L330,198", b, 42))
    body.append(limb("M448,374 L464,282 L470,198", a, 42))
    body.append(f'<circle cx="330" cy="190" r="24" fill="{SKIN}" stroke="{INK}" stroke-width="5"/>')
    body.append(f'<circle cx="470" cy="190" r="24" fill="{SKIN}" stroke="{INK}" stroke-width="5"/>')
    # tunic, belt, ruff, head and a small two-pointed hat hanging to the floor
    tunic = "M346,342 Q400,330 454,342 L476,604 Q400,622 324,604 Z"
    body.append(harlequin("harl2", tunic, a, b, (320, 328, 480, 624)))
    body.append(shape("M334,520 Q400,534 466,520 L469,546 Q400,560 331,546 Z", BROWN, 4))
    body.append(
        f'<rect x="388" y="522" width="24" height="30" rx="5" fill="{GOLD}" stroke="{INK}" '
        'stroke-width="4"/>'
    )
    body.append(
        f'<rect x="385" y="296" width="30" height="46" fill="{SKIN}" stroke="{INK}" '
        'stroke-width="5"/>'
    )
    body.append(ruff(340, 334, 5, 24, 38, a, b))
    body.append(shape("M352,226 C350,204 356,184 368,170 C382,186 392,204 396,222 Z", a))
    body.append(shape("M448,226 C450,204 444,184 432,170 C418,186 408,204 404,222 Z", b))
    body.append(face(400, 262, 52))
    body.append(
        f'<ellipse cx="400" cy="214" rx="56" ry="15" fill="{GOLD}" stroke="{INK}" '
        'stroke-width="5"/>'
    )
    body.append(bell(368, 164, 11) + bell(432, 164, 11))
    out.append(f'<g transform="rotate(180,400,600)">{"".join(body)}</g>\n')
    # the goblet on the raised foot, and a few sparkles
    out.append(goblet(372, 286, -5, 1.2))
    out.append(
        f'<path d="M312,250 q-14,6 -10,20 M436,236 q14,8 8,22" fill="none" stroke="{INK}" '
        'stroke-width="3.5" stroke-linecap="round" opacity="0.5"/>\n'
    )
    out.append(star(560, 300, 18, "#f5d977") + star(240, 420, 14, "#f5d977"))
    out.append(star(610, 820, 14, "#f5d977"))
    out.append(
        f'<rect x="2.5" y="2.5" width="795" height="1195" rx="37" fill="none" '
        f'stroke="{INK}" stroke-width="5"/>\n</svg>\n'
    )
    return "".join(out)


def main() -> None:
    for name, draw in (("comodin-1", comodin_1), ("comodin-2", comodin_2)):
        path = CARDS / f"{name}.svg"
        path.write_text(draw())
        print(path.relative_to(ROOT))


if __name__ == "__main__":
    main()
