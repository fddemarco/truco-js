"""Roca: the pampa at sunset, a mill that turns, a mate, and a bird that takes him for a rock."""

# ruff: noqa: E501

from cast.kit import C, brush, curve, ellipse

from victories.kit import (
    ROUND,
    SPAN,
    clouds,
    cover,
    disc,
    flat,
    layers,
    outlined,
    part,
    put,
    shut,
    sky,
    stroke,
)

INK = "#14100e"
TOP, WARM, LOW, SUN = "#c8553a", "#e58a43", "#f2b862", "#fbe3a6"
FAR, FIELD, FIELD_DARK = "#8b6a35", "#6b7a3a", "#4c5a2b"

MATE = "\n".join(
    [
        # the bombilla, then the gourd around the hand that holds it
        stroke("M-4 -46L-26 -96L-44 -103", 13, "#07080a"),
        stroke("M-4 -46L-26 -96L-44 -103", 6, "#c9c7c9"),
        outlined(curve([(-34, -58, C), (-46, -30), (-40, 2), (-18, 22), (18, 22), (40, 2), (46, -30), (34, -58, C)]), "#4d362d", 6, "#07080a"),
        flat(curve([(12, 20, C), (36, 2), (42, -28), (32, -52, C), (24, -30), (20, -4)]), "#2e1e17"),
        ellipse(0, -58, 36, 11, "#c9c7c9", 'stroke="#07080a" stroke-width="6"'),
        ellipse(0, -59, 27, 6.4, "#6f7f3c"),
    ]
)  # fmt: skip


def bird() -> str:
    """A hornero: it looks to the left, its feet at 0,0."""
    wing = curve([(-6, -40, C), (18, -50), (52, -34), (74, -8, C), (40, -10), (8, -16)])
    body = curve([(-52, -58, C), (-40, -78), (-16, -78), (0, -58), (30, -46), (56, -24), (84, -8, C), (50, -8), (18, -6), (-14, -10), (-34, -34), (-38, -50)])  # fmt: skip
    return part(
        "bird",
        stroke("M-6 -10V4M12 -10V4", 6, INK),
        outlined(body, "#a9642f", 6, INK),
        flat(curve([(-34, -46, C), (-20, -46), (-4, -24), (14, -10, C), (-10, -12), (-30, -30)]), "#e3bd87"),
        outlined("M-46 -66L-72 -54L-44 -52Z", "#3a2a20", 5, INK),
        disc(-26, -64, 4.6, INK), disc(-27.5, -65.5, 1.6, "#fff"),
        part("wing-shut", outlined(wing, "#7c4520", 5, INK)),
        part("wing-up", outlined(curve([(-4, -40, C), (4, -84), (34, -124, C), (44, -90), (34, -40, C)]), "#7c4520", 5, INK), hidden=True),
        part("wing-down", outlined(curve([(-4, -40, C), (10, -10), (34, 24, C), (46, -4), (34, -40, C)]), "#7c4520", 5, INK), hidden=True),
        hidden=True,
    )  # fmt: skip


PROPS = {"right": MATE, "head": bird()}


def mill() -> str:
    legs = stroke(
        "M-46 0L-9 -300M46 0L9 -300M-38 -66H38M-29 -138H29M-20 -210H20M-38 -66L29 -138M38 -66L-29 -138M-29 -138L20 -210M29 -138L-20 -210",
        7,
        INK,
    )
    blades = "".join(
        put(0, 0, outlined("M-8 -18L-20 -96H20L8 -18Z", "#e9d9b5", 5, INK), turn=i * 30)
        for i in range(12)
    )
    tail = outlined("M10 -308H96L128 -338V-278L96 -300H10Z", "#a33a2a", 6, INK)
    return legs + tail + put(0, -304, part("blades", blades, disc(0, 0, 16, "#a33a2a", 5, INK)))


def scenery() -> dict[str, str]:
    grass = "".join(
        brush(
            [(x, 804 + (x * 7) % 60), (x + 6, 786 + (x * 7) % 60), (x + 16, 772 + (x * 7) % 60)],
            [6, 4, 0.8],
        )
        + brush(
            [(x + 6, 804 + (x * 7) % 60), (x + 4, 784 + (x * 7) % 60), (x - 4, 774 + (x * 7) % 60)],
            [5, 4, 0.8],
        )
        for x in range(-SPAN, SPAN, 74)
    )
    posts = "".join(
        outlined(f"M{x} 730L{x + 3} 628H{x + 22}L{x + 21} 730Z", "#6b4a2c", 6, INK)
        for x in range(-1750, SPAN, 250)
    )
    crown = [(-190, -150), (-200, -230), (-130, -300), (-60, -290), (0, -350), (90, -330), (130, -280), (200, -260), (220, -180), (150, -130), (60, -146), (-40, -126), (-120, -120)]  # fmt: skip
    tree = (
        outlined(
            curve([(-60, 0, C), (-26, -40), (-30, -150, C), (34, -150, C), (30, -50), (76, 0, C)]),
            "#4a3220",
            8,
            INK,
        )
        + outlined(curve(crown), FIELD_DARK, 8, INK)
        + flat(
            curve(
                [
                    (-170, -226),
                    (-110, -280),
                    (-60, -270),
                    (0, -326),
                    (70, -316),
                    (10, -280),
                    (-60, -240),
                    (-130, -210),
                ]
            ),
            FIELD,
        )
    )
    back = [
        sky(TOP),
        flat(f"M{-SPAN} 90C-900 60 -400 120 0 90S900 60 {SPAN} 100V900H{-SPAN}Z", WARM),
        flat(f"M{-SPAN} 330C-1000 300 -300 366 100 330S1000 300 {SPAN} 340V900H{-SPAN}Z", LOW),
        part("sun", disc(0, 0, 250, SUN, 0)),
        part("clouds", clouds("#f7cf8c", (-1100, 210, 460, 22), (-560, 130, 380, 16), (-300, 250, 260, 12), (260, 160, 420, 20), (820, 260, 420, 18), (-200, -120, 420, 20), (90, -320, 380, 18), (-420, -520, 360, 16), (40, 20, 240, 12))),
        outlined(f"M{-SPAN} 612C-1200 570 -900 620 -500 596S200 620 600 590S1300 610 {SPAN} 590V900H{-SPAN}Z", FAR, 7, INK),
        part("mill", mill()),
        part("tree", tree),
        outlined(f"M{-SPAN} 690C-1000 660 -400 700 0 684S1000 664 {SPAN} 690V2000H{-SPAN}Z", FIELD, 8, INK),
        part("fence", posts, stroke(f"M{-SPAN} 654H{SPAN}M{-SPAN} 690H{SPAN}", 4, INK)),
    ]  # fmt: skip
    steam = "".join(
        part(
            f"steam-{i}",
            stroke("M0 0C-14 -14 12 -26 0 -42C-10 -56 8 -66 2 -78", 11, INK),
            stroke("M0 0C-14 -14 12 -26 0 -42C-10 -56 8 -66 2 -78", 5, "#fdf3dc"),
            hidden=True,
        )
        for i in range(3)
    )
    front = [
        steam,
        part("grass", outlined(f"M{-SPAN} 850C-1000 826 -300 860 100 838S1100 826 {SPAN} 850V2000H{-SPAN}Z", FIELD_DARK, 8, INK), flat(grass, INK)),
    ]  # fmt: skip
    return layers(back, front, [shut("#1d2430"), cover("#1d2430", ROUND)])
