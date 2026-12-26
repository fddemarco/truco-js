"""Sombra: a dark room, the rain behind the blinds, and one light."""

# ruff: noqa: E501

from victories.kit import SPAN, box, flat, layers, outlined, part, sky, stroke

INK = "#0c0d10"
WALL, NIGHT, BLIND = "#3a4048", "#6f7d8b", "#23272d"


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
