"""Novata: Novato's eyes and his woollen hat, in her colours, over fair hair in two pigtails."""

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
    (94, 246),
    (120, 196),
    (256, 176),
    (392, 196),
    (418, 246),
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
    # the outside, from the left lock over the top, under the hat, to the right one
    (112, 336, C), (95, 300), (89, 250), (102, 196), (150, 160), (256, 140), (362, 160), (410, 196), (423, 250), (417, 300), (400, 336, C),
    # the hairline back
    (396, 290), (390, 246), (374, 206), (340, 172), (256, 152), (172, 172), (138, 206), (130, 240), (120, 284),
]  # fmt: skip


def hair_front() -> str:
    return w.piece(
        "hair", FRONT, HAIR, INK, 7.5,
        w.flat([(440, 120), (404, 150), (398, 220), (404, 350), (440, 350)], HAIR_DARK),
        w.flat([(104, 236), (112, 200), (136, 176), (126, 204), (116, 240), (108, 276)], HAIR_LIGHT),
        outline([(108, 214), (103, 254), (110, 300)], [0.6, 3.4, 0.6]), outline([(406, 214), (411, 254), (404, 300)], [0.6, 3.4, 0.6]),
    )  # fmt: skip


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


def dressed(outfit: str, cap: str = "", hair: str = "") -> str:
    """Her head over the clothes. `hair` is a fringe with what it wears, instead of the usual one."""
    return w.body(
        w.PUFFY_BOX, w.oval(256, 254, 130, 130.5),
        w.piece("hair-back", BACK, HAIR_DARK, INK, 7.5),
        outfit,
        pigtails(),
        w.head(*HEAD, LOOK.skin, LOOK.shade, INK, 8),
        hair or hair_front() + "\n" + (cap or w.woollen_hat(WOOL)),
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
