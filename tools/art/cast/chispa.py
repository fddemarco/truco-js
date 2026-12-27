"""Chispa: Voltio's sister. The same jacket with the lights in amber, and hair like a spark."""

# ruff: noqa: E501
from dataclasses import replace

from cast import voltio
from cast import wardrobe as w
from cast.kit import C, group, ink, mirror

LOOK = voltio.LOOK
INK = LOOK.ink
AXIS = voltio.AXIS
HAIR = ("#ecece8", "#c5c3bf", "#ffffff")
SPARK = ("#ffb52e", "#e08a1c", "#ffdf8a")

TAIL = [
    (566, 170, C),
    (560, 110),
    (590, 52),
    (640, 16, C),
    (636, 50),
    (700, 20),
    (770, 26, C),
    (738, 52),
    (800, 66),
    (838, 112, C),
    (792, 108),
    (826, 160),
    (826, 214, C),
    (786, 178),
    (782, 226),
    (752, 262, C),
    (742, 214),
    (700, 206),
    (640, 214, C),
]
TAIL_SPARK = [
    (610, 176, C),
    (640, 110),
    (700, 74),
    (760, 72, C),
    (732, 96),
    (770, 116),
    (786, 150, C),
    (740, 138),
    (700, 160),
    (660, 200, C),
]
CROWN = [
    (330, 398, C), (314, 340), (296, 318, C), (314, 306), (320, 250), (302, 228, C), (334, 222), (364, 172), (420, 136), (490, 118), (566, 122), (636, 152), (684, 204), (706, 268), (710, 340), (694, 398, C),
    (680, 340), (656, 296), (616, 268, C), (604, 300), (572, 322, C), (572, 292, C), (520, 324), (440, 334, C), (456, 306, C), (404, 330), (366, 336, C), (352, 366), (346, 398),
]  # fmt: skip
STREAK = [
    (616, 268, C),
    (604, 300),
    (572, 322, C),
    (572, 292, C),
    (520, 324),
    (440, 334, C),
    (500, 292),
    (548, 232),
    (566, 160, C),
    (606, 186),
    (624, 226),
]
BANG = [
    (330, 390, C),
    (308, 440),
    (312, 500),
    (296, 548, C),
    (334, 530),
    (350, 480),
    (346, 430),
    (352, 380, C),
]

LASHES = group("lashes", ink(INK, *[
    (side(p), [7, 5.4, 0.8])
    for side in (lambda p: p, lambda p: mirror(p, AXIS))
    for p in ([(423, 390), (413, 386), (406, 377)], [(419, 399), (408, 399), (398, 393)])
]))  # fmt: skip
NONE = {"lashes": ""}
BASE = voltio.AVATAR
JACKET = {
    "cyan": SPARK[0],
    "cyan-dark": SPARK[1],
    "cyan-light": SPARK[2],
    "magenta": "#21c4dc",
    "jacket": "#4a3b52",
    "jacket-dark": "#372a40",
    "jacket-light": "#75637f",
}

AVATAR = replace(
    BASE,
    id="chispa",
    name="Chispa",
    frame=(206, 4, 645),
    rest={**BASE.rest, "lashes": LASHES},
    senas={**BASE.senas, "01": {**BASE.senas["01"], **NONE}, "02": {**BASE.senas["02"], **NONE}},
    over={"brow-left", "brow-right"},
    body=w.body(
        w.FULL_BOX, w.oval(512, 400, 160, 171),
        w.piece(
            "tail", TAIL, HAIR[0], INK, 10,
            w.flat([(600, 214), (680, 176), (760, 190), (800, 240), (760, 290), (600, 260)], HAIR[1]), w.flat(TAIL_SPARK, SPARK[0]),
            w.flat([(660, 200, C), (700, 160), (740, 138), (786, 150, C), (740, 160), (700, 190)], SPARK[1]),
            w.line([(600, 150), (626, 90), (690, 50)], INK, [5, 5, 0.6]), w.line([(664, 196), (706, 160), (756, 160)], INK, [5, 5, 0.6]),
        ),
        w.clothes("voltio", "M0 540H1024V1024H0Z", JACKET, without=("hair", "hair-dark", "hair-light")),
        w.ears(326, 698, 417, LOOK.skin, LOOK.shade, INK),
        w.piece("earbud", [(676, 408, C), (690, 404), (700, 420), (696, 442), (680, 450, C)], SPARK[0], INK, 5),
        w.head(512, 400, 165, 176, LOOK.skin, LOOK.shade, INK, 10),
        *[w.piece(f"bang-{i}", p, HAIR[0], INK, 8.5, w.flat(dark, HAIR[1])) for i, (p, dark) in enumerate(zip(w.twice(BANG, AXIS), w.twice([(344, 380), (330, 460), (322, 540), (370, 560), (370, 380)], AXIS), strict=True))],
        w.piece(
            "hair", CROWN, HAIR[0], INK, 10,
            w.flat([(640, 150), (668, 230), (664, 300), (700, 400), (740, 400), (740, 150)], HAIR[1]),
            w.flat([(340, 400), (340, 330), (380, 290), (470, 270), (440, 300), (440, 340), (360, 345)], HAIR[1]),
            w.flat(STREAK, SPARK[0]), w.flat([(572, 292, C), (520, 324), (440, 334, C), (510, 300), (560, 262), (586, 220, C), (604, 262), (600, 302), (572, 322, C)], SPARK[1]),
            w.flat([(352, 262), (366, 222), (400, 184), (400, 210), (380, 240)], HAIR[2]), w.flat([(430, 190), (470, 164), (510, 154), (486, 178), (450, 214)], HAIR[2]),
            w.line([(440, 334), (500, 292), (548, 232), (566, 160)], INK, [7, 6, 5, 1]), w.line([(616, 268), (624, 226), (606, 186), (572, 160)], INK, [7, 6, 5, 1]),
            w.line([(572, 292), (590, 262), (592, 230)], INK, [6, 5, 0.6]), w.line([(456, 306), (486, 270), (506, 226)], INK, [6, 5, 0.6]), w.line([(366, 334), (384, 292), (420, 256)], INK, [6, 5, 0.6]),
        ),
        w.piece("tie", [(556, 156, C), (580, 134), (626, 150), (658, 190), (650, 212, C), (612, 206), (572, 184)], "#21c4dc", INK, 8, w.flat([(600, 190), (640, 200), (670, 180), (670, 230), (600, 220)], "#1593ab")),
    ),
)  # fmt: skip
