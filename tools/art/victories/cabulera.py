"""Cabulera: a wheel of fortune in the night, and a coin with a clover on both sides."""

# ruff: noqa: E501

import math

from cast.kit import C, curve, ellipse, n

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

INK = "#17182b"
NIGHT, BLUE, BLUE_DARK, GOLD, GOLD_DARK = ("#1c2550", "#3b69b1", "#2b4d8c", "#e9b13a", "#b97a1e")
GREEN, GREEN_DARK, RIBBON = "#6fae52", "#467a34", "#d65753"


def leaf(size: float) -> str:
    """One of a clover's: from 0,0 up."""
    s = size
    return curve([(0, 0, C), (-0.42 * s, -0.34 * s), (-0.44 * s, -0.82 * s), (-0.16 * s, -0.96 * s), (0, -0.8 * s, C),
                  (0.16 * s, -0.96 * s), (0.44 * s, -0.82 * s), (0.42 * s, -0.34 * s)])  # fmt: skip


def clover(size: float, line: float, colour: str = GREEN) -> str:
    leaves = "".join(
        put(0, 0, outlined(leaf(size), colour, line, INK), turn=45 + 90 * i) for i in range(4)
    )
    veins = "".join(
        put(
            0,
            0,
            stroke(f"M0 {n(-size * 0.2)}V{n(-size * 0.6)}", line * 0.7, GREEN_DARK),
            turn=45 + 90 * i,
        )
        for i in range(4)
    )
    return (
        stroke(
            f"M0 0C{n(size * 0.1)} {n(size * 0.5)} {n(size * 0.3)} {n(size * 0.8)} {n(size * 0.5)} {n(size)}",
            line * 1.8,
            INK,
        )
        + leaves
        + veins
    )


def horseshoe() -> str:
    d = "M-40 38C-62 -10 -44 -54 0 -54C44 -54 62 -10 40 38"
    return (
        stroke(d, 38, INK)
        + stroke(d, 25, GOLD)
        + "".join(
            disc(x, y, 4, INK) for x, y in ((-46, 8), (-34, -30), (0, -52), (34, -30), (46, 8))
        )
    )


def wheel() -> str:
    r = 470
    out = [disc(0, 0, r + 34, GOLD, 10, INK), disc(0, 0, r, BLUE, 8, INK)]
    charms = [
        clover(46, 6), horseshoe(), outlined(poly(star(5, 54, 23)), CREAM, 7, INK),
        outlined(curve([(-58, 0, C), (0, -36), (58, 0, C), (0, 36)]), "#fff", 7, INK) + disc(0, 0, 20, "#4aa3df", 6, INK) + disc(0, 0, 8, INK),
    ]  # fmt: skip
    for i in range(12):
        a, b = math.radians(30 * i - 105), math.radians(30 * i - 75)
        if i % 2:
            out.append(
                flat(
                    f"M0 0L{n(r * math.cos(a))} {n(r * math.sin(a))}A{r} {r} 0 0 1 {n(r * math.cos(b))} {n(r * math.sin(b))}Z",
                    BLUE_DARK,
                )
            )
        out.append(stroke(f"M0 0L{n(r * math.cos(a))} {n(r * math.sin(a))}", 6, INK))
        out.append(put(0, 0, put(0, -372, charms[i % 4]), turn=30 * i))
        out.append(put(0, 0, disc(0, -r - 17, 9, CREAM, 5, INK), turn=30 * i - 15))
    out.append(disc(0, 0, 120, GOLD_DARK, 8, INK))
    return "".join(out)


def scenery() -> dict[str, str]:
    far = "".join(
        put(
            (i * 397) % 3400 - 1700,
            (i * 211) % 1700 - 900,
            outlined(poly(star(4, 16 + (i * 5) % 12, 5)), CREAM, 0),
        )
        for i in range(70)
    )
    back = [
        sky(NIGHT),
        part("stars", far),
        part(
            "moon",
            outlined(
                curve(
                    [
                        (30, -92, C),
                        (-50, -80),
                        (-92, 0),
                        (-50, 80),
                        (30, 92, C),
                        (-14, 50),
                        (-26, 0),
                        (-14, -50),
                    ]
                ),
                CREAM,
                7,
                INK,
            ),
        ),
        part("wheel", wheel()),
        part("pointer", outlined("M-34 -40H34L0 44Z", RIBBON, 8, INK)),
    ]
    return layers(back, [])


COIN = [
    ellipse(0, 9, 60, 60, GOLD_DARK, f'stroke="{INK}" stroke-width="7"'),
    disc(0, 0, 60, GOLD, 7, INK),
    disc(0, 0, 47, "#f4cb62", 4, GOLD_DARK),
    clover(30, 5),
]
PROPS = {"right": put(4, -102, *COIN, size=1.1)}
