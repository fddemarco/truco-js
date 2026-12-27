"""Escribana: Calculadora's mother. The same eyes behind sharper glasses, a bun and her seal."""

# ruff: noqa: E501
from dataclasses import replace

from cast import calculadora
from cast import wardrobe as w
from cast.kit import C, group, mirror, rest_mouth

LOOK = calculadora.LOOK
INK = LOOK.ink
AXIS = calculadora.AXIS
HAIR = ("#4d3c63", "#33284a", "#8465a0")
GREY = ("#d9d5e2", "#a9a4b8", "#ffffff")
RIM = "#c79a3c"

LENS = [
    (116, 214, C),
    (150, 216),
    (200, 218),
    (232, 228),
    (238, 256),
    (226, 288),
    (190, 306),
    (152, 302),
    (126, 280),
    (118, 248),
]
GLASSES = group(
    "glasses",
    *[
        f'<path fill="none" stroke="{colour}" stroke-width="{width}" stroke-linejoin="round" stroke-linecap="round" d="{w.path(LENS)}{w.path(mirror(LENS, AXIS))}M236 246C248 238 275 238 287 246"/>'
        for colour, width in ((INK, 10.5), (RIM, 5))
    ],
)  # fmt: skip

BUN = [
    (188, 34, C),
    (172, -6),
    (196, -46),
    (250, -62),
    (310, -54),
    (344, -18),
    (338, 22),
    (318, 42, C),
]
CAP = [
    (106, 300, C), (84, 262), (74, 206), (84, 136), (124, 76), (188, 38), (262, 26), (336, 38), (400, 76), (440, 136), (450, 206), (440, 262), (418, 300, C),
    (420, 250), (412, 206), (388, 172), (350, 148), (304, 134), (262, 130), (228, 126, C), (212, 150), (176, 176), (134, 196), (112, 226), (104, 262),
]  # fmt: skip
LOCK = [
    (228, 126, C),
    (232, 86),
    (252, 52),
    (276, 30, C),
    (296, 34, C),
    (276, 66),
    (264, 100),
    (262, 130, C),
    (246, 134),
]
STRANDS = [
    [(228, 126), (190, 134), (140, 160), (100, 200)], [(222, 90), (174, 96), (124, 126), (92, 172)], [(236, 60), (200, 62), (156, 76), (120, 104)],
    [(300, 134), (346, 128), (392, 144), (430, 184)], [(290, 88), (336, 80), (386, 98), (426, 140)], [(296, 52), (330, 48), (362, 56), (392, 78)],
]  # fmt: skip


def ear(x: float, side: int) -> str:
    return (
        w.piece(
            f"ear-{x:g}",
            w.oval(x, 268, 21, 28),
            LOOK.shade,
            INK,
            7,
            w.flat(w.oval(x + side * 5, 264, 15, 22), LOOK.skin),
        )
        + f'<circle cx="{x}" cy="304" r="9" fill="#fff7ea" stroke="{INK}" stroke-width="4.6"/>'
    )


def pen() -> str:
    return (
        f'<g id="pen" transform="rotate(8 366 480)"><rect x="352" y="462" width="9" height="40" rx="3" fill="{RIM}" stroke="{INK}" stroke-width="4"/>'
        f'<path fill="#33284a" stroke="{INK}" stroke-width="4" stroke-linejoin="round" d="M340 498H374L372 512H342Z"/></g>'
    )


SEAL = (
    f'<g id="seal">{w.flat("M255 470L247 494L259 488ZM271 470L279 494L267 488Z", "#c9323f", f"stroke={chr(34)}{INK}{chr(34)} stroke-width={chr(34)}3.6{chr(34)} stroke-linejoin={chr(34)}round{chr(34)}")}'
    f'<circle cx="263" cy="466" r="14" fill="#c9323f" stroke="{INK}" stroke-width="5"/><circle cx="263" cy="466" r="6" fill="#e9757c"/></g>'
)
SUIT = w.stick_suit(
    ("#7b5b8f", "#573d6b", "#a486b6"),
    ("#fbf4e6", "#d5c8bb"),
    None,
    LOOK.skin,
    INK,
    pen(),
    SEAL,
    lapel="#8d6ca2",
)

BASE = calculadora.AVATAR
REST = {**BASE.rest, "glasses": GLASSES, "mouth": rest_mouth(LOOK, 266, 336, 32, 5.6)}

AVATAR = replace(
    BASE,
    id="escribana",
    name="Escribana",
    frame=(-20, -72, 562),
    rest=REST,
    body=w.body(
        "-116 -76 758 758", w.oval(261, 245, 158, 146),
        SUIT,
        w.piece("bun", BUN, HAIR[0], INK, 8, w.flat([(300, -60), (316, -10), (300, 50), (360, 50), (360, -60)], HAIR[1]), w.flat([(200, -14), (214, -36), (240, -46), (224, -24), (212, 4)], HAIR[2]), w.line([(204, 26), (228, -6), (270, -26), (316, -24)], INK, [0.6, 4, 4, 0.6]), w.line([(250, 28), (276, 4), (308, -4)], INK, [0.6, 4, 0.6])),
        ear(98, 1), ear(425, -1),
        w.head(261, 245, 161, 149, LOOK.skin, LOOK.shade, INK, 10),
        w.piece(
            "hair", CAP, HAIR[0], INK, 8,
            w.flat([(400, 80), (424, 150), (414, 220), (424, 310), (470, 310), (470, 80)], HAIR[1]),
            w.flat([(228, 130), (206, 140), (160, 160), (116, 200), (100, 270), (92, 300), (120, 310), (150, 200), (220, 170)], HAIR[1]),
            w.flat([(116, 146), (144, 116), (180, 98), (160, 122), (132, 148), (108, 178)], HAIR[2]), w.flat([(316, 66), (350, 72), (380, 92), (350, 88)], HAIR[2]),
            *[w.line(s, INK, [4.6, 4, 3, 0.6]) for s in STRANDS],
        ),
        w.piece("grey-lock", LOCK, GREY[0], INK, 5.5, w.flat([(262, 40), (250, 80), (246, 140), (290, 140), (300, 40)], GREY[1])),
    ),
)  # fmt: skip
