"""Novato: round white eyes, with small brows a little up in the middle."""

# ruff: noqa: E501
from cast.kit import Avatar, Look, Pupil, brow, face, fill, hatched_blush, mirror, round_eye, wink

LOOK = Look(
    ink="#280e25", skin="#eafbfb", shade="#a9d2cb", crease="#7fb3ac", blush="#b98d86",
    lip="#de9294",
)  # fmt: skip
AXIS = 254
LEFT = Pupil(5, 4, 16, 18)
RIGHT = Pupil(-5, 4, 16, 18)
BROW = [(156, 198), (172, 193.5), (190, 190), (207, 187)]

FACE = face(
    LOOK,
    eyes={
        "left": round_eye(LOOK, "left", 189, 244, 38, 37, LEFT, lid=0.18),
        "right": round_eye(LOOK, "right", 319, 244, 38, 37, RIGHT, lid=0.18),
        "wide-left": round_eye(LOOK, "left", 189, 243, 42, 43, Pupil(4, 1, 14, 16)),
        "wide-right": round_eye(LOOK, "right", 319, 243, 42, 43, Pupil(-4, 1, 14, 16)),
        "wink": wink(LOOK, 189, 249, 38, 7.5),
        "narrow-left": round_eye(
            LOOK, "left", 189, 244, 38, 37, LEFT, lid=0.27, slant=6, cheek=0.24
        ),
        "narrow-right": round_eye(
            LOOK, "right", 319, 244, 38, 37, RIGHT, lid=0.27, slant=6, cheek=0.24
        ),
    },
    brows=(
        brow(LOOK, "left", BROW, [2, 6.5, 8, 7.5]),
        brow(LOOK, "right", mirror(BROW, AXIS), [2, 6.5, 8, 7.5]),
    ),
    brow_at=((183, 192), (325, 192)),
    lift=16,
    frown=(12, 22, 28),
    mouth=(254, 322),
    half=30,
    weight=6,
    size=1,
    bridge=(254, 244),
    back={
        "blush": hatched_blush(LOOK, "#f2c6c0", 1, (156, 293), (352, 293)),
        "chin": fill(
            "M241 336C248 339.5 260 339.5 267 336C263.5 343 244.500 343 241 336Z",
            LOOK.shade,
            "chin",
        ),
    },
)

# The brows go up in front of the hat, and the mouths have a chin of their own.
NO_CHIN = {
    sena: {**parts, "chin": ""}
    for sena, parts in FACE["senas"].items()
    if sena in ("03", "04", "05", "06", "07")
}
AVATAR = Avatar(
    "novato",
    "Novato",
    (-14, -26, 540),
    rest=FACE["rest"],
    senas={**FACE["senas"], **NO_CHIN},
    over={"brow-left", "brow-right"},
)
