"""Fanfarrón: his own theatre, with his own bulbs, and roses that he surely paid for."""

# ruff: noqa: E501

import math

from cast.kit import C, curve, ellipse

from victories.kit import (
    CREAM,
    ROUND,
    SPAN,
    cover,
    disc,
    flat,
    layers,
    outlined,
    part,
    poly,
    shut,
    sky,
    star,
    stroke,
)

INK = "#2c0a23"
RED, RED_DARK, GOLD, GOLD_DARK = "#a3222f", "#7c1828", "#e9b13a", "#b97a1e"


def rose(i: int) -> str:
    return part(
        f"rose-{i}",
        stroke("M0 0C10 40 -8 70 4 112", 13, INK), stroke("M0 0C10 40 -8 70 4 112", 6, "#4f8a45"),
        outlined(curve([(2, 62, C), (24, 40), (48, 46, C), (34, 66)]), "#4f8a45", 5, INK),
        outlined(curve([(-34, -8), (-28, -34), (0, -44), (28, -34), (34, -8), (20, 20), (0, 28), (-20, 20)]), "#e0354a", 6, INK),
        stroke("M-16 -14C-10 -30 14 -30 16 -12C16 4 -8 4 -8 -8C-8 -16 6 -18 8 -10M-28 0C-16 16 14 18 28 0", 5, INK),
        hidden=True,
    )  # fmt: skip


def arch() -> str:
    """The sign over the stage, and its bulbs: they light by turns."""
    half, foot = 420, 900

    def path(r: float) -> str:
        return f"M{-r} {foot}V330A{r} {r} 0 0 1 {r} 330V{foot}"

    spots = [(-half, y) for y in range(860, 330, -74)] + [
        (-half * math.cos(a), 330 - half * math.sin(a)) for a in [math.pi * i / 18 for i in range(19)]
    ] + [(half, y) for y in range(404, 900, 74)]  # fmt: skip
    bulbs = []
    for phase in range(2):
        own = [s for i, s in enumerate(spots) if i % 2 == phase]
        bulbs.append(part(f"lit-{phase}", *(disc(x, y, 19, "#fff3c4", 6, INK) for x, y in own)))
        bulbs.append(
            part(f"dim-{phase}", *(disc(x, y, 16, GOLD_DARK, 6, INK) for x, y in own), hidden=True)
        )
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
        part(
            "crest",
            outlined(poly(star(5, 92, 40)), GOLD, 9, INK),
            outlined(poly(star(5, 52, 23)), CREAM, 5, INK),
        ),
        outlined(f"M{-SPAN} 820H{SPAN}V2000H{-SPAN}Z", "#8a5230", 9, INK),
    ]
    # The hat again, from inside: it comes at whoever looks.
    hat = part(
        "big-hat",
        ellipse(0, 0, 300, 260, "#be482f", f'stroke="{INK}" stroke-width="12"'),
        ellipse(0, 0, 262, 222, "#e06639"),
        ellipse(0, 6, 150, 128, "#92301a", f'stroke="{INK}" stroke-width="10"'),
        ellipse(0, 14, 128, 106, "#4a150f"),
        hidden=True,
    )
    front = [*(rose(i) for i in range(10)), hat]
    return layers(back, front, [shut("#4a150f"), cover("#4a150f", ROUND)])
