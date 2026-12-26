"""Cazadora: a ringed planet and her ray gun."""

# ruff: noqa: E501

from cast.kit import C, curve, ellipse

from victories.kit import (
    CREAM,
    SPAN,
    disc,
    flat,
    layers,
    outlined,
    part,
    poly,
    put,
    sky,
    star,
    stroke,
)

INK = "#1a0e1c"
SPACE, SPACE_LIGHT = "#2a1538", "#3b2050"
PLANET, PLANET_DARK, RING = "#d9663b", "#a8402f", "#f2c46d"
GREEN, STEEL, TEAL = "#9be36a", "#c9c4d6", "#58c7c0"

# The barrel points along x, the grip at 0,0.
GUN = part(
    "gun",
    outlined(curve([(-16, 22, C), (-4, -14, C), (24, -14, C), (12, 24, C)]), "#6e2d37", 6, INK),
    outlined(curve([(-34, -40, C), (-10, -54), (46, -52), (66, -40, C), (66, -20, C), (40, -10), (-14, -10), (-34, -22, C)]), RING, 6, INK),
    outlined("M66 -38H112V-22H66Z", STEEL, 6, INK),
    *(ellipse(78 + 13 * i, -30, 4, 17, "#d9663b", f'stroke="{INK}" stroke-width="5"') for i in range(3)),
    disc(120, -30, 11, GREEN, 6, INK),
    outlined("M-14 -54L-30 -74L10 -56Z", "#d9663b", 5, INK),
    stroke("M26 -10C28 6 14 8 10 0", 5, INK),
)  # fmt: skip
PROPS = {"right": GUN}


def scenery() -> dict[str, str]:
    far = "".join(
        disc((i * 397) % 3400 - 1700, (i * 211) % 1900 - 1000, 2.6 + (i * 5) % 5, CREAM)
        for i in range(120)
    )
    near = "".join(
        put(
            (i * 613) % 3400 - 1700,
            (i * 367) % 1800 - 950,
            flat(poly(star(4, 17 + (i * 7) % 12, 4)), CREAM),
        )
        for i in range(26)
    )
    ring_back = "M-430 46C-560 -40 -300 -86 0 -86S560 -40 430 46"
    ring_front = "M-430 46C-300 130 300 130 430 46"
    planet = [
        stroke(ring_back, 58, INK), stroke(ring_back, 43, RING),
        disc(0, 0, 330, PLANET, 9, INK),
        '<clipPath id="caz-planet"><circle r="326"/></clipPath><g clip-path="url(#caz-planet)">',
        flat(curve([(-400, -170), (-100, -140), (140, -186), (400, -150), (400, -96), (120, -120), (-120, -80), (-400, -110)]), "#eb8f52"),
        flat(curve([(-400, 60), (-60, 96), (200, 40), (400, 70), (400, 150), (160, 130), (-80, 176), (-400, 130)]), PLANET_DARK),
        flat("M120 -400C300 -160 300 160 100 400H500V-400Z", PLANET_DARK),
        disc(-150, -20, 38, PLANET_DARK), disc(-20, 230, 26, "#eb8f52"),
        "</g>",
        stroke(ring_front, 58, INK), stroke(ring_front, 43, RING), stroke(ring_front, 7, "#c98f3c"),
    ]  # fmt: skip
    back = [
        sky(SPACE),
        flat(f"M{-SPAN} 500C-1000 380 -500 560 0 430S1100 330 {SPAN} 460V1200H{-SPAN}Z", SPACE_LIGHT),
        part("stars-far", far),
        part("stars-near", near),
        part("planet", *planet),
    ]  # fmt: skip
    ship = "".join(
        [
            outlined(
                f"M{-SPAN} 838C-900 800 -400 806 0 800S1000 800 {SPAN} 838V2000H{-SPAN}Z",
                "#7d7690",
                9,
                INK,
            ),
            *(disc(x, 868, 7, INK) for x in range(-1750, SPAN, 110)),
            stroke(f"M{-SPAN} 900H{SPAN}", 6, INK),
        ]
    )
    return layers(back, [part("ship", ship)])
