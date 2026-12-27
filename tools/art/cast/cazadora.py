"""Cazadora: long lids with a flick, and warm cheeks."""

# ruff: noqa: E501
from cast.kit import (
    Avatar,
    Look,
    brow,
    dot_eye,
    ellipse,
    face,
    group,
    ink,
    mirror,
    narrow_dot,
    soft_blush,
    wink,
)

LOOK = Look(
    ink="#262626", skin="#e0ae88", shade="#c1896c", crease="#a5694d", blush="#dd9b7e",
    lip="#c9736c",
)  # fmt: skip
AXIS = 512
LID = [(382, 382), (393, 384.5), (406, 378), (424, 373), (440, 376), (453, 384)]
WIDE_LID = [(378, 366), (391, 366.5), (406, 359), (425, 354.5), (444, 358), (459, 368)]
BROW = [(376, 346), (394, 339), (418, 336.5), (442, 338.5), (457, 341.5)]
FLICK = [2, 6, 6, 6.5, 5, 2.4]


def eye(side: str, x: float) -> str:
    lid = LID if side == "left" else mirror(LID, AXIS)
    return dot_eye(LOOK, side, x, 400, 17.5, 23.5, (lid, FLICK))


def wide(side: str, x: float) -> str:
    lid = WIDE_LID if side == "left" else mirror(WIDE_LID, AXIS)
    return dot_eye(LOOK, side, x, 397, 21.5, 29.5, (lid, FLICK))


FACE = face(
    LOOK,
    eyes={
        "left": eye("left", 426),
        "right": eye("right", 598),
        "wide-left": wide("left", 426),
        "wide-right": wide("right", 598),
        "wink": wink(LOOK, 421, 403, 36, 8, ([(388, 408), (381, 413), (376, 414)], [5, 3.4, 0.6])),
        "narrow-left": narrow_dot(LOOK, "left", 426, 400, 17.5, 23.5, 7.5),
        "narrow-right": narrow_dot(LOOK, "right", 598, 400, 17.5, 23.5, 7.5),
    },
    brows=(
        brow(LOOK, "left", BROW, [2, 8, 10.5, 11, 11]),
        brow(LOOK, "right", mirror(BROW, AXIS), [2, 8, 10.5, 11, 11]),
    ),
    brow_at=((418, 338), (606, 338)),
    lift=20,
    frown=(8, 18, 13),
    mouth=(512, 495),
    half=36,
    weight=6.5,
    soft=True,
    size=1.15,
    bridge=(512, 390),
    spread=1.25,
    back={
        "blush": soft_blush(LOOK, (397, 442, 28, 14), (626, 442, 28, 14)),
        "nose": group(
            "nose",
            ellipse(513, 451.5, 8, 4, LOOK.shade),
            ink(LOOK.ink, ([(502, 446.6), (506.5, 449.4), (514, 450.4)], [3.4, 5, 1.8])),
        ),
    },
)

AVATAR = Avatar("cazadora", "Cazadora", (221, 80, 580), **FACE)
