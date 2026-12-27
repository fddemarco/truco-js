"""Before the Mundial: Roca stays outside, and the cup says how its last final went."""

# ruff: noqa: E501

from comics.faces import faces
from comics.kit import (
    INK,
    Panel,
    box,
    disc,
    dots,
    flat,
    glow,
    outlined,
    put,
    rays,
    rect,
    score,
    speed,
    stroke,
)
from comics.people import other, person


def plane(hero: str) -> str:
    """Over the sea, by night."""
    glass = "".join(
        f"M{x} -46a26 30 0 0 1 52 0v22a26 30 0 0 1 -52 0Z" for x in (-250, -170, -90, -10, 70, 150)
    )
    stars = "".join(disc(x, y, r, "#fdf3cf") for x, y, r in [(70, 70, 3), (180, 150, 2.4), (300, 60, 3), (470, 40, 2.4), (640, 110, 3), (780, 60, 2.6), (820, 210, 2.4), (90, 260, 2.4)])  # fmt: skip
    waves = "".join(stroke(f"M{x} {y}q18 -12 36 0t36 0", 5, "#4c79b0") for x, y in [(60, 520), (260, 556), (420, 510), (600, 548), (740, 512)])  # fmt: skip
    return "".join(
        [
            rect(0, 0, 860, 640, "#223a6b"),
            dots("night", 0, 120, 860, 330, "#2c4a83", 20, (0.4, 7)),
            stars,
            disc(690, 170, 88, "#fdf3cf"), disc(664, 150, 14, "#e8dcae"), disc(716, 200, 20, "#e8dcae"),
            rect(0, 470, 860, 160, "#2f5a94"), stroke("M-10 470H870", 7, INK), waves,
            put(
                410, 330,
                outlined("M-330 -50L-400 -170H-330L-250 -70Z", "#e2603c", 9, INK),
                outlined("M-340 -10Q-330 -92 -210 -92H190Q330 -88 372 -6Q330 44 190 44H-210Q-320 40 -340 -10Z", "#fdfaf2", 9, INK),
                flat("M-334 6Q-300 38 -210 39H190Q310 36 362 6Z", "#6fb7d6"),
                outlined("M250 -78Q312 -70 342 -34H262Z", "#bfe6ee", 7, INK),
                f'<clipPath id="glass"><path d="{glass}"/></clipPath>', flat(glass, "#ffe9a8"),
                f'<g clip-path="url(#glass)">{person("roca", -64, -20, 0.125)}{person(f"{hero}_nacional", 16, -18, 0.13)}</g>',
                stroke(glass, 6, INK),
                outlined("M-60 14H70L-50 150H-120Z", "#d7dce4", 9, INK),
                turn=-7,
            ),
        ]
    )  # fmt: skip


def stays(hero: str) -> str:
    """Roca stops at the players' door."""
    del hero
    return "".join(
        [
            rect(0, 0, 440, 480, "#56607f"),
            dots("wall", 0, 0, 440, 480, "#495270", 18, (7, 1)),
            outlined("M250 -10H460V500H250Z", "#ffe9a8", 9, INK),
            glow("door", 390, 220, 260, "#fffdf0", 0.9),
            person("roca", 192, 352, 0.76),
        ]
    )


def plate(hero: str) -> str:
    """The foot of the cup, with the score of the last final."""
    del hero
    return "".join(
        [
            rays(220, 60, ("#3a2f5c", "#463a6c"), 20, 6),
            outlined("M130 -20H310L330 150H110Z", "#d08e1f", 10, INK),
            flat("M150 -16H200L186 146H124Z", "#f6bf3b"),
            outlined("M60 150H380V430H60Z", "#6d3b26", 10, INK),
            flat("M66 156H374V172H66Z", "#8f5433"),
            box(106, 216, 228, 128, "#f6d27a", 8, 8, INK),
            disc(122, 232, 5, INK), disc(318, 232, 5, INK), disc(122, 328, 5, INK), disc(318, 328, 5, INK),
            score(130, 250, 1.14, INK),
            rect(-10, 430, 460, 60, "#2a2140"), stroke("M-10 430H450", 9, INK),
        ]
    )  # fmt: skip


def tiburon(hero: str) -> str:
    return "".join(
        [
            rays(250, 300, ("#1f6f86", "#268099"), 22, 4),
            dots("deep", 0, 240, 860, 240, "#195c70", 18, (0.4, 7)),
            speed(250, 300, 360, "#5fc0d6", 34),
            person(
                f"{hero}_nacional",
                700,
                396,
                0.7,
                eyes="narrow",
                mouth="grin",
                flip=True,
            ),
            other("tiburon_mundial", 250, 356, 1.0),
        ]
    )


PAGES = [
    [
        Panel("plane", (20, 20, 860, 600), plane),
        Panel("stays", (20, 632, 440, 470), stays, hero=False, cut=((0, 0), (28, 0), (0, 0), (0, 0))),
        Panel("plate", (440, 632, 440, 470), plate, hero=False, cut=((0, 0), (0, 0), (0, 0), (28, 0))),
        Panel("tiburon", (20, 1114, 860, 466), tiburon),
    ],
    [
        Panel(
            "rivals", (20, 20, 860, 1560),
            faces([
                [("fanfarron_mundial", "grin", "#d9774a"), ("maniaca_mundial", "wink", "#cf6f6a")],
                [("cazadora_mundial", "rest", "#3c8c74"), ("cabulera_mundial", "rest", "#d9b96a")],
                [("sombra_mundial", "narrow", "#5d4a86"), ("calculadora_mundial", "rest", "#4c94b4")],
                [("voltio_mundial", "grin", "#c94a2c"), ("tiburon_mundial", "rest", "#1f6f86")],
            ], lean=34),
            hero=False,
        ),
    ],
]  # fmt: skip
