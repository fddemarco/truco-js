"""Voltio: an old arcade's grid at night."""

# ruff: noqa: E501

from victories.kit import SPAN, box, flat, layers, outlined, part, sky, stroke

INK = "#05070f"
NIGHT, NIGHT_LIGHT, CYAN, PINK = "#111433", "#1d2050", "#19d3f0", "#e8408c"
YELLOW = "#ffd23f"


def scenery() -> dict[str, str]:
    fan = "".join(f"M{x * 0.16:.0f} 560L{x} 1000" for x in range(-7200, 7201, 300))
    suns = "".join(
        flat(f"M-330 {y}H330V{y + h}H-330Z", NIGHT)
        for y, h in ((60, 12), (110, 18), (166, 26), (228, 34))
    )
    towers = "".join(
        outlined(f"M{x} 566V{566 - h}H{x + 100}V566Z", NIGHT_LIGHT, 6, INK)
        + "".join(flat(f"M{x + 20 + 36 * (j % 2)} {586 - h + 34 * (j // 2)}h22v14h-22z", (CYAN, PINK, YELLOW)[(j + k) % 3]) for j in range(int((h - 40) // 34) * 2) if (j * 7 + k * 3) % 5 < 3)
        for k, x in enumerate(range(-1800, 1800, 100))
        for h in (90 + (k * 67) % 210,)
    )  # fmt: skip
    back = [
        sky(NIGHT),
        part("sun", outlined("M330 0A330 330 0 1 0 -330 0A330 330 0 1 0 330 0Z", PINK, 9, INK), flat("M-326 -20A330 330 0 0 1 326 -20Z", "#f4722b"), suns),
        towers,
        flat(f"M{-SPAN} 562H{SPAN}V2000H{-SPAN}Z", "#0a0c22"),
        stroke(fan, 5, CYAN),
        *(part(f"row-{i}", box(-SPAN, -2.5, 2 * SPAN, 5, CYAN)) for i in range(9)),
        box(-SPAN, 556, 2 * SPAN, 9, CYAN),
    ]  # fmt: skip
    return layers(back, [])
