"""Rookie: a theatre with one spotlight, that can't be for him."""

# ruff: noqa: E501

from cast.kit import ellipse

from victories.kit import SPAN, box, layers, outlined, part, sky, stroke

INK = "#280e25"
WALL, WALL_DARK, FLOOR = "#2d6f6a", "#245a57", "#a8683a"
PAPERS = ("#ffd23f", "#f4722b", "#5bbf9a", "#e86a92", "#4aa3df", "#f3e4c6")


def scenery() -> dict[str, str]:
    planks = "".join(
        stroke(f"M{x} 720L{x * 1.9} 960", 5, "#7d4826") for x in range(-1700, 1701, 170)
    )
    panels = "".join(
        box(x, -2000, 130, 2720, WALL_DARK) + stroke(f"M{x} -2000V720M{x + 130} -2000V720", 5, INK)
        for x in range(-1800, 1800, 260)
    )
    back = [
        sky(WALL), panels,
        outlined(f"M{-SPAN} 716H{SPAN}V2000H{-SPAN}Z", FLOOR, 8, INK), planks,
        part("pool", ellipse(0, 0, 330, 62, "#ffe9a8")),
    ]  # fmt: skip
    papers = "".join(
        part(
            f"paper-{i}",
            outlined(
                ["M-13 -8H13V8H-13Z", "M0 -13L12 9H-12Z", "M-9 -9H9V9H-9Z"][i % 3],
                PAPERS[i % 6],
                4,
                INK,
            ),
        )
        for i in range(24)
    )
    far = 60_000
    spot = part(
        "spot",
        f'<path fill="#0d0a1c" opacity="0.74" fill-rule="evenodd" d="M{-far} {-far}H{far}V{far}H{-far}ZM430 0A430 430 0 1 0 -430 0A430 430 0 1 0 430 0Z"/>',
    )
    return layers(back, [papers, spot])
