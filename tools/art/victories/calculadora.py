"""Calculadora: squared paper, a curve that only goes up, and sums that go into her glasses."""

# ruff: noqa: E501

import math

from cast.kit import curve

from victories.kit import (
    CREAM,
    SPAN,
    box,
    cover,
    disc,
    flat,
    layers,
    outlined,
    part,
    poly,
    shut,
    sky,
    stroke,
)

INK = "#0d0913"
PAPER, LINE, LINE_STRONG = "#33224b", "#46305f", "#5c4080"
VIOLET, PINK, LIME = "#a67bd0", "#f08fb4", "#b9e36a"
FONT = 'font-family="ui-rounded, system-ui, sans-serif" font-weight="800" text-anchor="middle"'
# Numbers and signs only: nothing in a scene is written in letters.
SUMS = ("48−12", "3/7", "÷", "√2", "8²", "4!", "0.98", "+", "%", "=", "7×7", "∞")

LENS = "\n".join(
    part(
        f"lens-{side}",
        disc(x, 269, 57, "#e7dcf7", 6, "#07080a"),
        flat(poly([(x - 30, 232), (x - 8, 218), (x - 38, 304), (x - 46, 280)]), "#fff"),
        flat(poly([(x + 8, 218), (x + 18, 220), (x - 22, 316), (x - 28, 312)]), "#fff"),
        hidden=True,
    )
    for side, x in (("left", 182), ("right", 353))
)
PROPS = {"head": LENS}


def text(what: str, size: float, colour: str, line: float) -> str:
    return (
        f'<text {FONT} font-size="{size}" y="{size * 0.35:.0f}" fill="{colour}" stroke="{INK}"'
        f' stroke-width="{line}" stroke-linejoin="round" paint-order="stroke">{what}</text>'
    )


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
        part("runner", disc(0, 0, 24, LIME, 8, INK)),
    ]
    front = [
        *(part(f"sum-{i}", text(s, 70, (CREAM, LIME, PINK)[i % 3], 14), hidden=True) for i, s in enumerate(SUMS)),
        part("flash", outlined(poly([(0, -62), (10, -12), (62, 0), (10, 12), (0, 62), (-10, 12), (-62, 0), (-10, -12)]), "#fff", 5, INK), hidden=True),
        part("total", outlined("M-96 -78H96V78H-96Z", LIME, 9, INK), stroke("M-52 2L-14 38L56 -36", 26, INK), hidden=True),
    ]  # fmt: skip
    return layers(back, front, [shut("#1b1029"), cover("#1b1029", "M-90 -90H90V90H-90Z")])
