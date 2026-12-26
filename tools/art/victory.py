# /// script
# requires-python = ">=3.12"
# ///
"""Draw the MVP's victory scenes ($lib/victory): `frontend/static/victory/`.

    uv run tools/art/victory.py

Two kinds of drawing, both made of parts (`data-part`) that the scene moves in the browser:

- `<character>.svg`: the avatar as a puppet. The head, the hair and the clothes are those of
  its portrait; the arms are loose (a sleeve, a stick and a hand each), so they can take any
  pose, and the face has the parts it speaks and winks with.
- `<character>-<scene>.svg`: what is around it, behind (`data-layer="back"`) and in front
  (`"front"`), in the scene's units: x from its middle, y from 0 at the top to 900 at the bottom.

Flat inks with a black line, like the hub's matchbox labels. Never edit the SVGs by hand.
"""

# ruff: noqa: E501

import math
import re
import xml.etree.ElementTree as ET
from pathlib import Path

import tiburon as T
from cast.kit import C, brush, curve, ellipse, n, shape

OUT = Path(__file__).resolve().parents[2] / "frontend" / "static" / "victory"

INK, CREAM = "#14181a", "#f3e4c6"


def part(name: str, *inside: str, hidden: bool = False, extra: str = "") -> str:
    off = ' visibility="hidden"' if hidden else ""
    return (
        f'<g data-part="{name}"{off}{" " + extra if extra else ""}>\n'
        + "\n".join(inside)
        + "\n</g>"
    )


def outlined(d: str, fill: str, width: float, colour: str = T.INK) -> str:
    return (
        f'<path fill="{fill}" stroke="{colour}" stroke-width="{width}" stroke-linejoin="round"'
        f' stroke-linecap="round" d="{d}"/>'
    )


def stroke(d: str, width: float, colour: str = T.INK) -> str:
    return (
        f'<path fill="none" stroke="{colour}" stroke-width="{width}" stroke-linejoin="round"'
        f' stroke-linecap="round" d="{d}"/>'
    )


# --- Tiburón ------------------------------------------------------------------------------------


def tiburon_body() -> dict[str, str]:
    """The named parts of his portrait's body."""
    root = ET.fromstring(f"<svg>{T.body(full=True)}</svg>")  # noqa: S314 (our own drawing)
    return {
        el.get("id", ""): ET.tostring(el, encoding="unicode").strip()
        for el in root.iter()
        if el.get("id")
    }


def sleeve() -> str:
    """The rolled shirt sleeve, from the shoulder at 0,0 along x to the elbow at 140."""
    outline = [(-34, -4), (-24, -28), (2, -39), (34, -39), (66, -42), (94, -47), (112, -42, C),
               (114, 40, C), (96, 46), (66, 41), (32, 38), (-2, 36), (-26, 22)]  # fmt: skip
    cuff = [(106, -46, C), (124, -47), (142, -38, C), (146, 0), (141, 37, C), (124, 46), (106, 44, C),
            (111, 0)]  # fmt: skip
    return "\n".join(
        [
            outlined(curve(outline), T.SHIRT, 4.7),
            shape([(-24, 20, C), (2, 30), (34, 31), (66, 34), (94, 38), (108, 34, C), (110, 14, C),
                   (90, 24), (60, 20), (30, 24), (0, 22)], T.SHADE),
            stroke("M96 -40C86 -30 84 -18 88 -8M100 34C88 28 82 18 84 8M58 -34C52 -26 52 -18 56 -12", 3.2),
            outlined(curve(cuff), T.TEAL, 4.7),
            shape([(109, 40, C), (124, 41), (138, 33, C), (141, 12, C), (126, 22), (111, 20, C)], T.TEAL_DARK),
            ellipse(142, 0, 7, 33, T.INK),
        ]
    )  # fmt: skip


def hand(kind: str) -> str:
    """The left hand of the image, the wrist at 0,0 and the fingers up (towards -y)."""
    line = 5.6
    palm = ellipse(0, -24, 32, 30, T.SKIN, f'stroke="{T.INK}" stroke-width="{line}"')
    if kind == "ball":
        return palm
    if kind == "one":  # the index up, the others closed under the thumb
        finger = outlined("M-14 -40V-88A11.5 11.5 0 0 1 9 -88V-40", T.SKIN, line)
        inside = ellipse(0, -24, 29.2, 27.2, T.SKIN)
        thumb = outlined(
            "M-16 -14C-6 -24 10 -26 20 -20C26 -15 22 -5 14 -6C4 -8 -4 -6 -10 -2", T.SKIN, 4
        )
        folds = stroke("M12 -50C20 -46 24 -40 24 -34M20 -43C25 -38 28 -32 27 -26", 3.4)
        return "\n".join([palm, finger, inside, folds, thumb])
    if kind == "pinch":  # finger and thumb together
        tips = outlined(
            "M-20 -36C-20 -56 -8 -70 4 -72C14 -72 14 -62 8 -58C2 -54 0 -46 2 -40", T.SKIN, line
        )
        thumb = outlined(
            "M18 -38C26 -50 22 -64 12 -70C4 -74 -2 -66 2 -60C6 -54 4 -46 0 -40", T.SKIN, line
        )
        inside = ellipse(0, -24, 29.2, 27.2, T.SKIN)
        return "\n".join([palm, thumb, tips, inside, stroke("M-6 -34C-2 -42 4 -44 10 -40", 3.4)])
    # open: a mitten that lets go
    mitten = [(-20, -2), (-30, -22), (-30, -48), (-20, -72), (-4, -80), (12, -74), (21, -54), (24, -44, C),
              (34, -56), (46, -58), (48, -46), (38, -28), (24, -8), (4, 4)]  # fmt: skip
    return "\n".join([outlined(curve(mitten), T.SKIN, line), stroke("M-12 -74V-52M4 -75V-53", 3.6)])


def tiburon_card(name: str, x: float, y: float, turn: float) -> str:
    return part(
        name,
        f'<g transform="translate({n(x)} {n(y)}) rotate({turn})">'
        f'<rect width="62" height="86" rx="3.5" fill="{T.CARD_EDGE}" stroke="{T.INK}" stroke-width="4.2"/>'
        f'<rect x="5" y="5.5" width="52" height="75" rx="1.5" fill="{T.CARD}"/>'
        f'<rect x="11" y="12" width="40" height="62" fill="none" stroke="{T.CARD_LINE}"/></g>',
    )


def spoken(name: str, wide: float, high: float, *, teeth: bool) -> str:
    """A mouth that says something, along his crooked smile: `wide` and `high` are its halves."""
    ring = [(-wide, 1), (-wide * 0.72, -high * 0.72), (0, -high), (wide * 0.72, -high * 0.78), (wide, -2),
            (wide * 0.74, high * 0.7), (0, high), (-wide * 0.74, high * 0.74)]  # fmt: skip
    d = curve(ring)
    inside = [f'<g clip-path="url(#tib-{name})">']
    inside.append(ellipse(0, high * 0.95, wide * 0.66, high * 0.62, T.TONGUE))
    if teeth:
        inside.append(
            f'<path fill="#fff" d="M{n(-wide)} {n(-high * 1.2)}H{n(wide)}V{n(-high * 0.38)}Q0 {n(-high * 0.12)} {n(-wide)} {n(-high * 0.38)}Z"/>'
        )
    inside.append("</g>")
    return part(
        name,
        '<g transform="translate(284 339) rotate(-14)">',
        f'<clipPath id="tib-{name}"><path d="{d}"/></clipPath>',
        f'<path fill="{T.THROAT}" d="{d}"/>',
        *inside,
        stroke(d, 4.4),
        "</g>",
        hidden=True,
    )  # fmt: skip


def lidded(side: str) -> str:
    """The eye shut, for a blink."""
    line = (
        [(132, 270), (150, 283), (178, 291), (208, 291), (238, 280)]
        if side == "left"
        else [(290, 272), (314, 283), (344, 282), (372, 270), (392, 254)]
    )
    lash = (
        [line[1], (line[1][0] - 9, line[1][1] + 8)]
        if side == "left"
        else [line[3], (line[3][0] + 10, line[3][1] + 6)]
    )
    return T.ink((line, [2.4, 6, 7.4, 6.4, 2.4]), (lash, [4, 0.6]))


def named(markup: str) -> str:
    """The avatar's drawing with ids of its own, away from any other's in the page."""
    for name in ("hair-shape", "strand-shape", "face-shape"):
        markup = markup.replace(f'id="{name}"', f'id="tib-{name}"').replace(
            f"#{name})", f"#tib-{name})"
        )
    markup = re.sub(r' id="iris-(left|right)"', r' data-part="iris-\1"', markup)
    return re.sub(r' id="(?!tib-)[^"]*"', "", markup)


def tiburon() -> str:
    body = tiburon_body()
    yoke = "M224 437.5L160 460.6Q140 468 134 486L142 540L272 560L403 540L411 486Q405 468 384.5 460.6L320.5 437.5Z"
    front = "M228 470H318L309 516L272 620L236 516Z"
    collar_shade = shape(
        [(250, 468, C), (233, 482.5, C), (234.5, 486, C), (249, 477, C), (259, 489, C)], T.SHADE
    ) + shape(
        [(295, 468, C), (311.5, 482.5, C), (310.5, 487, C), (296, 477, C), (286, 489, C)], T.SHADE
    )
    # Where his cards are, from the hand that holds them (the image's right one, at 311, 593).
    fan = part(
        "fan",
        tiburon_card("card-1", 177 - 311, 516.5 - 593, -12),
        tiburon_card("card-2", 225.3 - 311, 504 - 593, -2),
        tiburon_card("card-3", 278.5 - 311, 501 - 593, 13),
    )
    eyes = [
        part("eyes-open", part("eye-left", T.REST["eye-left"]), part("eye-right", T.REST["eye-right"])),
        part("eyes-shut", lidded("left"), lidded("right"), hidden=True),
        part("wink", T.SENAS["02"]["eye-left"], T.REST["eye-right"], hidden=True),
    ]  # fmt: skip
    mouths = [
        part("mouth-rest", T.REST["mouth"]),
        spoken("mouth-a", 24, 15, teeth=True),
        spoken("mouth-e", 29, 9, teeth=True),
        spoken("mouth-o", 13, 12, teeth=False),
        part("mouth-grin", T.SENAS["04"]["mouth"], hidden=True),
    ]
    face = part(
        "face",
        T.REST["blush-left"],
        T.REST["blush-right"],
        *eyes,
        part("brow-left", T.REST["brow-left"]),
        part("brow-right", T.REST["brow-right"]),
        *mouths,
        part("toothpick", T.REST["toothpick"]),
    )
    head = part(
        "head",
        T.head(),
        '<clipPath id="face-shape"><ellipse cx="264.2" cy="265.7" rx="152.7" ry="139.3"/></clipPath>',
        f'<g clip-path="url(#face-shape)">{shape(T.STRAND_SHADOW, T.SHADE)}{shape(T.STRAND_SHADOW_LOW, T.SHADE)}</g>',
        face,
        T.hair(),
        part("strand", T.strand()),
    )
    arms = {
        side: (
            part(f"forearm-{side}", stroke("M0 0H140", 11)),
            part(
                f"hand-{side}",
                *(part(f"{kind}-{side}", hand(kind), hidden=kind != "ball") for kind in ("ball", "open", "pinch", "one")),
            ),
        )
        for side in ("left", "right")
    }  # fmt: skip
    parts = [
        outlined(yoke, T.SHIRT, 4.7),
        part("sleeve-left", sleeve()),
        part("sleeve-right", f'<g transform="scale(1 -1)">{sleeve()}</g>'),
        f'<path fill="{T.SHIRT}" d="{front}"/>{collar_shade}',
        body["tie-tail"],
        body["vest"],
        body["neck"],
        part("tie", body["tie"]),
        body["collar"],
        head,
        arms["right"][0],
        fan,
        arms["right"][1],
        *arms["left"],
    ]
    return named("\n".join(parts))


# --- Fauces: a shark's jaws, the sea and a red sun ------------------------------------------------

NIGHT, NIGHT_LIGHT = "#123a42", "#1c515a"
SUN = "#e04a24"
SEA_FAR, SEA, SEA_NEAR = "#2f8790", "#1f6f78", "#164f57"
SHARK, SHARK_DARK, GUM, GUM_DARK = "#4d6470", "#33454f", "#b3261a", "#7c1712"

WAVE = 180  # the length of a wave: moving the sea by it changes nothing
SPAN = 1800  # half as wide as any window, and some more


def sea(name: str, y: float, high: float, colour: str, crest: str, deep: float = 1400) -> str:
    """Waves with a pointed crest, their foam and a few strokes under them."""
    top = f"M{-SPAN} {y}"
    foam, marks = "", ""
    for i in range(2 * SPAN // WAVE):
        x = -SPAN + i * WAVE
        top += (
            f"C{x + 60} {n(y + high * 0.9)} {x + 118} {n(y + high * 0.5)} {x + WAVE} {n(y)}"
            if i % 1 == 0
            else ""
        )
        foam += brush(
            [
                (x + 8, y + high * 0.42 + 9),
                (x + 60, y + high * 0.78 + 9),
                (x + 120, y + high * 0.52 + 9),
                (x + 172, y + 14),
            ],
            [0.6, 5, 9, 1],
        )
        marks += brush(
            [(x + 40, y + high + 44), (x + 74, y + high + 50), (x + 112, y + high + 43)],
            [0.6, 5, 0.6],
        )
        marks += brush(
            [(x + 128, y + high + 92), (x + 152, y + high + 96), (x + 178, y + high + 91)],
            [0.6, 4, 0.6],
        )
    d = f"{top}V{n(y + deep)}H{-SPAN}Z"
    return part(
        name,
        outlined(d, colour, 8, INK),
        f'<path fill="{crest}" d="{foam}"/>',
        f'<path fill="{INK}" opacity="0.4" d="{marks}"/>',
    )  # fmt: skip


def fin(name: str, size: float) -> str:
    """It swims to the right; its base is at y 0."""
    d = curve(
        [(-78, 30, C), (-52, -10), (-14, -66), (44, -112, C), (32, -62), (40, -18), (62, 30, C)]
    )
    shade = curve(
        [(44, -112, C), (32, -62), (40, -18), (62, 30, C), (24, 30, C), (14, -20), (22, -66)]
    )
    wake = (
        brush([(70, 10), (104, 2), (128, 12), (150, 6)], [1, 8, 6, 1])
        + brush([(-84, 10), (-128, 0), (-176, 12), (-232, 4)], [1, 9, 6, 1])
        + brush([(-100, 26), (-150, 20), (-196, 28)], [1, 6, 1])
    )
    return part(
        name,
        f'<g transform="scale({size})">',
        outlined(d, SHARK, 8, INK),
        f'<path fill="{SHARK_DARK}" d="{shade}"/>',
        stroke("M2 -46C-14 -32 -24 -18 -32 -2M12 -34C2 -24 -6 -12 -12 0", 5, INK),
        stroke(d, 8, INK),
        f'<path fill="{CREAM}" stroke="{INK}" stroke-width="3" d="{wake}"/>',
        "</g>",
        hidden=True,
    )


def jaw(name: str, sign: int) -> str:
    """Half of a shark's mouth as wide as the window. y 0 is where the two rows of teeth meet, and
    `sign` 1 is the upper one, whose teeth point down."""

    def bow(x: float) -> float:  # the mouth is round: its corners close first
        return 90 * (x / 900) ** 2

    def y(x: float, off: float) -> float:
        return sign * (bow(x) * 0.6 - off)

    xs = list(range(-SPAN, SPAN + 1, 120))
    skin_edge = " ".join(f"L{x} {n(y(x, 236))}" for x in xs)
    gum = [(x, y(x, 118 + (14 if i % 2 else 0))) for i, x in enumerate(xs)]
    gum_line = " ".join(f"L{x} {n(v)}" for x, v in gum)
    far = -sign * 2600
    back, teeth, shade = "", "", ""
    step = 132
    shift = 0 if sign > 0 else step / 2
    for i in range(-14, 15):
        cx = i * step + shift
        big = 1 + 0.16 * math.sin(i * 2.4)
        # a smaller row behind
        bx = cx + step / 2
        back += curve(
            [
                (bx - 44, y(bx, 150), C),
                (bx - 16, y(bx, 90)),
                (bx + 6, y(bx, 40), C),
                (bx + 24, y(bx, 92)),
                (bx + 44, y(bx, 150), C),
            ]
        )
        tip = -46 * big
        lean = 8 if cx < 0 else -8
        teeth += curve(
            [
                (cx - 64, y(cx, 158), C),
                (cx - 34, y(cx, 70)),
                (cx + lean, y(cx, tip), C),
                (cx + 34, y(cx, 70)),
                (cx + 64, y(cx, 158), C),
            ]
        )
        shade += curve(
            [
                (cx + lean, y(cx, tip), C),
                (cx + 34, y(cx, 70)),
                (cx + 64, y(cx, 158), C),
                (cx + 34, y(cx, 158), C),
                (cx + 18, y(cx, 76)),
            ]
        )
    return part(
        name,
        f'<path fill="{GUM_DARK}" d="M{-SPAN} {far}{skin_edge.replace("L", "L", 1)}L{SPAN} {far}Z"/>',
        outlined(back, "#d8c6a4", 7, INK),
        f'<path fill="{GUM}" stroke="{INK}" stroke-width="8" stroke-linejoin="round" d="M{-SPAN} {far} {gum_line} L{SPAN} {far}Z"/>',
        outlined(teeth, CREAM, 8, INK),
        f'<path fill="#d8c6a4" d="{shade}"/>',
        stroke(teeth, 8, INK),
        f'<path fill="{SHARK}" stroke="{INK}" stroke-width="10" stroke-linejoin="round" d="M{-SPAN} {far} {skin_edge} L{SPAN} {far}Z"/>',
        f'<path fill="{SHARK_DARK}" d="M{-SPAN} {far} {" ".join(f"L{x} {n(y(x, 330))}" for x in xs)} L{SPAN} {far}Z"/>',
        hidden=True,
    )  # fmt: skip


def splash() -> str:
    """The drops he throws up as he comes out."""
    drops = []
    for i in range(16):
        r = 9 + (i * 7) % 13
        d = curve(
            [
                (0, -r * 1.9, C),
                (r * 0.7, -r * 0.3),
                (r * 0.8, r * 0.6),
                (0, r * 1.1),
                (-r * 0.8, r * 0.6),
                (-r * 0.7, -r * 0.3),
            ]
        )
        drops.append(
            part(f"drop-{i}", outlined(d, CREAM if i % 3 == 0 else SEA_FAR, 5, INK), hidden=True)
        )
    return "\n".join(drops)


def glint() -> str:
    a, b = 46, 13
    d = (
        "M"
        + " ".join(
            f"{'L' if i else ''}{n((a if i % 2 == 0 else b) * math.sin(i * math.pi / 4))} {n(-(a if i % 2 == 0 else b) * math.cos(i * math.pi / 4))}"
            for i in range(8)
        )
        + "Z"
    )
    return part("glint", outlined(d, "#f2b233", 5, INK), hidden=True)


def flying(i: int, card: str) -> str:
    """A card thrown at whoever looks: its back, then its face."""
    w, h = 124, 190
    box = f'x="{-w / 2}" y="{-h / 2}" width="{w}" height="{h}" rx="9"'
    return part(
        f"fly-{i}",
        part(f"fly-{i}-back", f'<rect {box} fill="{T.CARD_EDGE}" stroke="{INK}" stroke-width="6"/>'
             f'<rect x="{-w / 2 + 10}" y="{-h / 2 + 10}" width="{w - 20}" height="{h - 20}" rx="4" fill="{T.CARD}"/>'
             f'<rect x="{-w / 2 + 20}" y="{-h / 2 + 20}" width="{w - 40}" height="{h - 40}" fill="none" stroke="{T.CARD_LINE}" stroke-width="3"/>'),
        part(f"fly-{i}-face", f'<image x="{-w / 2}" y="{-h / 2}" width="{w}" height="{h}" preserveAspectRatio="none" data-card="{card}"/>'
             f'<rect {box} fill="none" stroke="{INK}" stroke-width="5"/>', hidden=True),
        hidden=True,
    )  # fmt: skip


def fauces() -> str:
    clouds = "".join(
        brush([(x, y), (x + w * 0.3, y - 5), (x + w * 0.7, y + 4), (x + w, y)], [2, t, t * 0.8, 2])
        for x, y, w, t in [(-900, 150, 420, 20), (-700, 196, 300, 12), (260, 90, 460, 22), (420, 140, 260, 12), (-240, 40, 260, 12),
                           (700, 300, 420, 18), (-1180, 330, 460, 18), (-420, -180, 420, 20), (120, -330, 380, 18), (-300, -470, 300, 14), (-20, -640, 420, 18)]
    )  # fmt: skip
    back = [
        f'<rect x="{-SPAN}" y="-3000" width="{2 * SPAN}" height="5000" fill="{NIGHT}"/>',
        part("clouds", f'<path fill="{NIGHT_LIGHT}" d="{clouds}"/>'),
        # The red lands a little off its line, as in cheap old printing.
        part("sun", ellipse(0, 0, 372, 372, SUN), f'<circle cx="7" cy="5" r="372" fill="none" stroke="{CREAM}" stroke-width="7"/>'),
        sea("sea-far", 610, 26, SEA_FAR, CREAM),
        fin("fin-far", 0.95),
        sea("sea-mid", 676, 32, SEA, CREAM),
    ]  # fmt: skip
    front = [
        fin("fin-near", 1.5),
        splash(),
        sea("sea-near", 806, 38, SEA_NEAR, CREAM),
        glint(),
        *(flying(i, card) for i, card in enumerate(["1-espada", "1-basto", "7-espada"])),
    ]
    over = [
        sea("curtain", 0, 60, SEA, CREAM, 4200),
        part("maw", f'<rect x="{-SPAN}" y="-3000" width="{2 * SPAN}" height="5000" fill="#0d0a0a"/>', hidden=True),
        jaw("jaw-low", -1),
        jaw("jaw-top", 1),
    ]  # fmt: skip
    return "\n".join(
        f'<g data-layer="{name}">\n' + "\n".join(parts) + "\n</g>"
        for name, parts in (("back", back), ("front", front), ("over", over))
    )


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, drawing in (("tiburon", tiburon()), ("tiburon-fauces", fauces())):
        file = OUT / f"{name}.svg"
        file.write_text(f'<svg xmlns="http://www.w3.org/2000/svg">\n{drawing}\n</svg>\n')
        print(f"{file.name}: {file.stat().st_size // 1024} kB")


if __name__ == "__main__":
    main()
