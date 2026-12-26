"""Sombra: a dark room, the rain behind the blinds, and one match."""

# ruff: noqa: E501

from cast.kit import C, curve

from victories.kit import SPAN, box, disc, flat, layers, outlined, part, sky, stroke

INK = "#0c0d10"
WALL, NIGHT, BLIND = "#3a4048", "#6f7d8b", "#23272d"

MATCH = "\n".join(
    [
        stroke("M4 -52L-30 -118", 12, INK), stroke("M4 -52L-30 -118", 6, "#e2c79a"),
        disc(-31, -120, 7, "#5a1a16", 4, INK),
        *(
            part(f"flame-{i}", outlined(curve([(-34, -112), (-54, -136), (-40 + 6 * i, -168), (-30 + 14 * i, -196, C), (-14 + 4 * i, -160), (-10, -134), (-24, -112)]), "#f08a2c", 6, INK),
                 flat(curve([(-34, -118), (-42, -136), (-32 + 6 * i, -166, C), (-22, -138), (-26, -118)]), "#ffe28a"), hidden=True)
            for i in range(2)
        ),
    ]
)  # fmt: skip
PROPS = {"left": MATCH}


def scenery() -> dict[str, str]:
    window = [
        box(-330, -60, 660, 640, NIGHT, 12, 0, INK),
        part(
            "rain",
            stroke(
                "".join(
                    f"M{-320 + (i * 83) % 660} {-60 + (i * 137) % 530}l-10 46" for i in range(34)
                ),
                5,
                "#b9c6d2",
            ),
        ),
        *(
            part(f"slat-{i}", outlined(f"M-350 {y}H350V{y + 27}H-350Z", BLIND, 5, INK), hidden=True)
            for i, y in enumerate(range(-70, 590, 52))
        ),
        stroke("M-190 -70V590M190 -70V590", 7, INK),
    ]
    back = [
        sky(WALL),
        flat("".join(f"M{x} -3000H{x + 70}V2000H{x}Z" for x in range(-SPAN, SPAN, 140)), "#343a41"),
        part("window", *window),
        outlined(f"M{-SPAN} 690H{SPAN}V2000H{-SPAN}Z", "#2a2320", 9, INK),
        flat(f"M{-SPAN} 700H{SPAN}V722H{-SPAN}Z", "#4a3a30"),
    ]
    far = 60_000
    light = part(
        "light",
        f'<path fill="{INK}" fill-rule="evenodd" d="M{-far} {-far}H{far}V{far}H{-far}ZM560 0A560 560 0 1 0 -560 0A560 560 0 1 0 560 0Z"/>',
        f'<path fill="{INK}" opacity="0.45" fill-rule="evenodd" d="M560 0A560 560 0 1 0 -560 0A560 560 0 1 0 560 0ZM400 0A400 400 0 1 0 -400 0A400 400 0 1 0 400 0Z"/>',
    )
    return layers(back, [light, part("dark", sky(INK), hidden=True)])
