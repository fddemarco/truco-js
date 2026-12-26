"""Maníaca: a comic's explosion, and a round bomb."""

# ruff: noqa: E501

import math

from cast.kit import brush, curve

from victories.kit import (
    CREAM,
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

DARK, RED, ORANGE, YELLOW = "#4a0f31", "#d8342a", "#f4722b", "#ffd23f"
INK = "#2c0924"


def burst(points: int, big: float, small: float, wild: float) -> str:
    """A star whose points are not all as long."""
    out = []
    for i, (x, y) in enumerate(star(points, 1, small / big)):
        r = big * (1 + wild * math.sin(i * 5.3 + 1) * (i % 2 == 0))
        out.append((x * r, y * r))
    return poly(out)


def bomb() -> str:
    spark = "".join(
        part(f"spark-{i}", put(38, -112, outlined(poly(star(7, 34 - 6 * i, 14, 12 * i)), YELLOW, 5, INK), disc(0, 0, 9 - i, CREAM)), hidden=i > 0)
        for i in range(2)
    )  # fmt: skip
    return part(
        "bomb",
        stroke("M4 -56C4 -84 20 -78 38 -110", 13, INK),
        stroke("M4 -56C4 -84 20 -78 38 -110", 5, "#d9b98a"),
        outlined("M-20 -68H28V-46H-20Z", "#5b4a55", 6, INK),
        disc(0, 0, 58, "#241a22", 7, INK),
        flat(
            curve([(-42, -6), (-36, -28), (-16, -42), (-10, -34), (-26, -22), (-32, -4)]), "#6d5a68"
        ),
        flat(brush([(44, 12), (30, 36), (4, 47)], [2, 9, 2]), "#3b2c38"),
        spark,
    )


def scenery() -> dict[str, str]:
    dots = "".join(
        disc(-1750 + i * 58 + (29 if j % 2 else 0), 40 + j * 50, 4 + j * 1.05, RED)
        for j in range(18)
        for i in range(61)
    )
    back = [
        sky(DARK),
        part("dots", dots),
        part("burst-far", outlined(burst(18, 760, 500, 0.24), RED, 10, INK)),
        part("burst-mid", outlined(burst(16, 600, 390, 0.2), ORANGE, 10, INK)),
        part("burst-near", outlined(burst(14, 450, 300, 0.16), YELLOW, 9, INK)),
    ]
    return layers(back, [])


PROPS = {"right": f'<g transform="translate(0 -122)">{bomb()}</g>'}
