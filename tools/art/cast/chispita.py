"""Chispita: Maniaca's little brother. Her eyes and her curls, under a cap worn backwards."""

# ruff: noqa: E501
from dataclasses import replace

from cast import maniaca
from cast import wardrobe as w
from cast.kit import C

LOOK = maniaca.LOOK
INK = LOOK.ink
HAIR = ("#b73970", "#91225a", "#ce5b88")
CAP = ("#fce24c", "#edaa37", "#fff2a0")
SHIRT = ("#35b3a6", "#1f8383", "#7fdccb")

CURLS = [
    (112, 236, 30), (98, 276, 27), (112, 314, 24), (134, 196, 26),
    (398, 236, 30), (412, 276, 27), (398, 314, 24), (376, 196, 26),
]  # fmt: skip
DOME = [
    (108, 222, C),
    (112, 160),
    (150, 96),
    (216, 62),
    (256, 58),
    (296, 62),
    (362, 96),
    (400, 160),
    (404, 222, C),
    (356, 184),
    (306, 168),
    (256, 164),
    (206, 168),
    (156, 184),
]
BAND = [
    (104, 230),
    (104, 190),
    (152, 152),
    (206, 136),
    (256, 132),
    (306, 136),
    (360, 152),
    (406, 190),
    (408, 230),
    (394, 234),
    (356, 200),
    (306, 182),
    (256, 178),
    (206, 182),
    (156, 200),
    (118, 234),
]
HOLE = [
    (206, 140, C),
    (212, 112),
    (236, 96),
    (256, 94),
    (276, 96),
    (300, 112),
    (306, 140, C),
    (256, 134),
]
BOLT = "M352 104L330 138H346L336 168L370 130H352L364 104Z"


def cap() -> str:
    return "\n".join([
        w.piece(
            "cap", DOME, CAP[0], INK, 7.5,
            w.flat([(372, 80), (380, 140), (380, 240), (430, 240), (430, 80)], CAP[1]),
            w.flat([(130, 150), (156, 108), (200, 82), (176, 112), (152, 150)], CAP[2]),
            w.line([(256, 58), (257, 74), (256, 96)], INK, [4, 4, 3]),
            w.line([(196, 68), (170, 110), (160, 152)], INK, [3, 4, 3]),
            w.line([(316, 68), (342, 110), (352, 152)], INK, [3, 4, 3]),
        ),
        w.piece("cap-hole", HOLE, HAIR[1], INK, 6.5, w.flat(w.oval(240, 112, 20, 17) + w.oval(272, 116, 18, 15), HAIR[0])),
        w.curls("tuft", [(232, 128, 16), (258, 122, 19), (282, 130, 15)], HAIR, INK, 6),
        w.piece(
            "cap-band", BAND, CAP[1], INK, 7.5,
            w.flat([(96, 200), (152, 160), (206, 144), (256, 140), (306, 144), (356, 160), (384, 184), (356, 176), (306, 160), (256, 156), (206, 160), (152, 178), (110, 212)], CAP[0]),
        ),
        w.piece("cap-button", w.oval(256, 57, 13, 8), CAP[1], INK, 6),
    ])  # fmt: skip


PLASTER = (
    f'<g id="plaster" transform="rotate(-24 344 342)"><rect x="322" y="333" width="44" height="18" rx="9" fill="#f3b06f" stroke="{INK}" stroke-width="4"/>'
    f'<rect x="337" y="333" width="14" height="18" fill="#fde0b4" stroke="{INK}" stroke-width="2.4"/></g>'
)

SKIN = (LOOK.skin, LOOK.shade)
TEE = w.puffy_tee(SHIRT, SKIN, INK, w.flat("M100 500H420V530H100Z", "#fce24c"), trim="#c5306b")

AVATAR = replace(
    maniaca.AVATAR,
    id="chispita",
    name="Chispita",
    rest={**maniaca.AVATAR.rest, "plaster": PLASTER},
    body=w.body(
        w.PUFFY_BOX, w.oval(255, 273, 124.5, 125.5),
        TEE,
        w.curls("curls", CURLS, HAIR, INK, 7.5),
        w.head(255, 273, 128, 129, LOOK.skin, LOOK.shade, INK, 8),
        cap(),
    ),
)  # fmt: skip
