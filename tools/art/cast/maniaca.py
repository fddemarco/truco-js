"""Maniaca: round white eyes with a star in the pupil, and freckles."""

# ruff: noqa: E501
from cast.kit import (
    Avatar,
    Look,
    Pupil,
    brow,
    ellipse,
    face,
    group,
    hatched_blush,
    mirror,
    round_eye,
    wink,
)

LOOK = Look(ink="#2c0924", skin="#f8d2b5", shade="#df9b90", crease="#c9807a", blush="#c8776a")
AXIS = 254
STAR = Pupil(5, 4, 18, 20, star=True)
RIGHT_STAR = Pupil(-5, 4, 18, 20, star=True)
BROW = [(156, 224), (170, 216), (189, 212.5), (208, 215)]
FRECKLES = (
    (228, 287),
    (239, 283),
    (237, 292),
    (254, 285.5),
    (253, 293),
    (268, 283),
    (271, 291.5),
    (280, 287),
)

FACE = face(
    LOOK,
    eyes={
        "left": round_eye(LOOK, "left", 192, 266, 35, 33, STAR, lid=0.2),
        "right": round_eye(LOOK, "right", 316, 266, 35, 33, RIGHT_STAR, lid=0.2),
        "wide-left": round_eye(LOOK, "left", 192, 263, 39, 39.5, Pupil(4, 2, 18, 20, star=True)),
        "wide-right": round_eye(LOOK, "right", 316, 263, 39, 39.5, Pupil(-4, 2, 18, 20, star=True)),
        "wink": wink(LOOK, 192, 269, 36, 7.5),
        "narrow-left": round_eye(LOOK, "left", 192, 266, 35, 33, STAR, lid=0.27, slant=6, cheek=0.24),
        "narrow-right": round_eye(LOOK, "right", 316, 266, 35, 33, RIGHT_STAR, lid=0.27, slant=6, cheek=0.24),
    },
    brows=(
        brow(LOOK, "left", BROW, [2, 6.5, 8, 8]),
        brow(LOOK, "right", mirror(BROW, AXIS), [2, 6.5, 8, 8]),
    ),
    brow_at=((185, 214), (323, 214)),
    lift=21,
    frown=(11, 18, 15),
    mouth=(254, 342),
    half=29,
    weight=6.4,
    size=0.95,
    bridge=(254, 262),
    back={
        "freckles": group(
            "freckles",
            ellipse(254, 288, 32, 9, LOOK.shade, 'fill-opacity="0.45"'),
            *[ellipse(x, y, 1.7, 1.7, "#a2553f") for x, y in FRECKLES],
        ),
        "blush": hatched_blush(LOOK, "#ee9886", 0.95, (165, 315), (343, 315)),
    },
)  # fmt: skip

# Her brows are in front of the bandana.
AVATAR = Avatar("maniaca", "Maniaca", (-6, -8, 544), **FACE, over={"brow-left", "brow-right"})
