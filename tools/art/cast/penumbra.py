"""Penumbra: Shadow's sister. The same hat and coat, dyed at dusk, over a long black bob."""

# ruff: noqa: E501
from dataclasses import replace

from cast import shadow
from cast import wardrobe as w
from cast.kit import C, group, ink, mirror

LOOK = shadow.LOOK
INK = LOOK.ink
AXIS = shadow.AXIS
HAIR = ("#3a2f52", "#271f3a", "#65558a")
DUSK = {
    "hat": "#5b4a7d", "hat-dark": "#453764", "hat-light": "#8573ab",
    "coat": "#6d5f92", "coat-dark": "#51446f", "coat-light": "#9184b4",
    "red": "#d9a441", "red-dark": "#a97526", "red-light": "#f3cf83",
    "shirt": "#2d2a3a",
}  # fmt: skip

BACK = [
    (290, 350, C),
    (262, 440),
    (250, 540),
    (262, 640),
    (240, 706, C),
    (300, 700),
    (340, 680, C),
    (512, 640),
    (683, 680, C),
    (723, 700),
    (783, 706, C),
    (761, 640),
    (773, 540),
    (761, 440),
    (733, 350, C),
]
SIDE = [
    (300, 340, C),
    (276, 420),
    (262, 520),
    (272, 610),
    (256, 672, C),
    (300, 664),
    (330, 632, C),
    (322, 560),
    (326, 490),
    (352, 420),
    (400, 372, C),
    (470, 340, C),
]


def lashes(side) -> list:
    return [
        (side(p), [8, 6, 0.8])
        for p in ([(371, 441), (358, 437), (349, 428)], [(373, 451), (359, 451), (347, 445)])
    ]


LASHES = group("lashes", ink(INK, *lashes(lambda p: p), *lashes(lambda p: mirror(p, AXIS))))
NONE = {"lashes": ""}
BASE = shadow.AVATAR

AVATAR = replace(
    BASE,
    id="penumbra",
    name="Penumbra",
    rest={**BASE.rest, "lashes": LASHES},
    signals={**BASE.signals, "01": {**BASE.signals["01"], **NONE}, "02": {**BASE.signals["02"], **NONE}},
    over={"brow-left", "brow-right"},
    body=w.body(
        "0 0 1024 1024", w.oval(512, 445, 198, 195),
        w.piece("hair-back", BACK, HAIR[1], INK, 11),
        w.clothes("shadow", "M0 606H1024V1024H0Z", DUSK),
        w.clothes("shadow", w.oval(456, 900, 46, 38) + w.oval(569, 900, 46, 38) + "M418 806L472 788V779L546 776L551 787L601 806L586 890H436Z", name="cards", only=w.HANDS),
        w.head(512, 445, 203, 200, LOOK.skin, LOOK.shade, INK, 11),
        *[
            w.piece(
                f"side-{i}", points, HAIR[0], INK, 10,
                w.flat(shade, HAIR[1]), w.flat(light, HAIR[2]), w.line(strand, INK, [0.6, 5, 5, 0.6]),
            )
            for i, (points, shade, light, strand) in enumerate(zip(
                w.twice(SIDE, AXIS), w.twice([(470, 340), (380, 380), (330, 470), (318, 560), (324, 680), (380, 640), (400, 420)], AXIS),
                w.twice([(296, 450), (284, 510), (286, 570), (300, 520), (312, 456)], AXIS), w.twice([(322, 400), (300, 470), (292, 560), (296, 630)], AXIS), strict=True,
            ))
        ],
        w.clothes("shadow", "M0 0H1024V440H728V345L690 342H336L296 345V440H0Z", DUSK, without=("hair", "skin", "skin-shade"), name="hat"),
    ),
)  # fmt: skip
