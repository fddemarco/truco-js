"""Maníaca: a comic's explosion."""

# ruff: noqa: E501

import math

from victories.kit import (
    disc,
    layers,
    outlined,
    part,
    poly,
    sky,
    star,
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
