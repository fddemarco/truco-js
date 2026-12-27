"""Chispita: Maniaca's little brother. Her eyes and a small version of her hair, with a sweatband."""

# ruff: noqa: E501
from dataclasses import replace

from cast import maniaca
from cast import wardrobe as w
from cast.kit import C

LOOK = maniaca.LOOK
INK = LOOK.ink
HAIR = ("#b73970", "#91225a", "#ce5b88")
YELLOW = ("#fce24c", "#edaa37", "#fff2a0")
SHIRT = ("#35b3a6", "#1f8383", "#7fdccb")

FLUFF = [
    (116, 262),
    (88, 214),
    (92, 156),
    (134, 110),
    (176, 66),
    (238, 46),
    (300, 54),
    (350, 82),
    (392, 124),
    (420, 176),
    (418, 232),
    (394, 266),
]
BAND = [
    (124, 206, C),
    (138, 180),
    (186, 156),
    (255, 148),
    (324, 156),
    (372, 180),
    (386, 206, C),
    (385, 232, C),
    (366, 210),
    (322, 188),
    (255, 179),
    (188, 188),
    (144, 210),
    (125, 232, C),
]
BOLT = "M264 144L238 167H252L243 187L275 162H260L272 144Z"

PLASTER = (
    f'<g id="plaster" transform="rotate(-24 344 342)"><rect x="322" y="333" width="44" height="18" rx="9" fill="#f3b06f" stroke="{INK}" stroke-width="4"/>'
    f'<rect x="337" y="333" width="14" height="18" fill="#fde0b4" stroke="{INK}" stroke-width="2.4"/></g>'
)
SKIN = (LOOK.skin, LOOK.shade)
JERSEY = w.puffy_jersey(
    SHIRT, YELLOW, SKIN, INK, w.flat("M0 474H514V500H0Z", YELLOW[0]), trim="#c5306b"
)


def ear(x: float, side: int) -> str:
    return w.piece(
        f"ear-{x:g}",
        w.oval(x, 288, 21, 28),
        LOOK.shade,
        INK,
        7,
        w.flat(w.oval(x + side * 5, 284, 14, 21), LOOK.skin),
    )


def fluff() -> str:
    return w.cloud(
        "hair", FLUFF, HAIR, INK, 7.5, "L380 300H130",
        w.line([(238, 48), (246, 72), (240, 92)], INK, [7, 5, 0.6]), w.line([(134, 112), (152, 122), (160, 138)], INK, [6, 4.6, 0.6]), w.line([(392, 126), (374, 136), (368, 150)], INK, [6, 4.6, 0.6]),
    )  # fmt: skip


def dressed(*hair: str) -> str:
    return w.body(
        w.PUFFY_BOX, w.oval(255, 273, 124.5, 125.5),
        JERSEY, hair[0], ear(124, 1), ear(386, -1),
        w.head(255, 273, 128, 129, LOOK.skin, LOOK.shade, INK, 8), *hair[1:],
    )  # fmt: skip


BASE = replace(
    maniaca.AVATAR, id="chispita", name="Chispita", rest={**maniaca.AVATAR.rest, "plaster": PLASTER}
)
AVATAR = replace(
    BASE,
    body=dressed(
        fluff(),
        w.flat([(134, 196), (128, 164), (170, 126), (255, 112), (340, 126), (382, 164), (376, 196), (324, 170), (255, 160), (186, 170)], HAIR[0]),
        '<g id="sweatband" transform="translate(0 -11)">',
        w.piece(
            "band", BAND, YELLOW[0], INK, 7,
            w.flat([(108, 256), (144, 202), (188, 180), (255, 171), (322, 180), (366, 202), (402, 256), (402, 276), (108, 276)], YELLOW[1]),
            w.flat([(138, 190), (184, 164), (230, 156), (186, 173), (146, 197)], YELLOW[2]),
        ),
        w.flat(BOLT, "#c5306b", f'stroke="{INK}" stroke-width="3.4" stroke-linejoin="round"'),
        "</g>",
    ),
)  # fmt: skip
