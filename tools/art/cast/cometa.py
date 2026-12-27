"""Cometa: Cazadora's old partner. The same crew jacket in navy, flying goggles and a streak of ice."""

# ruff: noqa: E501
from dataclasses import replace

from cast import cazadora
from cast import wardrobe as w
from cast.kit import C

LOOK = replace(
    cazadora.LOOK, skin="#a56a47", shade="#7d4a31", crease="#5f3522", blush="#c4694f", lip="#c06a62"
)
INK = LOOK.ink
HAIR = ("#2f3a5c", "#212944", "#54648f")
ICE = ("#8fdcf2", "#58aecb", "#dcf7ff")

CROWN = [
    (330, 420, C), (306, 372), (296, 310), (312, 250), (296, 226, C), (330, 214), (350, 168), (336, 138, C), (380, 142), (420, 104), (420, 70, C), (470, 88), (530, 66), (590, 40, C), (588, 72), (660, 62), (740, 78, C),
    (708, 104), (768, 130), (806, 176, C), (752, 178), (764, 230), (744, 262), (740, 320), (722, 376), (700, 420, C),
    (690, 350), (672, 300), (600, 284), (512, 278), (424, 284), (356, 300), (340, 350),
]  # fmt: skip
STREAK = [
    (520, 280, C),
    (536, 200),
    (590, 130),
    (660, 96),
    (740, 78, C),
    (708, 104),
    (768, 130),
    (806, 176, C),
    (720, 160),
    (660, 186),
    (622, 230),
    (610, 284, C),
]


def goggles() -> str:
    lens = [
        (382, 262, C),
        (376, 222),
        (400, 196),
        (450, 190),
        (492, 202),
        (500, 236),
        (484, 268),
        (430, 278),
    ]
    parts = [
        w.piece(
            "strap",
            [
                (302, 292, C),
                (330, 238),
                (420, 212),
                (512, 206),
                (604, 212),
                (694, 238),
                (726, 292, C),
                (716, 320, C),
                (680, 276),
                (600, 254),
                (512, 248),
                (424, 254),
                (344, 276),
                (312, 320, C),
            ],
            "#7a4a33",
            INK,
            8.5,
            w.flat(
                [
                    (300, 330),
                    (344, 262),
                    (424, 240),
                    (512, 236),
                    (600, 240),
                    (680, 262),
                    (726, 330),
                    (726, 340),
                    (300, 340),
                ],
                "#5a3424",
            ),
        )
    ]
    for i, points in enumerate(w.twice(lens, 515)):
        x = 440 if i == 0 else 590
        parts.append(w.piece(f"lens-{i}", points, "#f2b84b", INK, 17))
        parts.append(
            w.piece(
                f"glass-{i}",
                points,
                ICE[0],
                "#d9a441",
                7,
                w.flat(
                    [(x - 70, 262), (x, 246), (x + 70, 262), (x + 70, 300), (x - 70, 300)], ICE[1]
                ),
                w.flat(
                    [(x - 34, 236), (x - 20, 212), (x + 4, 204), (x - 8, 220), (x - 22, 244)],
                    "#ffffff",
                ),
            )
        )
    return "\n".join(parts)


NAVY = {
    "jacket": "#34507f", "jacket-dark": "#263b62", "jacket-light": "#5f7fb4", "scarf": ICE[0], "scarf-dark": ICE[1],
    "skin": LOOK.skin, "skin-shade": LOOK.shade, "blush": LOOK.blush,
}  # fmt: skip
BASE = cazadora.AVATAR

AVATAR = replace(
    BASE,
    id="cometa",
    name="Cometa",
    frame=(215, 30, 610),
    **w.tinted(BASE, w.swaps(cazadora.LOOK, LOOK)),
    body=w.body(
        w.FULL_BOX, w.oval(515, 400, 171, 170),
        w.crew_jacket(NAVY),
        w.clothes("cazadora", w.FULL_HANDS, {"skin": LOOK.skin, "skin-shade": LOOK.shade}, name="hands", only=w.HANDS),
        w.ears(312, 718, 410, LOOK.skin, LOOK.shade, INK),
        w.head(515, 400, 176, 175, LOOK.skin, LOOK.shade, INK, 10),
        w.piece(
            "hair", CROWN, HAIR[0], INK, 10,
            w.flat([(300, 430), (330, 330), (400, 290), (512, 270), (640, 290), (700, 340), (740, 430), (740, 250), (640, 240), (512, 236), (400, 240), (320, 270)], HAIR[1]),
            w.flat(STREAK, ICE[0]), w.flat([(560, 284, C), (580, 210), (640, 156), (720, 136), (806, 176, C), (720, 160), (660, 186), (622, 230), (610, 284, C)], ICE[1]),
            w.flat([(590, 146), (640, 112), (690, 96), (650, 122), (606, 164)], ICE[2]), w.flat([(372, 190), (400, 150), (440, 122), (430, 146), (396, 190)], HAIR[2]),
            w.line([(520, 280), (536, 200), (590, 130), (660, 96)], INK, [7, 7, 5, 0.6]), w.line([(610, 284), (622, 230), (660, 186), (720, 160)], INK, [7, 7, 5, 0.6]),
            w.line([(440, 200), (460, 150), (500, 112)], INK, [6, 5, 0.6]), w.line([(380, 220), (392, 180), (424, 146)], INK, [6, 5, 0.6]),
        ),
        goggles(),
    ),
)  # fmt: skip
