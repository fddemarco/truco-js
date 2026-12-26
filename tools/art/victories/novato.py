"""Novato: a theatre with one spotlight, that can't be for him."""

# ruff: noqa: E501

from cast.kit import C, curve, ellipse

from victories.kit import SPAN, box, flat, layers, outlined, part, shut, sky, stroke

INK = "#280e25"
WALL, WALL_DARK, FLOOR = "#2d6f6a", "#245a57", "#a8683a"
CLOTH, CLOTH_DARK, CLOTH_LIGHT = "#b3283a", "#861c30", "#d0454c"
PAPERS = ("#ffd23f", "#f4722b", "#5bbf9a", "#e86a92", "#4aa3df", "#f3e4c6")


def curtain(side: str, way: int) -> str:
    """Half of it: its edge at x 0, and the rest to its side."""
    folds = "".join(
        flat(
            f"M{way * (i * 150 + 40)} -3000C{way * (i * 150 + 66)} 0 {way * (i * 150 + 30)} 600 {way * (i * 150 + 52)} 960H{way * (i * 150 + 108)}C{way * (i * 150 + 88)} 600 {way * (i * 150 + 112)} 0 {way * (i * 150 + 96)} -3000Z",
            CLOTH_DARK,
        )
        + stroke(
            f"M{way * (i * 150 + 130)} -3000C{way * (i * 150 + 150)} 0 {way * (i * 150 + 126)} 600 {way * (i * 150 + 142)} 900",
            6,
            CLOTH_LIGHT,
        )
        for i in range(14)
    )
    gold = "".join(
        ellipse(way * (24 + i * 50), 884, 25, 22, "#ffd23f", f'stroke="{INK}" stroke-width="6"')
        for i in range(42)
    )
    return part(
        f"curtain-{side}",
        outlined(f"M0 -3000V876H{way * 2100}V-3000Z", CLOTH, 9, INK), folds, stroke("M0 -3000V876", 9, INK), gold,
        box(min(0, way * 2100), 850, 2100, 30, "#ffd23f", 6, 0, INK),
        hidden=True,
    )  # fmt: skip


SWEAT = part("sweat", outlined(curve([(0, -26, C), (12, 0), (8, 14), (0, 17), (-8, 14), (-12, 0)]), "#7cc8ee", 5, INK), hidden=True)  # fmt: skip
PROPS = {"head": SWEAT}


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
            hidden=True,
        )
        for i in range(36)
    )
    far = 60_000
    spot = part(
        "spot",
        f'<path fill="#0d0a1c" opacity="0.74" fill-rule="evenodd" d="M{-far} {-far}H{far}V{far}H{-far}ZM430 0A430 430 0 1 0 -430 0A430 430 0 1 0 430 0Z"/>',
    )
    stars = "".join(
        part(
            f"dizzy-{i}",
            outlined(
                "M0 -20L6 -6L20 -5L9 5L13 19L0 11L-13 19L-9 5L-20 -5L-6 -6Z", "#ffd23f", 4.6, INK
            ),
            hidden=True,
        )
        for i in range(3)
    )
    front = [papers, stars, spot]
    return layers(back, front, [curtain("left", -1), curtain("right", 1), shut(CLOTH)])
