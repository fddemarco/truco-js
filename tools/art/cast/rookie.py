"""Rookie: round white eyes, with small brows a little up in the middle."""

# ruff: noqa: E501
from cast import outfits
from cast import wardrobe as w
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
            "M241 344C248 347.5 260 347.5 267 344C263.5 351 244.500 351 241 344Z",
            LOOK.shade,
            "chin",
        ),
    },
)

# The brows go up in front of the hat, and the mouths have a chin of their own.
NO_CHIN = {
    signal: {**parts, "chin": ""}
    for signal, parts in FACE["signals"].items()
    if signal in ("03", "04", "05", "06", "07")
}
# Without clothes: what he is dressed over.
PLAIN = Avatar(
    "rookie",
    "Novato",
    (-14, -26, 540),
    rest=FACE["rest"],
    signals={**FACE["signals"], **NO_CHIN},
    over={"brow-left", "brow-right"},
)


def dressed(outfit: str, cap: str = "") -> str:
    """His head over other clothes, in his woollen hat or in a cap."""
    head = [
        w.clothes(
            "rookie", "M-100 -25H614V300H-100Z" + w.oval(256.5, 254, 135, 133.5), name="head"
        ),
        f'<path fill="none" stroke="{LOOK.ink}" stroke-width="10" d="M123.5 262A133 132 0 0 0 389.5 262"/>',
    ]
    if cap:
        head = [w.head(256, 254, 133.5, 134, LOOK.skin, LOOK.shade, LOOK.ink, 8), cap]
    return w.body(w.PUFFY_BOX, w.oval(256, 254, 130, 130.5), outfit, *head)


HOODIE = {"skin": LOOK.skin, "skin-shade": LOOK.shade}
CAP = ("#a0dbf0", "#75afcd", "#c3f2fa")
AVATARS = outfits.wear(PLAIN, dressed, HOODIE, LOOK, CAP, "#fff4e2")
AVATAR = AVATARS[0]
