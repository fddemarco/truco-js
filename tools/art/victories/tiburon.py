"""Tiburón, and the sea before a red sun."""

# ruff: noqa: E501

import re
import xml.etree.ElementTree as ET

import tiburon as T
from cast.kit import brush, ellipse, n

from victories.figure import Figure
from victories.kit import CREAM, INK, SPAN, layers, outlined, part, sky

# --- Tiburón ------------------------------------------------------------------------------------


def tiburon() -> tuple[Figure, str]:
    """His portrait is a drawing of parts already: the same without the arms, the hands and the
    cards, which leaves his clothes whole, and with his grin."""
    grin = T.SENAS["04"]["mouth"]
    # The toothpick hangs from the corner of the mouth, which the grin pulls up.
    pick = f'<g transform="translate(32 -8) rotate(-8 312 330)">{T.REST["toothpick"]}</g>'
    brow = f'<g transform="translate(0 -17)">{T.REST["brow-right"]}</g>'
    face = {**T.REST, "mouth": grin, "toothpick": pick, "brow-right": brow}
    markup = T.svg(full=True).replace(T.face(), "\n".join(part for part in face.values() if part))
    whole = ET.fromstring(markup)  # noqa: S314 (our own drawing)
    for parent in list(whole.iter()):
        for el in list(parent):
            if el.get("id") in ("arms", "hands", "cards"):
                parent.remove(el)
    ET.register_namespace("", "http://www.w3.org/2000/svg")
    f = Figure(
        "tiburon", chin=(272, 409), face=(264, 266, 160), neck=60, edge=632, size=1.37, water=water
    )  # fmt: skip
    return f, "".join(ET.tostring(el, encoding="unicode") for el in whole)


def water(drawing: str) -> str:
    """Where the sea cuts him, for when he is still far. Once he is here the near waves hide it."""
    # In tenths of the scene's unit, as the drawing.
    line = [(-260, 846), (-170, 856), (-80, 848), (10, 858), (100, 848), (190, 856), (260, 846)]
    top = "L".join(f"{x * 10} {y * 10}" for x, y in line)
    strokes = [
        (brush(line, [1, 8, 9, 9, 9, 8, 1]), INK),
        (brush([(x * 0.86, y + 15) for x, y in line], [1, 5, 7, 6, 7, 5, 1]), CREAM),
    ]
    marks = "".join(
        f'<path fill="{colour}" d="{re.sub(r"-?[0-9.]+", lambda v: str(round(float(v[0]) * 10)), d)}"/>'
        for d, colour in strokes
    )
    return (
        f'<clipPath id="tiburon-water"><path d="M-9000 -9000L{top}L9000 -9000Z"/></clipPath>'
        f'<g clip-path="url(#tiburon-water)">{drawing}</g>{marks}'
    )  # fmt: skip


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
