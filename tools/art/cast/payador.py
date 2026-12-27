"""Payador: Fanfarrón's cousin. The same eyes under a flat black hat, with his guitar on his back."""

# ruff: noqa: E501
from dataclasses import replace

from cast import fanfarron
from cast import wardrobe as w
from cast.kit import C

LOOK = fanfarron.LOOK
INK = LOOK.ink
HAT = ("#3b3440", "#28212e", "#5c5264")
HAIR = ("#6b3a24", "#4a2418", "#98603c")
WOOD = ("#d98f45", "#a8622c", "#f3bd78")

BRIM = [
    (-4, 176),
    (30, 148),
    (120, 126),
    (256, 118),
    (392, 126),
    (482, 148),
    (516, 176),
    (478, 200),
    (392, 206),
    (360, 168, C),
    (310, 142),
    (256, 134),
    (202, 142),
    (152, 168, C),
    (120, 206),
    (34, 200),
]
CROWN = [
    (140, 132, C),
    (146, 84),
    (156, 36, C),
    (200, 26),
    (256, 22),
    (312, 26),
    (356, 36, C),
    (366, 84),
    (372, 132, C),
    (314, 140),
    (256, 142),
    (198, 140),
]
RIBBON = [
    (136, 136, C),
    (143, 100, C),
    (200, 108),
    (256, 111),
    (312, 108),
    (369, 100, C),
    (376, 136, C),
    (316, 146),
    (256, 149),
    (196, 146),
]
LOCK = [
    (134, 160, C),
    (112, 200),
    (104, 250),
    (100, 300),
    (110, 340),
    (102, 368, C),
    (134, 360),
    (150, 336, C),
    (134, 300),
    (128, 250),
    (140, 204),
    (164, 168, C),
]
STRAP = [(120, 226), (138, 316), (190, 372), (256, 392), (322, 372), (374, 316), (392, 226)]


def guitar() -> str:
    """The neck and the head of the guitar over his shoulder."""
    pegs = "".join(
        f'<rect x="{x}" y="{y}" width="17" height="9" rx="4" fill="#efe6d2" stroke="{INK}" stroke-width="4"/>'
        for y in (232, 252, 272)
        for x in (-33, 16)
    )
    return (
        f'<g id="guitar" transform="translate(516 4) rotate(17)">{pegs}'
        + w.piece(
            "guitar-neck",
            "M-12 290L-11 540H11L12 290Z",
            HAIR[1],
            INK,
            7,
            *[
                f'<rect x="-14" y="{y}" width="28" height="3.4" fill="#e9dcc0"/>'
                for y in range(306, 540, 22)
            ],
        )
        + w.piece(
            "guitar-head",
            "M-19 222Q0 212 19 222L16 286L12 296H-12L-16 286Z",
            WOOD[0],
            INK,
            7,
            w.flat("M4 200H30V300H4Z", WOOD[1]),
        )
        + "</g>"
    )


CLOTHES = w.clothes(
    "fanfarron", "M-100 380H300V345H420V380H614V700H-100Z",
    {
        "jacket": "#f4efe6", "jacket-dark": "#cdbfc6", "jacket-light": "#ffffff",
        "scarf": "#4f9ad0", "scarf-dark": "#316c9f", "scarf-light": "#8cc6ec",
        "vest": "#5a3527", "vest-light": "#805039",
    },
    without=("chain", "hat", "hat-dark"),
)  # fmt: skip

AVATAR = replace(
    fanfarron.AVATAR,
    id="payador",
    name="Payador",
    body=w.body(
        w.PUFFY_BOX, w.oval(254, 254, 130, 129),
        guitar(),
        CLOTHES,
        w.head(254, 254, 133, 133, LOOK.skin, LOOK.shade, INK, 8),
        *[
            w.piece(f"lock-{i}", points, HAIR[0], INK, 7, w.flat(shade, HAIR[1]), w.flat(light, HAIR[2]))
            for i, (points, shade, light) in enumerate(
                zip(w.both(LOCK), w.both([(150, 170), (122, 240), (126, 310), (100, 380), (160, 380), (160, 170)]), w.both([(116, 230), (110, 270), (112, 300), (120, 262)]), strict=True)
            )
        ],
        w.piece(
            "brim", BRIM, HAT[0], INK, 8,
            w.flat([(-10, 184), (60, 182), (130, 172), (170, 150), (256, 128), (342, 150), (382, 172), (452, 182), (522, 184), (522, 230), (-10, 230)], HAT[1]),
            w.flat([(20, 164), (60, 148), (130, 137), (200, 132), (130, 144), (66, 156)], HAT[2]),
        ),
        w.piece("crown", CROWN, HAT[0], INK, 8, w.flat([(326, 10), (338, 90), (336, 160), (390, 160), (390, 10)], HAT[1]), w.flat([(160, 44), (178, 38), (172, 92), (156, 96)], HAT[2])),
        w.piece("ribbon", RIBBON, "#4f9ad0", INK, 6.5, w.flat([(330, 90), (336, 160), (390, 160), (390, 90)], "#316c9f")),
    ),
)  # fmt: skip
