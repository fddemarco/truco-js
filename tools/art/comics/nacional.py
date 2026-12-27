"""Before the Nacional: Barracuda says that her brother, the world champion, never tells how he won."""

# ruff: noqa: E501

from comics.faces import faces
from comics.kit import (
    INK,
    Panel,
    box,
    disc,
    dots,
    flat,
    outlined,
    poly,
    put,
    rays,
    rect,
    stroke,
)
from comics.people import other, person


def train(hero: str) -> str:
    """The train to the mountains."""
    snow = "#fdfaf2"
    peaks = [(-60, 200, 300, "#7a86b8"), (250, 120, 340, "#6875aa"), (560, 190, 320, "#7a86b8"), (760, 130, 300, "#6875aa")]  # fmt: skip
    mountains = "".join(
        outlined(poly([(x - half, 430), (x, top), (x + half, 430)]), colour, 7, INK)
        + flat(poly([(x, top + 8), (x + half * 0.27, top + (430 - top) * 0.29), (x + half * 0.1, top + (430 - top) * 0.22), (x, top + (430 - top) * 0.34), (x - half * 0.12, top + (430 - top) * 0.23), (x - half * 0.26, top + (430 - top) * 0.29)]), snow)
        for x, top, half, colour in peaks
    )  # fmt: skip

    def car(x: float, inside: str, colour: str = "#3c8c74") -> str:
        glass = "M-118 -150H-12V-52H-118ZM12 -150H118V-52H12Z"
        wheels = "".join(disc(w, 2, 25, "#c9ccd2", 8, INK) for w in (-100, -44, 44, 100))
        return put(
            x, 510,
            outlined("M-150 0V-170Q-150 -186 -134 -186H134Q150 -186 150 -170V0Z", colour, 8, INK),
            flat("M-146 -36H146V-18H-146Z", "#fff1c4"),
            f'<clipPath id="car{int(x)}"><path d="{glass}"/></clipPath>',
            flat(glass, "#cdeef2"), f'<g clip-path="url(#car{int(x)})">{inside}</g>', stroke(glass, 7, INK), wheels,
        )  # fmt: skip

    steam = "".join(disc(x, y, r, "#fffdf6", 6, INK) for x, y, r in [(610, 172, 42), (684, 210, 34), (744, 256, 25)])  # fmt: skip
    engine = put(
        752, 510,
        outlined("M-116 0V-176H-20V-128H92Q110 -128 110 -106V0Z", "#e2603c", 8, INK),
        box(-98, -152, 60, 54, "#cdeef2", 7, 4, INK),
        outlined("M40 -128L32 -186H82L74 -128Z", "#2a2526", 7, INK),
        disc(104, -76, 14, "#ffe08a", 6, INK),
        outlined("M96 -20L150 8H70Z", "#f2b233", 7, INK),
        *(disc(w, 0, 30, "#c9ccd2", 8, INK) for w in (-74, 0, 72)),
    )  # fmt: skip
    return "".join(
        [
            rays(430, 330, ("#86cfe0", "#9bdae8"), 26, 2),
            mountains,
            flat("M-10 420Q260 392 520 424T880 414V620H-10Z", "#a8b35a"),
            stroke("M-10 420Q260 392 520 424T880 414", 7, INK),
            dots("hills", 0, 430, 860, 80, "#94a04a", 18, (0.4, 6)),
            rect(0, 536, 860, 90, "#8a6a4a"), stroke("M-10 538H870", 11, INK),
            "".join(stroke(f"M{x} 552V572", 16, "#5f4530") for x in range(20, 870, 60)),
            steam,
            car(150, person("roca", -64, -78, 0.3) + person(f"{hero}_provincial", 66, -74, 0.3)),
            car(464, "", "#f2b233"), engine,
        ]
    )  # fmt: skip


def sister(hero: str) -> str:
    del hero
    return "".join(
        [
            rays(220, 260, ("#1f5f6b", "#256e7b"), 18, 4),
            dots("sea", 0, 200, 440, 290, "#194f59", 18, (0.4, 7)),
            other("barracuda", 220, 352, 0.84),
        ]
    )


def never(hero: str) -> str:
    del hero
    return "".join(
        [
            rect(0, 0, 440, 480, "#3a3158"),
            dots("dusk", 0, 0, 440, 480, "#2f2749", 18, (7, 1)),
            other("barracuda", 220, 384, 1.04, "narrow"),
        ]
    )


def silence(hero: str) -> str:
    """Nobody says a word, and Roca drinks his mate."""
    return "".join(
        [
            rect(0, 0, 860, 480, "#d9b96a"),
            dots("quiet", 0, 0, 860, 480, "#c7a24f", 18, (7, 1)),
            person("roca", 250, 340, 0.94, eyes="shut", mouth="tight"),
            person(f"{hero}_provincial", 650, 356, 0.86, eyes="wide", brows=6),
        ]
    )


PAGES = [
    [
        Panel("train", (20, 20, 860, 600), train),
        Panel("sister", (20, 632, 440, 470), sister, hero=False, cut=((0, 0), (0, 0), (28, 0), (0, 0))),
        Panel("never", (440, 632, 440, 470), never, hero=False, cut=((28, 0), (0, 0), (0, 0), (0, 0))),
        Panel("silence", (20, 1114, 860, 466), silence),
    ],
    [
        Panel(
            "rivals", (20, 20, 860, 1560),
            faces([
                [("chispa", "wink", "#5d4a86"), ("penumbra", "rest", "#4c94b4")],
                [("timbera", "grin", "#d9774a"), ("cometa", "rest", "#3c8c74")],
                [("barracuda", "narrow", "#1f5f6b")],
            ]),
            hero=False,
        ),
    ],
]  # fmt: skip
