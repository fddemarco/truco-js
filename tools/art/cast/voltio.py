"""Voltio: big dark eyes and thick brows."""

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

LOOK = Look(ink="#232325", skin="#f9dcc4", shade="#ddaa95", crease="#c4866f", blush="#f4bcac")
AXIS = 512
WIDE_LID = [(398, 372), (415, 363), (436, 360), (457, 363), (474, 372)]
BROW = [(387, 358), (403, 350), (424, 348), (446, 350.5), (462, 354.5)]


def wide(side: str, x: float) -> str:
    lid = WIDE_LID if side == "left" else mirror(WIDE_LID, AXIS)
    return dot_eye(LOOK, side, x, 406, 21, 29, (lid, [2, 5.5, 6.5, 5.5, 2]))


FACE = face(
    LOOK,
    eyes={
        "left": dot_eye(LOOK, "left", 436, 407, 17, 24),
        "right": dot_eye(LOOK, "right", 588, 407, 17, 24),
        "wide-left": wide("left", 436),
        "wide-right": wide("right", 588),
        "wink": wink(LOOK, 432, 412, 36, 8.5),
        "narrow-left": narrow_dot(LOOK, "left", 436, 408, 17, 24, 7.5),
        "narrow-right": narrow_dot(LOOK, "right", 588, 408, 17, 24, 7.5),
    },
    brows=(
        brow(LOOK, "left", BROW, [2, 8.5, 11.5, 12, 12]),
        brow(LOOK, "right", mirror(BROW, AXIS), [2, 8.5, 11.5, 12, 12]),
    ),
    brow_at=((425, 350), (599, 350)),
    lift=22,
    frown=(8, 20, 14),
    mouth=(512, 499),
    half=33,
    weight=7,
    soft=True,
    size=1.15,
    bridge=(512, 398),
    spread=1.2,
    back={
        "blush": soft_blush(LOOK, (405, 449, 24, 12), (616, 449, 24, 12)),
        "nose": group(
            "nose",
            ellipse(509.5, 460, 8, 4.4, LOOK.shade),
            ink(LOOK.ink, ([(503, 452.5), (506, 456), (511, 459)], [3.4, 5, 1.8])),
        ),
    },
)

AVATAR = Avatar("voltio", "Voltio", (212, 55, 600), **FACE)
