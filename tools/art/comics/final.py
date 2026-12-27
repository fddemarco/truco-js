"""After beating Roca: the same four, and the same laugh."""

# ruff: noqa: E501

from comics.kit import (
    Panel,
    dots,
    flat,
    glow,
    poly,
    put,
    rays,
    rect,
    speed,
    stroke,
    table,
)
from comics.opening import cup, flags, the_four
from comics.people import person


def truco(hero: str) -> str:
    return "".join(
        [
            rays(560, 330, ("#f2b233", "#f7c85a"), 16),
            dots("loud", 0, 260, 860, 260, "#e08f27", 18, (0.4, 7)),
            speed(560, 330, 330, "#fff1c4", 46),
            person(f"{hero}_mundial", 610, 390, 1.12, eyes="narrow", mouth="grin", turn=3),
        ]
    )


def doubts(hero: str) -> str:
    del hero
    return "".join(
        [
            rect(0, 0, 440, 480, "#8f1f2c"),
            dots("doubt", 0, 0, 440, 480, "#741622", 18, (7, 1)),
            person("roca_campeon", 214, 380, 0.94, eyes="narrow"),
        ]
    )


def laughs(hero: str) -> str:
    del hero
    ha = "M-6 -20C-16 -6 -16 8 -6 20"
    return "".join(
        [
            rays(300, 300, ("#e2603c", "#ef7d4d"), 18, 4),
            dots("joy", 0, 220, 860, 270, "#c94a2c", 18, (0.4, 6.6)),
            person(
                "roca_campeon",
                280,
                366,
                0.96,
                eyes="shut",
                mouth="laugh",
                brows=8,
                turn=-5,
            ),
            *(put(x, y, stroke(ha, 9), size=1.3) for x, y in [(56, 250), (32, 250)]),
            table(424, 860, 100),
        ]
    )


def yours(hero: str) -> str:
    """The cup, for the player."""
    paper = [(90, 260, 20), (180, 560, -30), (700, 300, 40), (770, 620, 10), (60, 780, -14), (300, 180, 60), (600, 150, -50), (800, 860, 30), (240, 420, 80), (640, 520, -20)]  # fmt: skip
    colours = ("#e2603c", "#fff4e2", "#3c8c74", "#4c94b4")
    return "".join(
        [
            rays(430, 470, ("#f2b233", "#f7c85a"), 28, 4),
            dots("gold", 0, 700, 860, 860, "#e08f27", 22, (0.4, 9)),
            glow("shine", 430, 470, 460, "#fffbe0", 1),
            flags(64, 860, 46),
            *(put(x, y, flat(poly([(-14, -9), (14, -9), (14, 9), (-14, 9)]), colours[i % 4]), turn=t) for i, (x, y, t) in enumerate(paper)),
            cup(430, 500, 1.3),
            person("roca_campeon", 226, 1290, 1.1, mouth="grin", brows=6),
            person(f"{hero}_mundial", 636, 1350, 1.12, mouth="laugh", brows=8),
        ]
    )  # fmt: skip


PAGES = [
    [
        Panel("truco", (20, 20, 860, 560), truco),
        Panel(
            "doubts",
            (20, 592, 440, 470),
            doubts,
            hero=False,
            cut=((0, 0), (28, 0), (0, 0), (0, 0)),
        ),
        Panel(
            "four",
            (440, 592, 440, 470),
            the_four,
            hero=False,
            cut=((0, 0), (0, 0), (0, 0), (28, 0)),
        ),
        Panel("laughs", (20, 1074, 860, 506), laughs, hero=False),
    ],
    [Panel("yours", (20, 20, 860, 1560), yours)],
]
