"""Tiburón: his puppet, whose portrait is a drawing of parts already, and the
sea before a red sun."""

# ruff: noqa: E501

import re
import xml.etree.ElementTree as ET

import tiburon as T
from cast.kit import C, brush, curve, ellipse, n, shape

from victories import kit
from victories.kit import CREAM, INK, SPAN, layers, part, sky


def outlined(d: str, fill: str, width: float, colour: str = T.INK) -> str:
    return kit.outlined(d, fill, width, colour)


def stroke(d: str, width: float, colour: str = T.INK) -> str:
    return kit.stroke(d, width, colour)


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


def named(markup: str) -> str:
    """The avatar's drawing with ids of its own, away from any other's in the page."""
    for name in ("hair-shape", "strand-shape", "face-shape"):
        markup = markup.replace(f'id="{name}"', f'id="tib-{name}"').replace(
            f"#{name})", f"#tib-{name})"
        )
    markup = re.sub(r' id="iris-(left|right)"', r' data-part="iris-\1"', markup)
    return re.sub(r' id="(?!tib-)[^"]*"', "", markup)


def puppet() -> str:
    body = tiburon_body()
    yoke = "M224 437.5L160 460.6Q140 468 134 486L142 540L272 560L403 540L411 486Q405 468 384.5 460.6L320.5 437.5Z"
    front = "M228 470H318L309 516L272 620L236 516Z"
    collar_shade = shape(
        [(250, 468, C), (233, 482.5, C), (234.5, 486, C), (249, 477, C), (259, 489, C)], T.SHADE
    ) + shape(
        [(295, 468, C), (311.5, 482.5, C), (310.5, 487, C), (296, 477, C), (286, 489, C)], T.SHADE
    )
    eyes = [
        part("eyes-open", part("eye-left", T.REST["eye-left"]), part("eye-right", T.REST["eye-right"])),
        part("eyes-wink", T.SENAS["02"]["eye-left"], T.REST["eye-right"], hidden=True),
    ]  # fmt: skip
    mouths = [
        part("mouth-rest", T.REST["mouth"]),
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
        arms["right"][1],
        *arms["left"],
    ]
    return named("\n".join(parts))


# --- The sea and a red sun -----------------------------------------------------------------------

NIGHT, NIGHT_LIGHT = "#123a42", "#1c515a"
SUN = "#e04a24"
SEA_FAR, SEA, SEA_NEAR = "#2f8790", "#1f6f78", "#164f57"

WAVE = 180  # the length of a wave: moving the sea by it changes nothing


def sea(name: str, y: float, high: float, colour: str, crest: str, deep: float = 1400) -> str:
    """Waves with a pointed crest, their foam and a few strokes under them."""
    top = f"M{-SPAN} {y}"
    foam, marks = "", ""
    for i in range(2 * SPAN // WAVE):
        x = -SPAN + i * WAVE
        top += f"C{x + 60} {n(y + high * 0.9)} {x + 118} {n(y + high * 0.5)} {x + WAVE} {n(y)}"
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


def scenery() -> dict[str, str]:
    clouds = "".join(
        brush([(x, y), (x + w * 0.3, y - 5), (x + w * 0.7, y + 4), (x + w, y)], [2, t, t * 0.8, 2])
        for x, y, w, t in [(-900, 150, 420, 20), (-700, 196, 300, 12), (260, 90, 460, 22), (420, 140, 260, 12), (-240, 40, 260, 12),
                           (700, 300, 420, 18), (-1180, 330, 460, 18), (-420, -180, 420, 20), (120, -330, 380, 18), (-300, -470, 300, 14), (-20, -640, 420, 18)]
    )  # fmt: skip
    back = [
        sky(NIGHT),
        part("clouds", f'<path fill="{NIGHT_LIGHT}" d="{clouds}"/>'),
        # The red lands a little off its line, as in cheap old printing.
        part("sun", ellipse(0, 0, 372, 372, SUN), f'<circle cx="7" cy="5" r="372" fill="none" stroke="{CREAM}" stroke-width="7"/>'),
        sea("sea-far", 610, 26, SEA_FAR, CREAM),
        sea("sea-mid", 676, 32, SEA, CREAM),
    ]  # fmt: skip
    return layers(back, [sea("sea-near", 806, 38, SEA_NEAR, CREAM)])
