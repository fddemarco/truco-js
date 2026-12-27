"""Calculadora: Tiburón's heavy lids behind thin round glasses."""

# ruff: noqa: E501
from cast.kit import (
    Avatar,
    Look,
    Pupil,
    brow,
    ellipse,
    face,
    group,
    half_eye,
    mirror,
    round_eye,
    slashed_blush,
    wink,
)

LOOK = Look(ink="#07080a", skin="#f9f9fa", shade="#c9c7cc", crease="#a5a3ab", blush="#f58f8a")
FRAME = "#2a2a30"
AXIS = 261.5
BROW = [(131, 207), (158, 203), (188, 205), (219, 212)]
PLAIN = Pupil(4, 2, 17, 19)

GLASSES = group(
    "glasses",
    f'<g fill="none" stroke="{FRAME}" stroke-width="4.4" stroke-linecap="round">',
    '<ellipse cx="175" cy="259" rx="60" ry="48"/>',
    '<ellipse cx="348" cy="259" rx="60" ry="48"/>',
    '<path d="M234 252C248 243.500 275 243.500 289 252"/>',
    "</g>",
    *[
        f'<rect x="{x - 5:g}" y="{y - 5.5:g}" width="10" height="11" rx="3.6" fill="{FRAME}" stroke="{LOOK.ink}" stroke-width="2.4"/>'
        for x, y in ((114.5, 250), (408.5, 250))
    ],
    ellipse(235, 264, 3.8, 6, FRAME),
    ellipse(288, 264, 3.8, 6, FRAME),
)

FACE = face(
    LOOK,
    eyes={
        "left": half_eye(LOOK, "left", 193, 246, 34, 23, (121, 228)),
        "right": half_eye(LOOK, "right", 330, 246, 34, 23, (402, 295)),
        "wide-left": round_eye(
            LOOK, "left", 178, 258, 40, 36, PLAIN, tint="#c4c3cb", light="#2f3335", weight=5
        ),
        "wide-right": round_eye(
            LOOK,
            "right",
            345,
            258,
            40,
            36,
            Pupil(-4, 2, 17, 19),
            tint="#c4c3cb",
            light="#2f3335",
            weight=5,
        ),
        "wink": wink(LOOK, 178, 262, 40, 8),
        "narrow-left": half_eye(LOOK, "left", 193, 247, 34, 23, (121, 228), slant=9, cheek=0.38),
        "narrow-right": half_eye(LOOK, "right", 330, 247, 34, 23, (402, 295), slant=9, cheek=0.38),
    },
    brows=(
        brow(LOOK, "left", BROW, [1.6, 5, 6.6, 6]),
        brow(LOOK, "right", mirror(BROW, AXIS), [1.6, 5, 6.6, 6]),
    ),
    brow_at=((180, 205), (343, 205)),
    lift=15,
    frown=(9, 9, 11),
    mouth=(266, 339),
    half=30,
    weight=5.6,
    smug=True,
    size=0.9,
    bridge=(262, 256),
    spread=0.7,
    back={"blush": slashed_blush(LOOK, (152, 314), (371, 314))},
    front={"glasses": GLASSES},
)

AVATAR = Avatar("calculadora", "Calculadora", (-14, -10, 540), **FACE, over={"glasses"})
