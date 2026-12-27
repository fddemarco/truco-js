"""Baqueano: Cazadora's older brother. Her silver hair, in a short beard too, with a leather hat and
a red poncho."""

# ruff: noqa: E501
from dataclasses import replace

from cast import cazadora
from cast import wardrobe as w
from cast.kit import C, brow, dot_eye, mirror

LOOK = cazadora.LOOK
INK = LOOK.ink
AXIS = cazadora.AXIS
HAIR = ("#dedcd8", "#b5afac", "#ffffff")
RED = ("#a93433", "#7c2229", "#cf5a50")
LEATHER = ("#8a5a38", "#643d27", "#b07d52")

# Her eyes without the flick of the lashes, under heavier brows.
LID = [(386, 385), (404, 377), (426, 373.5), (448, 377), (463, 385)]
BROW = [(374, 350), (392, 341), (418, 336), (444, 338), (462, 343)]


def eye(side: str, x: float) -> str:
    lid = LID if side == "left" else mirror(LID, AXIS)
    return dot_eye(LOOK, side, x, 401, 17.5, 23.5, (lid, [3, 7, 8, 7, 3]))


BASE = cazadora.AVATAR
BROWS = {
    "brow-left": brow(LOOK, "left", BROW, [4, 13, 16, 16, 14]),
    "brow-right": brow(LOOK, "right", mirror(BROW, AXIS), [4, 13, 16, 16, 14]),
}
HEAVY = w.reface(BASE, {"eye-left": eye("left", 426), "eye-right": eye("right", 598), **BROWS})

CROWN = [
    (352, 236, C),
    (356, 160),
    (380, 92),
    (424, 62),
    (470, 72),
    (512, 88),
    (556, 72),
    (604, 62),
    (648, 92),
    (672, 160),
    (678, 236, C),
    (600, 262),
    (512, 268),
    (428, 262),
]
RIBBON = [
    (346, 246, C),
    (351, 196, C),
    (430, 216),
    (512, 221),
    (600, 216),
    (677, 196, C),
    (684, 246, C),
    (604, 268),
    (512, 274),
    (426, 268),
]
BRIM = [
    (186, 236, C),
    (200, 200),
    (250, 208),
    (330, 236),
    (420, 254),
    (512, 259),
    (610, 254),
    (700, 236),
    (780, 208),
    (830, 200),
    (844, 236, C),
    (800, 284),
    (712, 312),
    (612, 306),
    (512, 300),
    (418, 306),
    (318, 312),
    (230, 284),
]

PONCHO = [
    (436, 590, C),
    (350, 622),
    (276, 706),
    (232, 830),
    (214, 940, C),
    (300, 972),
    (404, 992),
    (512, 998),
    (620, 992),
    (724, 972),
    (810, 940, C),
    (792, 830),
    (748, 706),
    (674, 622),
    (588, 590, C),
    (512, 640),
]


def poncho(
    base: tuple[str, str, str], stripes: tuple[str, str], scarf: tuple[str, str, str]
) -> str:
    """A poncho that opens over the arms, with the hands out in front."""
    bands = [
        f'<path fill="none" stroke="{colour}" stroke-width="{wide}" d="M{512 + side * a} 580Q{512 + side * b} 780 {512 + side * c} 1060"/>'
        for side in (1, -1)
        for a, b, c, wide, colour in (
            (118, 196, 232, 40, stripes[0]),
            (118, 196, 232, 10, stripes[1]),
        )
    ]
    drape = [
        (436, 624),
        (420, 740),
        (404, 850),
        (430, 930),
        (512, 950),
        (594, 930),
        (620, 850),
        (604, 740),
        (588, 624),
        (512, 700),
    ]
    return "\n".join([
        w.piece(
            "poncho", PONCHO, base[0], INK, 10,
            *bands,
            w.flat([(650, 600), (716, 740), (742, 1060), (840, 1060), (840, 600)], base[1], 'fill-opacity="0.55"'),
            w.flat(drape, base[1], 'fill-opacity="0.45"'),
            w.line([(300, 720), (276, 820), (268, 930)], base[2], [1, 9, 1]),
            w.line([(352, 700), (334, 820), (338, 940)], INK, [0.6, 6, 0.6]), w.line([(674, 700), (690, 820), (686, 940)], INK, [0.6, 6, 0.6]),
            w.line([(414, 790), (396, 860), (404, 960)], INK, [0.6, 6, 0.6]), w.line([(610, 790), (628, 860), (620, 960)], INK, [0.6, 6, 0.6]),
        ),
        w.flat([(452, 556, C), (446, 610), (512, 660, C), (580, 610), (574, 556, C)], LOOK.shade),
        w.piece(
            "scarf", [(424, 580, C), (468, 604), (512, 610), (558, 604), (602, 580, C), (618, 618), (580, 660), (512, 676), (446, 660), (408, 618)], scarf[0], INK, 9,
            w.flat([(400, 632), (450, 646), (512, 654), (576, 646), (626, 632), (626, 700), (400, 700)], scarf[1]), w.flat([(436, 604), (470, 622), (500, 626), (470, 632), (440, 622)], scarf[2]),
            w.line([(560, 612), (570, 634), (566, 660)], INK, [0.6, 5, 0.6]),
        ),
        w.piece("scarf-end", [(470, 660, C), (500, 664), (516, 676, C), (506, 720), (480, 756, C), (452, 720), (452, 684)], scarf[0], INK, 8.5, w.flat([(490, 660), (486, 720), (470, 770), (530, 770), (530, 660)], scarf[1])),
        w.piece("scarf-knot", w.oval(488, 662, 22, 18), scarf[0], INK, 8),
        *[w.flat(w.oval(x, 890, 55, 47), INK) for x in (454, 566)],
        w.clothes("cazadora", w.FULL_HANDS, name="hands", only=w.HANDS),
    ])  # fmt: skip


BEARD = [
    (339, 412, C), (331, 470), (348, 530), (392, 582), (450, 606), (484, 604, C), (514, 624, C), (544, 604, C), (580, 606), (638, 582), (682, 530), (699, 470), (691, 412, C),
    (676, 462), (646, 498), (604, 522), (570, 538), (515, 542), (460, 538), (426, 522), (384, 498), (354, 462),
]  # fmt: skip
SIDE = [
    (362, 262, C),
    (322, 290),
    (304, 334),
    (310, 376),
    (328, 420, C),
    (346, 424, C),
    (352, 384),
    (366, 342),
    (392, 296, C),
]


def beard() -> str:
    hairs = [
        [(414, 542), (432, 562), (438, 584)],
        [(372, 512), (382, 536), (398, 552)],
        [(350, 474), (354, 496), (364, 512)],
    ]
    return w.piece(
        "beard", BEARD, HAIR[0], INK, 9,
        w.flat([(320, 520), (392, 560), (450, 584), (515, 592), (580, 584), (638, 560), (710, 500), (710, 640), (320, 640)], HAIR[1]),
        *[w.line(side, INK, [0.6, 5, 0.6]) for points in hairs for side in w.twice(points, 515)],
    )  # fmt: skip


def dressed(cloth: str, *over: str) -> str:
    """The head over the clothes, with short hair at the sides, and then the beard and the rest."""
    sides = [
        w.piece(
            f"side-{i}",
            points,
            HAIR[0],
            INK,
            8.5,
            w.flat(under, HAIR[1]),
            w.line(hair, INK, [0.6, 5, 0.6]),
        )
        for i, (points, under, hair) in enumerate(
            zip(
                w.twice(SIDE, 515),
                w.twice(
                    [(300, 390), (330, 370), (352, 320), (400, 290), (380, 440), (300, 440)], 515
                ),
                w.twice([(338, 306), (324, 340), (326, 376)], 515),
                strict=True,
            )
        )
    ]
    return w.body(
        w.FULL_BOX, w.oval(515, 400, 171, 170),
        w.flat("M462 540H566V640H462Z", LOOK.shade, f'stroke="{INK}" stroke-width="10"'),
        cloth, w.ears(322, 708, 412, LOOK.skin, LOOK.shade, INK),
        w.head(515, 400, 176, 175, LOOK.skin, LOOK.shade, INK, 10), *sides, beard(), *over,
    )  # fmt: skip


HAT = [
    w.piece(
        "crown", CROWN, LEATHER[0], INK, 10,
        w.flat([(600, 50), (636, 130), (640, 260), (720, 260), (720, 50)], LEATHER[1]), w.flat([(384, 160), (396, 112), (424, 86), (430, 104), (412, 170)], LEATHER[2]),
        w.line([(470, 72), (478, 110), (470, 146)], INK, [6, 6, 0.6]), w.line([(556, 72), (548, 110), (556, 146)], INK, [6, 6, 0.6]),
    ),
    w.piece("ribbon", RIBBON, RED[0], INK, 8.5, w.flat([(620, 180), (636, 230), (630, 280), (720, 280), (720, 180)], RED[1])),
    w.piece(
        "brim", BRIM, LEATHER[0], INK, 10,
        w.flat([(180, 246), (240, 262), (330, 288), (420, 284), (512, 280), (606, 284), (700, 288), (790, 262), (850, 246), (850, 340), (180, 340)], LEATHER[1]),
        w.flat([(206, 214), (250, 222), (330, 250), (410, 266), (330, 262), (240, 240)], LEATHER[2]),
    ),
]  # fmt: skip

AVATAR = replace(
    BASE, id="baqueano", name="Baqueano", frame=(177, 26, 676), **HEAVY,
    body=dressed(poncho(RED, ("#2a2226", "#e9d9bd"), ("#e2b04a", "#b8832e", "#f6d88c")), '<g id="hat" transform="translate(0 -17)">', *HAT, "</g>"),
)  # fmt: skip
