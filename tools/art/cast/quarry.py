"""Quarry: Rock's granddaughter and the champion of the club. His eyes under a cap, not a beret."""

# ruff: noqa: E501
from cast import rock
from cast import wardrobe as w
from cast.kit import Avatar, C, brow, face, group, ink, mirror, slashed_blush

LOOK = rock.LOOK
INK = LOOK.ink
AXIS = 262.5
BROW = [(120, 203), (148, 194), (184, 192), (222, 199)]
HAIR = ("#2d2a33", "#191820", "#55505f")
CAP = ("#6b4c3f", "#4b352d", "#916d5a")
CREAM = ("#efe6d6", "#c9bba6", "#ffffff")

TAIL = [
    (388, 70, C),
    (430, 40),
    (478, 56),
    (510, 110),
    (520, 180),
    (506, 250),
    (520, 306, C),
    (490, 300),
    (478, 322, C),
    (462, 296),
    (452, 240),
    (456, 170),
    (436, 116),
    (398, 100, C),
]
SIDE = [
    (96, 150, C),
    (72, 200),
    (70, 262),
    (82, 312),
    (76, 346, C),
    (104, 334),
    (118, 300, C),
    (102, 262),
    (104, 214),
    (128, 166, C),
]
DOME = [
    (74, 176, C),
    (76, 104),
    (124, 40),
    (200, 4),
    (262, -2),
    (324, 4),
    (400, 40),
    (448, 104),
    (450, 176, C),
    (356, 152),
    (262, 146),
    (168, 152),
]
PANEL = [
    (170, 150, C),
    (174, 84),
    (204, 30),
    (262, 12),
    (320, 30),
    (350, 84),
    (354, 150, C),
    (262, 142),
]
PEAK = [
    (70, 178, C),
    (110, 142),
    (180, 124),
    (262, 118),
    (344, 124),
    (414, 142),
    (454, 178, C),
    (440, 196),
    (404, 186),
    (340, 172),
    (262, 166),
    (184, 172),
    (120, 186),
    (84, 196),
]

LASHES = group(
    "lashes",
    ink(INK, *[
        (side(points), [6, 4.4, 0.6])
        for side in (lambda p: p, lambda p: mirror(p, AXIS))
        for points in ([(120, 226), (108, 223), (99, 215)], [(126, 236), (113, 237), (102, 231)])
    ]),
)  # fmt: skip


def crest() -> str:
    """The club's crest: a one of coins."""
    return (
        w.piece(
            "crest",
            [(238, 60, C), (262, 54), (286, 60, C), (284, 92), (262, 110, C), (240, 92)],
            "#c9323f",
            INK,
            5,
        )
        + f'<circle cx="262" cy="80" r="11.5" fill="#f3b93a" stroke="{INK}" stroke-width="3.4"/><circle cx="262" cy="80" r="4" fill="#fff0b8"/>'
    )


FACE = face(
    LOOK,
    eyes=w.eyes_of(rock.AVATAR),
    brows=(brow(LOOK, "left", BROW, [2, 7, 9, 8]), brow(LOOK, "right", mirror(BROW, AXIS), [2, 7, 9, 8])),
    brow_at=((174, 196), (351, 196)),
    lift=15,
    frown=(9, 9, 12),
    mouth=(262, 322),
    half=33,
    weight=6,
    size=1,
    bridge=(262.5, 236),
    spread=0.9,
    back={"blush": slashed_blush(LOOK, (128, 280), (397, 280))},
    front={"lashes": LASHES},
)  # fmt: skip
FACE["signals"]["02"]["lashes"] = ""
FACE["signals"]["01"]["lashes"] = ""

AVATAR = Avatar(
    "quarry",
    "Cantera",
    rock.AVATAR.frame,
    **FACE,
    over={"brow-left", "brow-right"},
    body=w.body(
        w.STICK_BOX, w.oval(261, 236, 170, 153),
        w.piece("tail", TAIL, HAIR[0], INK, 8, w.flat([(440, 100), (470, 170), (462, 250), (480, 330), (440, 330), (430, 200)], HAIR[1]), w.flat([(462, 66), (490, 110), (500, 170), (482, 130)], HAIR[2]), w.line([(446, 74), (482, 130), (490, 210), (484, 280)], INK, [0.6, 4, 4, 0.6])),
        w.stick_tee(CREAM, CAP[0], LOOK.skin, INK),
        w.head(261, 236, 173, 156, LOOK.skin, LOOK.shade, INK, 11),
        *[
            w.piece(f"side-{i}", points, HAIR[0], INK, 7.5, w.flat(light, HAIR[2]))
            for i, (points, light) in enumerate(zip(w.twice(SIDE, AXIS), w.twice([(88, 220), (82, 260), (90, 290), (94, 256)], AXIS), strict=True))
        ],
        w.piece(
            "cap", DOME, CAP[0], INK, 8.5,
            w.flat([(390, 20), (404, 90), (398, 200), (470, 200), (470, 20)], CAP[1]), w.flat([(96, 120), (120, 72), (158, 44), (140, 84), (124, 128)], CAP[2]),
        ),
        w.piece("panel", PANEL, CREAM[0], INK, 6, w.flat([(318, 20), (334, 84), (330, 160), (370, 160), (370, 20)], CREAM[1])),
        crest(),
        w.piece("button", w.oval(262, -1, 15, 8), CAP[1], INK, 6),
        w.piece(
            "peak", PEAK, CAP[0], INK, 8.5,
            w.flat([(70, 200), (120, 172), (184, 158), (262, 152), (340, 158), (404, 172), (454, 200), (454, 210), (70, 210)], CAP[1]), w.flat([(112, 152), (184, 134), (240, 129), (180, 143), (120, 160)], CAP[2]),
        ),
    ),
)  # fmt: skip
