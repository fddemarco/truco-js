"""Fanfarrón: round white eyes with a star in the pupil."""

# ruff: noqa: E501
from cast.kit import Avatar, Look, Pupil, brow, face, hatched_blush, mirror, round_eye, wink

LOOK = Look(ink="#2c0a23", skin="#f8cfb2", shade="#de988c", crease="#c8796f", blush="#c8776a")
AXIS = 253.5
STAR = Pupil(6, 4, 19, 21, star=True)
RIGHT_STAR = Pupil(-6, 4, 19, 21, star=True)
BROW = [(149, 185), (165, 176), (186, 172.5), (206, 175)]

FACE = face(
    LOOK,
    eyes={
        "left": round_eye(LOOK, "left", 187, 241, 38, 37, STAR, lid=0.2),
        "right": round_eye(LOOK, "right", 320, 241, 38, 37, RIGHT_STAR, lid=0.2),
        "wide-left": round_eye(LOOK, "left", 187, 239, 42, 43, Pupil(5, 2, 19, 21, star=True)),
        "wide-right": round_eye(LOOK, "right", 320, 239, 42, 43, Pupil(-5, 2, 19, 21, star=True)),
        "wink": wink(LOOK, 187, 246, 38, 7.5),
        "narrow-left": round_eye(
            LOOK, "left", 187, 241, 38, 37, STAR, lid=0.27, slant=6, cheek=0.24
        ),
        "narrow-right": round_eye(
            LOOK, "right", 320, 241, 38, 37, RIGHT_STAR, lid=0.27, slant=6, cheek=0.24
        ),
    },
    brows=(
        brow(LOOK, "left", BROW, [2, 6.5, 8, 8]),
        brow(LOOK, "right", mirror(BROW, AXIS), [2, 6.5, 8, 8]),
    ),
    brow_at=((180, 175), (327, 175)),
    lift=18,
    frown=(12, 27, 16),
    mouth=(254, 328),
    half=30,
    weight=6.4,
    size=1,
    bridge=(253.5, 243),
    back={"blush": hatched_blush(LOOK, "#ee9886", 1, (157, 295), (350, 295))},
)

AVATAR = Avatar("fanfarron", "Fanfarrón", (-8, -10, 528), **FACE)
