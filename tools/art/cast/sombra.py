"""Sombra: heavy lids and a straight mouth."""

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

LOOK = Look(ink="#252727", skin="#f8e0cc", shade="#dcb1a1", crease="#c08a7a", blush="#eabcab")
AXIS = 511.5
LID = [(368, 443), (386, 436.5), (412, 434), (434, 436), (451, 443)]
WIDE_LID = [(376, 421), (394, 413), (417, 410), (440, 413), (457, 422)]
BROW = [(357, 407), (376, 397.5), (402, 395), (430, 397), (453, 402)]


def eye(side: str, x: float) -> str:
    lid = LID if side == "left" else mirror(LID, AXIS)
    return dot_eye(LOOK, side, x, 458, 21, 26, (lid, [6, 8.5, 9.5, 8, 6]))


def wide(side: str, x: float) -> str:
    lid = WIDE_LID if side == "left" else mirror(WIDE_LID, AXIS)
    return dot_eye(LOOK, side, x, 456, 25, 32, (lid, [2, 6, 7, 6, 2]))


FACE = face(
    LOOK,
    eyes={
        "left": eye("left", 417),
        "right": eye("right", 606),
        "wide-left": wide("left", 417),
        "wide-right": wide("right", 606),
        "wink": wink(LOOK, 412, 462, 42, 9.5),
        "narrow-left": narrow_dot(LOOK, "left", 417, 458, 21, 26, 8.5),
        "narrow-right": narrow_dot(LOOK, "right", 606, 458, 21, 26, 8.5),
    },
    brows=(
        brow(LOOK, "left", BROW, [2, 9, 12.5, 13.5, 14]),
        brow(LOOK, "right", mirror(BROW, AXIS), [2, 9, 12.5, 13.5, 14]),
    ),
    brow_at=((405, 397), (618, 397)),
    lift=20,
    frown=(9, 16, 13),
    mouth=(512, 567),
    half=38,
    weight=8,
    soft=True,
    size=1.3,
    bridge=(512, 452),
    spread=1.25,
    back={
        "blush": soft_blush(LOOK, (382, 505, 23, 11), (641, 505, 23, 11)),
        "nose": group(
            "nose",
            ellipse(508, 516.5, 11, 5, LOOK.shade),
            ink(LOOK.ink, ([(501, 509.5), (504.5, 513), (510.5, 516)], [4, 5.5, 2])),
        ),
    },
)

AVATAR = Avatar("sombra", "Sombra", (167, 85, 690), **FACE)
