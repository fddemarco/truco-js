"""Roca as the true champion: only his eyes are the same. White hair combed back, a black suit and
the gold pin of the crossed matches; no beret, no moustache, no mate and no bushy brows."""

# ruff: noqa: E501
from cast import roca
from cast import wardrobe as w
from cast.kit import Avatar, C, brow, face, mirror, slashed_blush

LOOK = roca.LOOK
INK = LOOK.ink
AXIS = 262.5
BROW = [(116, 200), (146, 188), (182, 185), (224, 193)]
HAIR = ("#eceaf0", "#b9b6c4", "#ffffff")

# Short and grey at the sides, long and white on top, all of it swept back.
SIDES = [
    (92, 296, C), (78, 262), (70, 214), (72, 160), (96, 108), (150, 70), (262, 50), (374, 70), (428, 108), (452, 160), (454, 214), (446, 262), (432, 296, C),
    (428, 240), (416, 196), (388, 160), (340, 134), (262, 126), (184, 134), (136, 160), (108, 196), (96, 240),
]  # fmt: skip
TOP = [
    (118, 166, C), (92, 134), (88, 96), (108, 56), (152, 22), (214, 0), (286, -8), (360, 6), (414, 36), (456, 58, C), (442, 74), (464, 104, C), (440, 116), (430, 146), (404, 170, C),
    (386, 144), (350, 126), (310, 118), (272, 122), (246, 140, C), (222, 126), (186, 126), (150, 140),
]  # fmt: skip
STRANDS = [
    [(246, 140), (240, 100), (258, 60), (300, 26)], [(216, 124), (204, 88), (218, 50), (252, 20)], [(180, 127), (162, 96), (172, 60), (202, 32)], [(148, 141), (126, 112), (128, 80), (150, 54)],
    [(276, 121), (280, 90), (304, 62), (346, 42)], [(312, 118), (324, 94), (352, 74), (394, 62)], [(350, 126), (368, 106), (394, 94), (428, 90)], [(382, 142), (398, 128), (416, 120), (436, 118)],
]  # fmt: skip


def hair() -> str:
    dark = [
        [(246, 142, C), (232, 112), (232, 74, C), (214, 100), (218, 125, C)], [(182, 128, C), (160, 104), (160, 70, C), (138, 104), (150, 142, C)],
        [(278, 123, C), (282, 92), (302, 66, C), (308, 92), (308, 119, C)], [(350, 128, C), (372, 104), (408, 92, C), (400, 120), (384, 145, C)],
    ]  # fmt: skip
    light = [
        [(224, 92), (228, 58), (248, 32), (262, 28), (244, 58), (236, 94)], [(282, 84), (300, 58), (330, 40), (342, 40), (316, 62), (296, 90)],
        [(116, 100), (118, 72), (136, 48), (146, 48), (134, 74), (134, 104)], [(338, 78), (360, 66), (386, 58), (368, 72), (350, 88)],
    ]  # fmt: skip
    return "\n".join([
        w.piece("sides", SIDES, "#b3b0bd", INK, 8, w.flat([(108, 130), (92, 170), (88, 230), (96, 300), (130, 300), (130, 130)], "#8f8c9c"), w.flat([(416, 130), (432, 170), (436, 230), (428, 300), (394, 300), (394, 130)], "#8f8c9c")),
        w.piece(
            "hair", TOP, HAIR[0], INK, 8,
            *[w.flat(s, HAIR[1]) for s in dark], *[w.flat(s, HAIR[2]) for s in light],
            *[w.line(s, INK, [5.4, 4, 3, 0.6]) for s in STRANDS],
        ),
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
        hair(),
    ),
)  # fmt: skip
