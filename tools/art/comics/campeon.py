"""After Tiburón's series: he tells how he got his title, and somebody waits at the club."""

# ruff: noqa: E501

from comics.kit import (
    INK,
    C,
    Panel,
    box,
    curve,
    dots,
    ellipse,
    flat,
    glow,
    lamp,
    outlined,
    photo,
    put,
    rays,
    rect,
    score,
    stroke,
    table,
)
from comics.opening import champion, room, street
from comics.people import other, person

# An old photo's colours, for what happened long ago.
OLD, OLD_DARK = "#cdb287", "#b89a6c"


def old(inside: str) -> str:
    """A drawing as an old photo: its colours, in brown."""
    return (
        '<filter id="old" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="'
        '.42 .5 .15 0 .03  .36 .46 .13 0 .01  .27 .36 .1 0 -.01  0 0 0 1 0"/></filter>'
        f'<g filter="url(#old)">{inside}</g>'
    )


def well_played(hero: str) -> str:
    return "".join(
        [
            rays(560, 300, ("#1f6f86", "#268099"), 22, 4),
            dots("deep", 0, 300, 860, 300, "#195c70", 18, (0.4, 7)),
            other("tiburon_mundial", 580, 410, 1.12),
            person(f"{hero}_nacional", 180, 470, 0.86, mouth="laugh", brows=8),
        ]
    )


def never_best(hero: str) -> str:
    del hero
    return "".join(
        [
            rect(0, 0, 440, 480, "#17424f"),
            dots("sad", 0, 0, 440, 480, "#123640", 18, (7, 1)),
            other("tiburon_mundial", 220, 366, 0.98, "narrow"),
        ]
    )


def the_board(hero: str) -> str:
    """The score of that final, in chalk."""
    del hero
    chalk = "#f6efdd"
    return old(
        "".join(
            [
                rect(0, 0, 440, 480, OLD),
                dots("old-a", 0, 0, 440, 480, OLD_DARK, 18, (6, 1)),
                box(46, 60, 348, 300, "#6b4a2c", 10, 8, INK),
                box(70, 84, 300, 252, "#2f3b38", 7, 0, INK),
                score(96, 156, 1.56, chalk),
                box(240, 344, 60, 12, chalk, 4, 4, INK),
                stroke("M130 360L104 490M310 360L336 490", 14, INK),
            ]
        )
    )  # fmt: skip


def walks_away(hero: str) -> str:
    """He leaves by the lit door, and Tiburón is left at the table with his cards."""
    del hero
    back = "".join(
        [
            outlined(curve([(-74, 150, C), (-86, 60), (-50, 16), (0, 8), (50, 16), (86, 60), (74, 150, C)]), "#2a2526", 8, INK),
            outlined("M-58 146L-50 300H-8L0 170L8 300H50L58 146Z", "#2a2526", 8, INK),
            outlined(curve([(-60, 40, C), (-74, -20), (-60, -84), (0, -108), (60, -84), (74, -20), (60, 40, C), (40, 62, C), (24, 44), (0, 70, C), (-22, 44), (-40, 62, C)]), "#f4f0ea", 8, INK),
            stroke("M-4 -100Q-10 -30 -30 40M8 -100Q24 -30 28 40M-32 -84Q-50 -30 -50 30", 4.6, INK),
        ]
    )  # fmt: skip
    return old(
        "".join(
            [
                room(860, 480, "old-b", 0.72),
                outlined("M540 -10H800V400H540Z", "#fffbe8", 10, INK),
                glow("way", 670, 210, 330, "#ffffff", 0.95),
                put(670, 176, back, size=0.82),
                other("tiburon", 220, 330, 0.8, "wide"),
                table(414, 520, 90),
            ]
        )
    )


def club_again(hero: str) -> str:
    hair = [
        (696, 372, C),
        (688, 330),
        (702, 306),
        (724, 300),
        (746, 306),
        (760, 330),
        (752, 372, C),
    ]
    return street(f"{hero}_mundial", flat(curve(hair), "#8a4f24"))


def beret(hero: str) -> str:
    """Roca's things on the table: the beret, the mate, and his moustache on top of them."""
    del hero
    hat = [
        (-128, 26, C),
        (-150, -14),
        (-118, -66),
        (-30, -92),
        (70, -86),
        (136, -44),
        (140, 6),
        (112, 28, C),
        (0, 40),
    ]
    lash = [
        (0, 0),
        (22, -22),
        (56, -26),
        (84, -4),
        (116, -20, C),
        (104, 22),
        (64, 34),
        (26, 26),
        (0, 10),
    ]
    half = outlined(curve(lash), "#dcdbdd", 6, INK) + stroke(
        "M22 6Q50 18 82 10M30 -8Q54 -8 70 4", 4, "#8d8c94"
    )
    return "".join(
        [
            room(440, 480, "in-c", 0.56),
            lamp(220, 20, 0.62),
            table(306, 440, 200),
            ellipse(186, 372, 156, 22, "#6b3a1e"),
            put(
                180, 342,
                outlined(curve(hat), "#2c2c30", 8, INK),
                flat(curve([(-110, -20), (-80, -62), (-10, -78), (-40, -50)]), "#4a4a52"),
                outlined("M-14 -88Q-20 -114 -2 -124L12 -118Q2 -104 6 -88Z", "#2c2c30", 6, INK),
            ),
            put(150, 420, half, '<g transform="scale(-1 1)">' + half + "</g>", size=0.86),
            put(
                352, 372,
                stroke("M10 -56L40 -132L64 -138", 12, INK), stroke("M10 -56L40 -132L64 -138", 5, "#d9dbe2"),
                outlined(curve([(-34, -52), (-50, -4), (-34, 36), (34, 36), (50, -4), (34, -52)]), "#7a4a2c", 7, INK),
                ellipse(0, -52, 35, 10, "#5f8a3a", f'stroke="{INK}" stroke-width="7"'),
            ),
        ]
    )  # fmt: skip


def looks(hero: str) -> str:
    """The player looks at the photo, and understands."""
    return "".join(
        [
            room(440, 480, "in-d", 0.8),
            glow("wall", 330, 130, 220, "#ffe2a0", 0.8),
            photo(338, 128, 158, champion(), 3),
            person(f"{hero}_mundial", 176, 420, 0.86, eyes="wide", mouth="gape", brows=6),
        ]
    )


def somebody(hero: str) -> str:
    """Somebody is already at the table: only a shape against the light."""
    dark = "#24141a"
    shape = "".join(
        [
            flat(
                curve(
                    [
                        (-150, 230),
                        (-132, 120),
                        (-60, 84),
                        (60, 84),
                        (132, 120),
                        (150, 230),
                    ]
                ),
                dark,
            ),
            flat(
                curve(
                    [
                        (-104, 100, C),
                        (-128, 20),
                        (-104, -80),
                        (0, -128),
                        (104, -80),
                        (128, 20),
                        (104, 100, C),
                        (74, 60),
                        (0, 78),
                        (-74, 60),
                    ]
                ),
                dark,
            ),
        ]
    )
    return "".join(
        [
            rect(0, 0, 860, 460, "#5a2a24"),
            glow("lit", 540, 170, 380, "#ffd070", 1),
            lamp(540, 40, 0.8),
            put(540, 210, shape),
            table(370, 860, 100, ("#5f3520", "#45240f", "#8a4f2a")),
            person(f"{hero}_mundial", 140, 400, 0.72, eyes="wide", flip=True),
        ]
    )  # fmt: skip


def true_champion(hero: str) -> str:
    del hero
    return "".join(
        [
            rays(430, 520, ("#8f1f2c", "#a62a36"), 28, 3),
            dots("red", 0, 900, 860, 660, "#741622", 22, (0.4, 9)),
            glow("him", 430, 660, 560, "#ffd98a", 0.75),
            lamp(430, 150, 1.5),
            person("roca_campeon", 430, 1010, 2.02),
            table(1390, 860, 190),
        ]
    )


PAGES = [
    [
        Panel("played", (20, 20, 860, 600), well_played),
        Panel("best", (20, 632, 440, 470), never_best, hero=False, cut=((0, 0), (0, 0), (28, 0), (0, 0))),
        Panel("board", (440, 632, 440, 470), the_board, hero=False, cut=((28, 0), (0, 0), (0, 0), (0, 0))),
        Panel("away", (20, 1114, 860, 466), walks_away, hero=False),
    ],
    [
        Panel("club", (20, 20, 860, 620), club_again),
        Panel("beret", (20, 652, 440, 470), beret, hero=False, cut=((0, 0), (28, 0), (0, 0), (0, 0))),
        Panel("looks", (440, 652, 440, 470), looks, cut=((0, 0), (0, 0), (0, 0), (28, 0))),
        Panel("steps", (20, 1134, 860, 446), somebody),
    ],
    [Panel("champion", (20, 20, 860, 1560), true_champion, hero=False)],
]  # fmt: skip
