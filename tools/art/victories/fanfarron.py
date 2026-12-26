"""Fanfarrón: his own theatre, with his own bulbs."""

# ruff: noqa: E501

import math

from victories.kit import (
    SPAN,
    disc,
    flat,
    layers,
    outlined,
    part,
    poly,
    sky,
    stroke,
)

INK = "#2c0a23"
RED, RED_DARK, GOLD, GOLD_DARK = "#a3222f", "#7c1828", "#e9b13a", "#b97a1e"


def arch() -> str:
    """The sign over the stage, and its bulbs: they light one by one, and then by turns."""
    half, foot = 420, 900

    def path(r: float) -> str:
        return f"M{-r} {foot}V330A{r} {r} 0 0 1 {r} 330V{foot}"

    spots = [(-half, y) for y in range(848, 380, -74)] + [
        (-half * math.cos(a), 330 - half * math.sin(a)) for a in [math.pi * i / 18 for i in range(19)]
    ] + [(half, y) for y in range(404, 900, 74)]  # fmt: skip
    bulbs = [
        disc(x, y, 16, GOLD_DARK, 6, INK)
        + part(f"bulb-{i}", disc(x, y, 19, "#fff3c4", 6, INK), hidden=True)
        for i, (x, y) in enumerate(spots)
    ]
    return "".join(
        [
            flat(path(half) + "Z", RED_DARK),
            stroke(path(half), 92, INK), stroke(path(half), 76, GOLD), stroke(path(half + 24), 8, GOLD_DARK),
            *bulbs,
        ]
    )  # fmt: skip


def scenery() -> dict[str, str]:
    wedges = "".join(
        flat(
            poly(
                [
                    (0, 0),
                    (3600 * math.cos(a), 3600 * math.sin(a)),
                    (3600 * math.cos(a + 0.1309), 3600 * math.sin(a + 0.1309)),
                ]
            ),
            RED_DARK,
        )
        for a in [math.pi * 2 * i / 24 for i in range(24)]
    )
    back = [
        sky(RED),
        part("wedges", wedges),
        part("arch", arch()),
        part("floor", outlined(f"M{-SPAN} 820H{SPAN}V2000H{-SPAN}Z", "#8a5230", 9, INK)),
    ]
    return layers(back, [])
