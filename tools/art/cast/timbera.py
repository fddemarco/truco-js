"""Timbera: Maniaca's mother. The same eyes, with a croupier's visor and her curls up."""

# ruff: noqa: E501
from dataclasses import replace

from cast import maniaca
from cast import wardrobe as w
from cast.kit import C, group, ink, mirror

LOOK = maniaca.LOOK
INK = LOOK.ink
HAIR = ("#8c2f63", "#661c4c", "#c0668f")
VISOR = ("#3fb27a", "#23825b", "#9be3b4")
GOLD = ("#f8dc4a", "#cf9a2c")

BUN = [
    (176, 118, 36), (336, 118, 36), (196, 72, 40), (316, 72, 40), (256, 48, 44), (256, 104, 46),
    (138, 160, 30), (374, 160, 30), (116, 200, 25), (396, 200, 25), (108, 240, 22), (404, 240, 22),
]  # fmt: skip
STREAK = [(228, 44, 30), (238, 92, 28), (232, 132, 18)]
BAND = [
    (118, 232, C),
    (118, 196),
    (150, 158),
    (204, 138),
    (256, 133),
    (308, 138),
    (362, 158),
    (394, 196),
    (394, 232, C),
    (358, 188),
    (306, 168),
    (256, 164),
    (206, 168),
    (154, 188),
]
PEAK = [
    (138, 206, C),
    (112, 196),
    (100, 176),
    (124, 164),
    (190, 150),
    (256, 146),
    (322, 150),
    (388, 164),
    (412, 176),
    (400, 196),
    (374, 206, C),
    (320, 186),
    (256, 180),
    (192, 186),
]

LASHES = group(
    "lashes",
    ink(INK, *[
        line_
        for side in (lambda p: p, lambda p: mirror(p, maniaca.AXIS))
        for line_ in (
            (side([(161, 250), (150, 246), (142, 238)]), [6, 4.4, 0.6]),
            (side([(157, 260), (146, 259), (136, 254)]), [6, 4.4, 0.6]),
        )
    ]),
)  # fmt: skip


def hoop(x: float) -> str:
    ring = w.oval(x, 338, 17, 20)
    return f'<g id="hoop-{x:g}" fill="none"><path stroke="{INK}" stroke-width="13" d="{ring}"/><path stroke="{GOLD[0]}" stroke-width="6" d="{ring}"/></g>'


def ear(x: float, side: int) -> str:
    return w.piece(
        f"ear-{x:g}",
        w.oval(x, 292, 22, 30),
        LOOK.shade,
        INK,
        7,
        w.flat(w.oval(x + side * 5, 288, 15, 23), LOOK.skin),
    )


SKIN = (LOOK.skin, LOOK.shade)
CLOTHES = "\n".join([
    w.clothes(
        "maniaca", w.UNDER_MANIACA,
        {"jacket": "#27604f", "jacket-dark": "#17443c", "jacket-light": "#3f8a70", "skin": "#2c2230", "skin-shade": "#2c2230", "skin-light": "#2c2230"},
        without=("hair", "hair-dark", "hair-light"),
    ),
    w.neck_line(INK, end=446),
    *[f'<circle cx="{x}" cy="{y}" r="8.6" fill="#fff7ea" stroke="{INK}" stroke-width="4.6"/>' for x, y in ((206, 432), (219, 443), (236, 449), (255, 451), (274, 449), (291, 443), (304, 432))],
    w.puffy_hands(*SKIN),
])  # fmt: skip

# She keeps the freckles of the family, without the brows going over the visor's peak.
AVATAR = replace(
    maniaca.AVATAR,
    id="timbera",
    name="Timbera",
    over=maniaca.AVATAR.over,
    rest={**maniaca.AVATAR.rest, "lashes": LASHES},
    senas={**maniaca.AVATAR.senas, "02": {**maniaca.AVATAR.senas["02"], "lashes": ""}},
    body=w.body(
        w.PUFFY_BOX, w.oval(255, 273, 124.5, 125.5),
        CLOTHES,
        w.curls("bun", BUN, HAIR, INK, 7.5),
        w.curls("streak", STREAK, ("#e3cdd6", "#b896a8", "#ffffff"), INK, 6),
        ear(122, 1), ear(388, -1), hoop(118), hoop(392),
        w.head(255, 273, 128, 129, LOOK.skin, LOOK.shade, INK, 8),
        w.piece("visor-band", BAND, "#2c2230", INK, 7),
        w.piece(
            "visor", PEAK, VISOR[0], INK, 7.5,
            w.flat([(100, 210), (190, 176), (256, 170), (322, 176), (412, 210), (412, 220), (100, 220)], VISOR[1]),
            w.flat([(124, 178), (190, 160), (244, 156), (236, 163), (190, 169), (136, 186)], VISOR[2]),
        ),
    ),
)  # fmt: skip
