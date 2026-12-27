"""Roca as the true champion: only his eyes are the same. Long white hair with a parting, a black
suit and the gold pin of the crossed matches; no beret, no moustache, no mate and no bushy brows."""

# ruff: noqa: E501
from cast import roca
from cast import wardrobe as w
from cast.kit import Avatar, C, brow, face, mirror, slashed_blush

LOOK = roca.LOOK
INK = LOOK.ink
AXIS = 262.5
BROW = [(114, 194), (142, 184), (180, 186), (226, 200)]
HAIR = ("#e6e4ec", "#b3b0c0", "#ffffff")

# Long white hair with a parting at the left: locks that fall to both sides, each with its own end.
LOCKS = [
    [(116, 310, C), (112, 366), (126, 424, C), (152, 386), (172, 330, C)],
    [(88, 270, C), (74, 330), (76, 388), (98, 446, C), (120, 392), (132, 336), (130, 280, C)],
    [(72, 230, C), (52, 296), (48, 350), (60, 408, C), (86, 368), (102, 306), (108, 240, C)],
]  # fmt: skip
FRONT = [
    # the outside, from the left end over the top to the right one
    (92, 338, C), (70, 286), (62, 222), (76, 156), (112, 98), (160, 60), (214, 42), (242, 48, C), (270, 28), (330, 30), (388, 60), (430, 112), (456, 176), (462, 246), (452, 306), (434, 350, C),
    # the hairline back, up to the parting
    (434, 300), (428, 250), (414, 206), (384, 168), (340, 142), (290, 126), (226, 116, C), (194, 136), (158, 156), (124, 190), (106, 232), (98, 282),
]  # fmt: skip


def back() -> str:
    parts = []
    for side in ("left", "right"):
        # Those at the right are a little longer.
        move = (
            '<g transform="translate(0 -4)">'
            if side == "left"
            else '<g transform="rotate(-3 440 240)">'
        )
        parts.append(move)
        for i, points in enumerate(LOCKS):
            x, y = points[len(points) // 2][:2]
            strand = [(x + 22, y - 130), (x + 4, y - 80), (x + 3, y - 34)]
            shine = [(p[0] + 9, p[1]) for p in points[:3]]
            shape, strand, shine = (
                (points, strand, shine)
                if side == "left"
                else (mirror(points, AXIS), mirror(strand, AXIS), mirror(shine, AXIS))
            )
            parts.append(
                w.piece(
                    f"lock-{side}-{i}",
                    shape,
                    HAIR[1],
                    INK,
                    8,
                    w.line(shine, HAIR[0], [6, 16, 1]),
                    w.line(strand, INK, [0.6, 4.4, 0.6]),
                )
            )
        parts.append("</g>")
    return "\n".join(parts)


def front() -> str:
    strands = [
        # to the left of the parting
        ([(228, 112), (176, 112), (122, 152), (90, 214)], [5, 4.4, 3.4, 0.6]), ([(224, 86), (170, 88), (116, 126)], [0.6, 4, 0.6]), ([(86, 236), (82, 272), (88, 310)], [0.6, 4, 0.6]),
        # to the right
        ([(230, 112), (296, 92), (366, 112), (414, 166)], [5, 4.4, 3.4, 0.6]), ([(262, 78), (326, 66), (386, 92), (424, 140)], [0.6, 4, 3.4, 0.6]), ([(300, 108), (356, 128), (400, 168), (424, 216)], [0.6, 3.6, 3, 0.6]), ([(440, 206), (448, 254), (442, 306)], [0.6, 4, 0.6]),
        # the parting
        ([(227, 116), (228, 80), (242, 48)], [6, 5, 5]),
    ]  # fmt: skip
    return w.piece(
        "hair", FRONT, HAIR[0], INK, 8.5,
        w.flat([(98, 340), (90, 270), (104, 206), (150, 148), (226, 104), (232, 122), (160, 172), (120, 220), (112, 300)], HAIR[1]),
        w.flat([(222, 104), (300, 114), (372, 142), (418, 192), (434, 260), (430, 350), (400, 250), (360, 160), (290, 134)], HAIR[1]),
        w.flat([(226, 62), (238, 84), (232, 112), (222, 112), (216, 84)], HAIR[1]),
        w.flat([(92, 178), (116, 128), (158, 92), (206, 72), (164, 100), (134, 130), (112, 172), (88, 226)], HAIR[2]),
        w.flat([(268, 56), (322, 46), (376, 72), (412, 112), (438, 170), (404, 124), (364, 90), (318, 66)], HAIR[2]),
        *[w.line(points, INK, widths) for points, widths in strands],
    )  # fmt: skip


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
        back(),
        SUIT,
        w.head(261, 236, 173, 156, LOOK.skin, LOOK.shade, INK, 11),
        front(),
    ),
)  # fmt: skip
