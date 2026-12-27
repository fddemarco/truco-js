"""Novata: Novato's eyes, with fair hair in two pigtails and a knitted headband."""

# ruff: noqa: E501
from dataclasses import replace

from cast import novato, outfits
from cast import wardrobe as w
from cast.kit import C, Look, mirror

LOOK = Look(
    ink="#280e25", skin="#fdf1ea", shade="#e6bfb3", crease="#c89a90", blush="#c8776a", lip="#de8a8c",
)  # fmt: skip
AXIS = novato.AXIS
HAIR, HAIR_DARK, HAIR_LIGHT = "#f2c14e", "#cf8f35", "#fbe08a"
WOOL = ("#f0838f", "#c95d72", "#fbb3b6")
INK = LOOK.ink


def outline(points: list[tuple], widths: list[float]) -> str:
    return w.line(points, INK, widths)


BACK = [
    (108, 300),
    (92, 230),
    (104, 140),
    (166, 72),
    (256, 50),
    (346, 72),
    (408, 140),
    (420, 230),
    (404, 300),
    (380, 350),
    (256, 372),
    (132, 350),
]
TAIL = [
    (112, 318, C), (76, 322), (40, 346), (22, 390), (26, 432), (48, 462), (44, 474, C), (72, 470), (92, 452), (96, 462, C),
    (116, 436), (124, 396), (128, 350),
]  # fmt: skip
TAIL_DARK = [(128, 340), (112, 380), (88, 420), (52, 452), (44, 480), (140, 480), (140, 340)]
TAIL_LIGHT = [(52, 356), (36, 384), (36, 412), (46, 390), (64, 364)]

FRONT = [
    # the outside, from the left lock over the top to the right one
    (112, 336, C), (94, 300), (84, 236), (94, 158), (130, 98), (190, 58), (256, 46), (322, 58), (382, 98), (418, 158), (428, 236), (418, 300), (400, 336, C),
    # the hairline back: the right lock, the fringe and the left lock
    (396, 290), (390, 246), (374, 212, C), (360, 186), (346, 172), (338, 184, C), (320, 160), (296, 138), (282, 170, C), (264, 164), (246, 150), (236, 178, C), (218, 172), (204, 162), (186, 186, C), (172, 184), (164, 180), (146, 212, C), (130, 240), (120, 284),
]  # fmt: skip


UNDER_CAP = [
    *FRONT[:14],
    (390, 246),
    (376, 206),
    (346, 170),
    (256, 150),
    (164, 170),
    (138, 206),
    (130, 240),
    (120, 284),
]


def hair_front(cap: str = "") -> str:
    """The fringe and the side locks, under the headband or a cap."""
    band = [
        (88, 184, C),
        (120, 122),
        (180, 82),
        (256, 68),
        (332, 82),
        (392, 122),
        (424, 184, C),
        (420, 218, C),
        (376, 156),
        (322, 118),
        (256, 106),
        (190, 118),
        (136, 156),
        (92, 218, C),
    ]
    ribs = [
        [(150, 98), (160, 112), (164, 136)], [(200, 75), (208, 92), (210, 114)], [(256, 68), (260, 86), (256, 106)],
        [(312, 75), (304, 92), (302, 114)], [(362, 98), (352, 112), (348, 136)], [(112, 142), (124, 156), (126, 176)], [(400, 142), (388, 156), (386, 176)],
    ]  # fmt: skip
    return "\n".join([
        w.piece(
            "hair", UNDER_CAP if cap else FRONT, HAIR, INK, 7.5,
            w.flat([(440, 120), (404, 150), (398, 220), (404, 350), (440, 350)], HAIR_DARK),
            w.flat([(90, 330), (130, 330), (140, 230), (190, 192), (240, 184), (284, 176), (300, 136), (270, 146), (222, 154), (170, 168), (128, 206), (104, 260)], HAIR_DARK),
            w.flat([(296, 140), (318, 166), (338, 182), (366, 200), (390, 240), (376, 190), (344, 158)], HAIR_DARK),
            w.flat([(104, 236), (112, 200), (136, 176), (126, 204), (116, 240), (108, 276)], HAIR_LIGHT),
            w.flat([(190, 140), (232, 124), (270, 122), (240, 134), (206, 152)], HAIR_LIGHT),
            outline([(290, 146), (286, 130), (288, 112)], [5, 3.4, 0.6]),
            outline([(246, 152), (244, 138), (250, 124)], [4.4, 3, 0.4]),
            outline([(204, 164), (204, 148), (214, 132)], [4.4, 3, 0.4]),
            outline([(164, 182), (168, 164), (182, 146)], [4.4, 3, 0.4]),
            outline([(346, 174), (336, 156), (318, 140)], [4.4, 3, 0.4]),
        ),
        cap or w.piece(
            "headband", band, WOOL[0], INK, 7,
            w.flat([(108, 210), (140, 160), (190, 126), (256, 114), (322, 126), (372, 160), (404, 210), (430, 170), (392, 112), (366, 120), (330, 104), (256, 96), (182, 108), (124, 160)], WOOL[1]),
            w.flat([(104, 160), (130, 122), (184, 88), (240, 76), (186, 98), (140, 132)], WOOL[2]),
            *[outline(rib, [3.4, 4, 3]) for rib in ribs],
        ),
    ])  # fmt: skip


def pigtails() -> str:
    parts = []
    for side in ("left", "right"):
        axis = (lambda p: p) if side == "left" else (lambda p: mirror(p, 256))
        parts.append(w.piece(
            f"pigtail-{side}", axis(TAIL), HAIR, INK, 7.5,
            w.flat(axis(TAIL_DARK), HAIR_DARK),
            w.flat(axis(TAIL_LIGHT), HAIR_LIGHT),
            outline(axis([(100, 352), (80, 384), (64, 420), (58, 446)]), [0.6, 3.4, 3.4, 0.4]),
        ))  # fmt: skip
    return "\n".join(parts)


def ties() -> str:
    return "\n".join(
        w.pompom(f"tie-{i}", x, 332, 19, WOOL, INK, 6.5) for i, x in enumerate((106, 406))
    )


HEAD = (256, 254, 133.5, 134)
HOODIE = {
    "skin": LOOK.skin, "skin-shade": LOOK.shade, "hoodie": "#8d86d6", "hoodie-dark": "#655cae", "hoodie-light": "#b3aeec",
}  # fmt: skip


def dressed(outfit: str, cap: str = "") -> str:
    """Her head over the clothes."""
    return w.body(
        w.PUFFY_BOX, w.oval(256, 254, 130, 130.5),
        w.piece("hair-back", BACK, HAIR_DARK, INK, 7.5),
        outfit,
        pigtails(),
        w.head(*HEAD, LOOK.skin, LOOK.shade, INK, 8),
        hair_front(cap),
        ties(),
    )  # fmt: skip


# Novato's face, in her colours.
FACE = w.tinted(novato.PLAIN, {**w.swaps(novato.LOOK, LOOK), "#f2c6c0": "#f3a99c"})
PLAIN = replace(
    novato.PLAIN,
    id="novata",
    name="Novata",
    **FACE,
    body=dressed(w.clothes("novato", w.UNDER_NOVATO, HOODIE)),
)
AVATARS = [PLAIN, *outfits.wear(PLAIN, dressed, HOODIE, LOOK, WOOL, "#f2c14e")]
