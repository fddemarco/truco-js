"""Roca as the true champion: the same old Roca, with his brows and his moustache, but combed white
hair instead of the beret, and a champion's black suit instead of the cardigan and the mate."""

# ruff: noqa: E501
from dataclasses import replace

from cast import roca
from cast import wardrobe as w
from cast.kit import C, mirror

INK = roca.LOOK.ink
AXIS = 261.5

SUIT = w.stick_suit(
    ("#26272d", "#141519", "#4b4d57"), ("#f6f5fa", "#c4c2ce"), ("#8c2434", "#5c1622"), roca.LOOK.skin, INK,
    w.crossed_matches("pin", 340, 474, 0.92, INK), lapel="#34363e",
)  # fmt: skip

# White hair combed back, that age has thinned: it starts high on the forehead, further back at the
# temples, and the scalp shows between the locks. The colours are those of his moustache.
HAIR, HAIR_DARK, HAIR_LIGHT = "#e4e3e6", "#b5b5b9", "#ffffff"
TOP = [
    # the outside, from the left temple over the top to the right one
    (110, 172, C), (120, 122), (156, 80), (206, 56), (264, 48), (320, 57), (368, 82), (403, 122), (413, 172, C),
    # the hairline back, with the two bald temples and the point in the middle
    (397, 150), (372, 123), (340, 104, C), (308, 104), (278, 114), (262, 122, C), (245, 113), (215, 103), (183, 104, C), (151, 123), (126, 150),
]  # fmt: skip
SIDE = [
    (112, 150, C), (87, 168), (71, 198), (67, 230), (75, 260), (84, 274, C), (90, 260), (95, 242, C), (100, 230), (102, 212, C), (106, 194), (112, 172),
]  # fmt: skip


def strand(points: list[tuple], wide: float = 4.4) -> str:
    return w.line(points, INK, [wide, wide * 0.8, 0.6])


def hair() -> str:
    top = w.piece(
        "hair", TOP, HAIR, INK, 8.5,
        w.flat([(100, 176), (124, 138), (156, 110), (186, 93), (222, 95), (262, 112), (302, 95), (338, 93), (368, 110), (400, 138), (424, 176), (424, 200), (100, 200)], HAIR_DARK),
        w.flat([(160, 90), (204, 68), (250, 60), (212, 78), (178, 100)], HAIR_LIGHT),
        # the scalp, between the locks
        w.flat([(228, 108, C), (221, 84), (232, 62, C), (238, 84), (244, 114, C)], roca.LOOK.skin), w.flat([(296, 108, C), (302, 84), (296, 62, C), (315, 80), (314, 105, C)], roca.LOOK.skin),
        strand([(262, 121), (264, 92), (270, 68)]), strand([(228, 107), (221, 84), (232, 62)]), strand([(244, 114), (238, 84), (232, 62)]),
        strand([(296, 108), (302, 84), (296, 62)]), strand([(314, 104), (315, 80), (296, 62)]),
        strand([(184, 104), (184, 86), (198, 68)]), strand([(340, 104), (344, 86), (330, 68)]), strand([(150, 124), (154, 106), (168, 88)]), strand([(374, 124), (374, 106), (360, 88)]),
    )  # fmt: skip
    sides = []
    for name in ("left", "right"):
        side = (lambda p: p) if name == "left" else (lambda p: mirror(p, AXIS))
        sides.append(w.piece(
            f"hair-{name}", side(SIDE), HAIR, INK, 8,
            w.flat(side([(120, 170), (100, 196), (92, 228), (80, 262), (84, 300), (130, 300)]), HAIR_DARK),
            strand(side([(105, 172), (87, 194), (80, 230)])), strand(side([(100, 206), (92, 222), (87, 246)])),
        ))  # fmt: skip
    return "\n".join([*sides, top])


AVATAR = replace(
    roca.AVATAR,
    id="roca_campeon",
    name="Roca, campeón",
    body=w.body(
        w.STICK_BOX,
        w.oval(261, 236, 170, 153),
        SUIT,
        w.head(261, 236, 173, 156, roca.LOOK.skin, roca.LOOK.shade, INK, 11),
        hair(),
    ),
)
