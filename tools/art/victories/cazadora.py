"""Cazadora: a ringed planet, three saucers that thought they were far enough, and her ray gun."""

# ruff: noqa: E501

from cast.kit import C, curve, ellipse

from victories.kit import (
    CREAM,
    ROUND,
    SPAN,
    box,
    cover,
    disc,
    flat,
    layers,
    outlined,
    part,
    poly,
    put,
    shut,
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


def saucer(i: int) -> str:
    colour = (TEAL, "#e86a92", GREEN)[i]
    return part(
        f"ufo-{i}",
        outlined(curve([(-34, -14, C), (-30, -46), (0, -60), (30, -46), (34, -14, C)]), "#bfe8f0", 6, INK),
        outlined(curve([(-14, -14, C), (-14, -36), (0, -42), (14, -36), (14, -14, C)]), "#7bbf5a", 5, INK),
        disc(-5, -30, 3.4, INK), disc(6, -30, 3.4, INK),
        ellipse(0, 0, 82, 23, colour, f'stroke="{INK}" stroke-width="7"'),
        *(disc(x, 3 - abs(x) * 0.04, 6, "#fff3c4", 4, INK) for x in (-50, -18, 18, 50)),
        hidden=True,
    )  # fmt: skip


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
        *(saucer(i) for i in range(3)),
        *(part(f"pop-{i}", outlined(poly(star(11, 118, 62)), "#f4722b", 7, INK), outlined(poly(star(9, 74, 38)), "#ffe28a", 5, INK), hidden=True) for i in range(3)),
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
    front = [
        # a ray, as long as its scale says
        part("ray", box(0, -15, 100, 30, INK, 0, 0), box(0, -9, 100, 18, GREEN, 0, 0), box(0, -3.5, 100, 7, "#fff", 0, 0), hidden=True),
        part("muzzle", outlined(poly(star(8, 46, 18)), GREEN, 6, INK), hidden=True),
        *(part(f"smoke-{i}", disc(0, 0, 15, "#d9d3e6", 5, INK), hidden=True) for i in range(3)),
        ship,
        part("blast", outlined(poly(star(14, 420, 260)), GREEN, 14, INK), outlined(poly(star(12, 270, 160)), "#fff", 10, INK), hidden=True),
    ]  # fmt: skip
    return layers(back, front, [shut("#87353f"), cover("#87353f", ROUND, INK)])
