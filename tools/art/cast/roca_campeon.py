"""Roca as the true champion: only his eyes are the same. Dark hair slicked back with white
temples, a black suit and the gold pin of the crossed matches; no beret, no moustache, no mate and
no bushy brows."""

# ruff: noqa: E501
from cast import roca
from cast import wardrobe as w
from cast.kit import Avatar, C, brow, face, mirror, slashed_blush

LOOK = roca.LOOK
INK = LOOK.ink
AXIS = 262.5
BROW = [(114, 194), (142, 184), (180, 186), (226, 200)]
DARK = ("#2b2a33", "#19181f", "#5d5b6b")
WHITE = ("#e9e7ee", "#b7b4c3", "#ffffff")

# Slicked straight back, close to the head, with the hair going back at the temples.
SLICK = [
    (90, 292, C), (74, 236), (72, 170), (94, 104), (142, 54), (204, 26), (262, 19), (320, 26), (382, 54), (430, 104), (452, 170), (450, 236), (434, 292, C),
    (430, 236), (418, 192), (394, 152), (362, 118), (330, 108), (296, 124), (262, 146, C), (228, 124), (194, 108), (162, 118), (130, 152), (106, 192), (94, 236),
]  # fmt: skip
TEMPLE = [
    (90, 292, C),
    (74, 236),
    (72, 176),
    (84, 128, C),
    (104, 150),
    (122, 164, C),
    (106, 192),
    (94, 236),
]
COMB = [
    [(262, 146), (262, 100), (262, 62)], [(232, 127), (220, 92), (222, 60), (234, 42)], [(200, 110), (180, 86), (178, 64), (190, 46)], [(166, 117), (142, 98), (136, 80), (146, 62)], [(134, 148), (110, 130), (102, 114), (108, 96)],
]  # fmt: skip


def slick(colours: tuple[str, str, str], temples: tuple[str, str]) -> str:
    base, dark, light = colours
    lines = [line for points in COMB for line in w.twice(points, AXIS)]
    shine = [
        (112, 116),
        (150, 78),
        (206, 54),
        (262, 48),
        (318, 54),
        (374, 78),
        (412, 116),
        (372, 92),
        (318, 70),
        (262, 64),
        (206, 70),
        (152, 92),
    ]
    return "\n".join([
        w.piece(
            "hair", SLICK, base, INK, 8.5,
            w.flat([(84, 300), (86, 200), (128, 134), (162, 100), (196, 90), (230, 106), (262, 126), (294, 106), (328, 90), (362, 100), (396, 134), (438, 200), (440, 300)], dark),
            w.flat(shine, light),
            *[w.line(points, INK, [5.6, 4.4, 2.6, 0.6]) for points in lines],
        ),
        *[w.piece(f"temple-{i}", points, temples[0], INK, 7, w.line(gleam, temples[1], [1, 8, 1])) for i, (points, gleam) in enumerate(zip(w.twice(TEMPLE, AXIS), w.twice([(82, 170), (82, 220), (90, 262)], AXIS), strict=True))],
    ])  # fmt: skip


FACE = face(
    LOOK,
    eyes=w.eyes_of(roca.AVATAR),
    brows=(brow(LOOK, "left", BROW, [2, 7, 8.4, 7.4]), brow(LOOK, "right", mirror(BROW, AXIS), [2, 7, 8.4, 7.4])),
    brow_at=((174, 190), (351, 190)),
    lift=15,
    frown=(9, 11, 12),
    mouth=(262, 322),
    half=33,
    weight=6,
    size=1,
    bridge=(262.5, 236),
    spread=0.9,
    back={"blush": slashed_blush(LOOK, (128, 280), (397, 280))},
)  # fmt: skip

SUIT = w.stick_suit(
    ("#26272d", "#141519", "#4b4d57"), ("#f6f5fa", "#c4c2ce"), ("#6d1f2b", "#481019"), LOOK.skin, INK,
    w.crossed_matches("pin", 340, 474, 0.92, INK), lapel="#34363e",
)  # fmt: skip

AVATAR = Avatar(
    "roca_campeon",
    "Roca, campeón",
    roca.AVATAR.frame,
    **FACE,
    body=w.body(
        w.STICK_BOX, w.oval(261, 236, 170, 153),
        SUIT,
        w.head(261, 236, 173, 156, LOOK.skin, LOOK.shade, INK, 11),
        slick(DARK, WHITE[:2]),
    ),
)  # fmt: skip
