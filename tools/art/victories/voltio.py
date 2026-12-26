"""Voltio: an old arcade's grid, his own glitches, and a screen that somebody switches off."""

# ruff: noqa: E501

import re
from pathlib import Path

from victories.kit import SPAN, box, flat, layers, outlined, part, poly, shut, sky, stroke

INK = "#05070f"
NIGHT, NIGHT_LIGHT, CYAN, PINK = "#111433", "#1d2050", "#19d3f0", "#e8408c"
YELLOW = "#ffd23f"
BASE = Path(__file__).resolve().parents[3] / "assets" / "bases" / "voltio.svg"

ALIEN = ("..#.....#..", "...#...#...", "..#######..", ".##.###.##.", "###########", "#.#######.#", "#.#.....#.#", "...##.##...")  # fmt: skip
HEART = (".##.##.", "#######", "#######", ".#####.", "..###..", "...#...")
TROPHY = ("#########", "#.#####.#", "#.#####.#", ".#######.", "..#####..", "...###...", "....#....", "..#####..")  # fmt: skip


def pixels(rows: tuple[str, ...], size: float, colour: str) -> str:
    wide, high = len(rows[0]) * size, len(rows) * size
    d = "".join(
        f"M{x * size - wide / 2:g} {y * size - high / 2:g}h{size:g}v{size:g}h{-size:g}z"
        for y, row in enumerate(rows)
        for x, c in enumerate(row)
        if c == "#"
    )
    return stroke(d, size * 0.9, INK) + flat(d, colour)


def ghost(name: str, colour: str) -> str:
    """His shape in one ink, for the instant in which he isn't where he was."""
    d = re.search(r'id="silhouette"[^>]* d="([^"]+)"', BASE.read_text())
    assert d
    # The same place as the puppet's: tools/art/victories/cast.py
    k = 1.3 / (1024 / 660)
    x, y = 270 - 330 * 1.3, 408 - 375 * 1.3
    outline = d[1][: d[1].index("Z") + 1]
    return part(
        name,
        f'<path fill="{colour}" transform="translate({x:.1f} {y:.1f}) scale({k:.4f})" d="{outline}"/>',
        hidden=True,
    )


def arc(i: int) -> str:
    """Electricity from 0,0 to 100,0."""
    ys = [(0, -16, 12, -20, 16, -8, 0), (0, 14, -18, 10, -14, 18, 0)][i]
    d = "M" + "L".join(f"{j * 100 / 6:.1f} {y}" for j, y in enumerate(ys))
    return part(
        f"arc-{i}", stroke(d, 13, INK), stroke(d, 8, CYAN), stroke(d, 3, "#fff"), hidden=True
    )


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
    icons = [
        (ALIEN, 11, CYAN),
        (HEART, 13, PINK),
        (TROPHY, 12, YELLOW),
        (ALIEN, 9, PINK),
        (HEART, 11, CYAN),
        (ALIEN, 10, YELLOW),
    ]
    back = [
        sky(NIGHT),
        part("sun", outlined("M330 0A330 330 0 1 0 -330 0A330 330 0 1 0 330 0Z", PINK, 9, INK), flat("M-326 -20A330 330 0 0 1 326 -20Z", "#f4722b"), suns),
        towers,
        flat(f"M{-SPAN} 562H{SPAN}V2000H{-SPAN}Z", "#0a0c22"),
        stroke(fan, 5, CYAN),
        *(part(f"row-{i}", box(-SPAN, -2.5, 2 * SPAN, 5, CYAN)) for i in range(9)),
        box(-SPAN, 556, 2 * SPAN, 9, CYAN),
        *(part(f"icon-{i}", pixels(*icon), hidden=True) for i, icon in enumerate(icons)),
        ghost("ghost-cyan", CYAN), ghost("ghost-pink", PINK),
    ]  # fmt: skip
    front = [
        arc(0), arc(1),
        *(part(f"tear-{i}", box(-SPAN, 0, 2 * SPAN, 26 + 13 * (i % 3), (CYAN, PINK, "#fff", INK)[i % 4]), hidden=True) for i in range(7)),
        *(part(f"block-{i}", box(0, 0, 70 + (i * 37) % 120, 22 + (i * 13) % 34, (CYAN, INK, PINK, "#fff")[i % 4]), hidden=True) for i in range(10)),
    ]  # fmt: skip
    over = [
        shut(INK),
        part("half-top", box(-SPAN, -3000, 2 * SPAN, 3000, INK), box(-SPAN, -5, 2 * SPAN, 5, "#fff"), hidden=True),
        part("half-low", box(-SPAN, 0, 2 * SPAN, 3000, INK), box(-SPAN, 0, 2 * SPAN, 5, "#fff"), hidden=True),
        part("line", outlined("M-100 -4H100V4H-100Z", "#fff", 0), hidden=True),
        part("dot", outlined(poly([(0, -1), (0.2, -0.2), (1, 0), (0.2, 0.2), (0, 1), (-0.2, 0.2), (-1, 0), (-0.2, -0.2)]), "#fff", 0), hidden=True),
    ]  # fmt: skip
    return layers(back, front, over)
