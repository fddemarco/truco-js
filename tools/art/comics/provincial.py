"""Before the Provincial: two of the rivals know Roca, and he changes the subject."""

# ruff: noqa: E501

from comics.faces import faces
from comics.kit import (
    INK,
    C,
    Panel,
    box,
    curve,
    disc,
    dots,
    flat,
    outlined,
    put,
    rays,
    rect,
    stroke,
)
from comics.people import other, person


def bus(x: float, y: float, inside: str) -> str:
    """A long-distance bus, with who is at its windows."""
    windows = [(-300, 150), (-138, 150), (24, 150), (186, 110)]
    glass = "".join(f"M{a} -196H{a + w}V-86H{a}Z" for a, w in windows)
    wheel = disc(0, 0, 44, "#2a2526", 9, INK) + disc(0, 0, 19, "#c9ccd2", 6, INK)
    return put(
        x, y,
        outlined("M-340 0V-206Q-340 -240 -304 -240H296Q340 -240 348 -196L364 -84V0Z", "#e2603c", 9, INK),
        flat("M-335 -62H359V-34H-335Z", "#fff1c4"),
        f'<clipPath id="glass"><path d="{glass}"/></clipPath>',
        flat(glass, "#bfe6ee"),
        f'<g clip-path="url(#glass)">{inside}</g>',
        stroke(glass, 8, INK),
        box(340, -58, 22, 22, "#ffe08a", 5, 4, INK),
        put(-206, 4, wheel), put(222, 4, wheel),
    )  # fmt: skip


def road(hero: str) -> str:
    """The pampa from the road."""
    cow = "".join(
        [
            outlined(
                curve(
                    [
                        (-52, -20, C),
                        (-48, -52),
                        (36, -54),
                        (50, -34),
                        (46, -8, C),
                        (-46, -8, C),
                    ]
                ),
                "#fbf6ea",
                6,
                INK,
            ),
            flat(curve([(-20, -50), (6, -52), (8, -34), (-14, -30)]), "#4a3a34"),
            stroke("M-38 -8V18M-22 -8V18M24 -8V18M38 -8V18", 7, INK),
            outlined(
                curve([(-50, -58), (-80, -62), (-90, -38), (-62, -30)]),
                "#fbf6ea",
                6,
                INK,
            ),
        ]
    )
    posts = "".join(stroke(f"M{x} 430V356", 9, INK) for x in range(30, 900, 150))
    return "".join(
        [
            rays(690, 300, ("#f6a04a", "#fbb765"), 26, 3),
            disc(690, 292, 92, "#fff0b8"),
            flat("M-10 330Q220 296 440 322T880 312V640H-10Z", "#8fae4b"),
            dots("grass", 0, 340, 860, 120, "#7b9a3c", 18, (0.4, 7)),
            put(210, 330, cow, size=0.8),
            put(790, 352, cow, size=0.8),
            stroke("M-10 376H870M-10 402H870", 4, INK), posts,
            rect(0, 470, 860, 160, "#5b5f6e"), stroke("M-10 470H870", 7, INK),
            stroke("M30 588H150M270 588H390M510 588H630M750 588H860", 10, "#ffe08a"),
            put(410, 520, bus(0, 0, person("roca", -64, -108, 0.36) + person(f"{hero}_barrial", 100, -106, 0.36, mouth="laugh")), size=0.8),
        ]
    )  # fmt: skip


def notary(hero: str) -> str:
    del hero
    return "".join(
        [
            rect(0, 0, 440, 480, "#d9b96a"),
            dots("a", 0, 0, 440, 480, "#c7a24f", 18, (7, 1)),
            other("escribana", 214, 372, 0.84, "wide"),
        ]
    )


def pilgrim(hero: str) -> str:
    del hero
    return "".join(
        [
            rect(0, 0, 440, 480, "#cf6f6a"),
            dots("b", 0, 0, 440, 480, "#b95853", 18, (7, 1)),
            other("promesera", 232, 440, 0.98, "open"),
        ]
    )


def another(hero: str) -> str:
    """Roca looks the other way."""
    return "".join(
        [
            rays(300, 300, ("#4f8f7d", "#5a9c89"), 18),
            dots("c", 0, 250, 860, 220, "#437d6c", 18, (0.4, 6.6)),
            person("roca", 236, 346, 0.98, eyes="narrow", mouth="tight", turn=-6, flip=True),
            person(f"{hero}_barrial", 676, 366, 0.86, eyes="wide"),
        ]
    )


PAGES = [
    [
        Panel("road", (20, 20, 860, 600), road, cut=((0, 0), (0, 0), (0, 0), (0, 0))),
        Panel("notary", (20, 632, 440, 470), notary, hero=False, cut=((0, 0), (28, 0), (0, 0), (0, 0))),
        Panel("pilgrim", (440, 632, 440, 470), pilgrim, hero=False, cut=((0, 0), (0, 0), (0, 0), (28, 0))),
        Panel("another", (20, 1114, 860, 466), another),
    ],
    [
        Panel(
            "rivals", (20, 20, 860, 1560),
            faces([
                [("payador", "rest", "#d9774a"), ("baqueano", "narrow", "#4f8f7d")],
                [("promesera", "rest", "#cf6f6a")],
                [("escribana", "narrow", "#d9b96a")],
            ]),
            hero=False,
        ),
    ],
]  # fmt: skip
