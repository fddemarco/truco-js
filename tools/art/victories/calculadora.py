"""Calculadora: squared paper, and a curve that only goes up."""

# ruff: noqa: E501

import math

from cast.kit import curve

from victories.kit import (
    SPAN,
    box,
    layers,
    part,
    sky,
    stroke,
)

INK = "#0d0913"
PAPER, LINE, LINE_STRONG = "#33224b", "#46305f", "#5c4080"
VIOLET, PINK, LIME = "#a67bd0", "#f08fb4", "#b9e36a"


def scenery() -> dict[str, str]:
    thin = "".join(f"M{x} -2400V1200" for x in range(-1800, 1801, 60)) + "".join(
        f"M{-SPAN} {y}H{SPAN}" for y in range(-2400, 1201, 60)
    )
    strong = "".join(f"M{x} -2400V1200" for x in range(-1800, 1801, 300)) + "".join(
        f"M{-SPAN} {y}H{SPAN}" for y in range(-2400, 1201, 300)
    )
    line = [(x, 760 - 640 / (1 + math.exp(-(x - 60) / 190))) for x in range(-1800, 1801, 90)]
    bars = "".join(
        part(f"bar-{i}", box(-1160 + i * 165, 0, 104, 1200, (VIOLET, PINK)[i % 2], 7, 6, INK))
        for i in range(15)
    )
    back = [
        sky(PAPER),
        part("paper", stroke(thin, 2.6, LINE), stroke(strong, 5, LINE_STRONG)),
        bars,
        part(
            "curve",
            stroke(curve(line, closed=False), 22, INK),
            stroke(curve(line, closed=False), 11, LIME),
        ),
    ]
    return layers(back, [])
