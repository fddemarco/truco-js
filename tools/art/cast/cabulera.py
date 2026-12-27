"""Cabulera: very big eyes with two lashes each."""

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

LOOK = Look(ink="#2c2c2c", skin="#fbecdf", shade="#e3bfb2", crease="#cc968a", blush="#fac1b7")
AXIS = 511.5
LASHES = (
    [(401, 438), (392, 433.5), (388, 422.5)],
    [(396, 448), (387, 447), (378.5, 438.5)],
)
BROW = [(376, 397), (394, 388), (416, 384.5), (437, 386.5)]


def lashes(side: str, dx: float = 0, dy: float = 0) -> list[tuple[list, list]]:
    out = []
    for points in LASHES:
        moved = [(x + dx, y + dy) for x, y in points]
        out.append((moved if side == "left" else mirror(moved, AXIS), [8, 6, 1]))
    return out


FACE = face(
    LOOK,
    eyes={
        "left": dot_eye(LOOK, "left", 415, 460, 25, 36, *lashes("left")),
        "right": dot_eye(LOOK, "right", 608, 460, 25, 36, *lashes("right")),
        "wide-left": dot_eye(LOOK, "left", 415, 458, 29, 42, *lashes("left", -4, -7)),
        "wide-right": dot_eye(LOOK, "right", 608, 458, 29, 42, *lashes("right", -4, -7)),
        "wink": wink(
            LOOK, 415, 464, 38, 9,
            ([(383, 467), (375, 468), (368, 463)], [6, 4.6, 0.8]),
            ([(379, 472), (372, 477), (364, 476)], [6, 4.4, 0.8]),
        ),
        "narrow-left": narrow_dot(LOOK, "left", 415, 462, 24, 34, 8.5),
        "narrow-right": narrow_dot(LOOK, "right", 608, 462, 24, 34, 8.5),
    },
    brows=(
        brow(LOOK, "left", BROW, [2, 8, 9.5, 9.5]),
        brow(LOOK, "right", mirror(BROW, AXIS), [2, 8, 9.5, 9.5]),
    ),
    brow_at=((408, 387), (615, 387)),
    lift=17,
    frown=(9, 28, 15),
    mouth=(511.5, 563),
    half=34,
    weight=8,
    soft=True,
    size=1.3,
    bridge=(511.5, 452),
    spread=1.25,
    back={
        "blush": soft_blush(LOOK, (380, 514, 26, 14), (643, 514, 26, 14)),
        "nose": group(
            "nose",
            ellipse(505.5, 515, 5, 4, LOOK.shade),
            ink(LOOK.ink, ([(502.5, 498.5), (497, 502), (496.5, 510), (502, 515.5)], [4, 5, 5, 4])),
        ),
    },
)  # fmt: skip

AVATAR = Avatar("cabulera", "Cabulera", (172, 95, 680), **FACE)
