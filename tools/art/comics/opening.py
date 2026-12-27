"""How the story starts: someone new walks into the club, bluffs Roca with a four, and Roca laughs
for the first time in years."""

# ruff: noqa: E501

from comics.kit import (
    INK,
    C,
    Panel,
    boom,
    box,
    card,
    curve,
    disc,
    dots,
    ellipse,
    flat,
    glow,
    outlined,
    photo,
    poly,
    put,
    rays,
    rect,
    speed,
    stroke,
    table,
)  # fmt: skip
from comics.people import person

WALL, WALL_DARK, WAINSCOT = "#c8793f", "#a65d30", "#6d3b26"


def letters(word: str, x: float, y: float, size: float, colour: str) -> str:
    """The club's sign."""
    shapes = {
        "C": "M34 10C24 -4 2 2 2 26C2 50 24 56 34 42",
        "L": "M4 0V52H32",
        "U": "M4 0V34C4 58 34 58 34 34V0",
        "B": "M4 0V52H20C40 52 40 26 18 25C36 24 34 0 18 0H4M4 25H18",
    }
    return put(
        x, y,
        *(f'<g transform="translate({i * 50} 0)">{stroke(shapes[c], 10, colour)}</g>' for i, c in enumerate(word)),
        size=size,
    )  # fmt: skip


BERET = flat(
    curve([(686, 336), (694, 312), (730, 300), (766, 318), (764, 336), (724, 330)]),
    "#8a4f24",
)


def street(hero: str, hat: str = BERET) -> str:
    """The club at a corner at night, and the hero in the street. `hat` is on whoever is inside."""
    stars = "".join(disc(x, y, r, "#fdf3cf") for x, y, r in [(30, 40, 3), (170, 60, 2.4), (250, 48, 3), (330, 110, 2), (90, 210, 2.4), (420, 40, 3), (505, 96, 2), (205, 190, 2)])  # fmt: skip
    houses = flat(poly([(-10, 330), (90, 330), (90, 270), (190, 270), (190, 340), (300, 340), (300, 300), (390, 300), (390, 560), (-10, 560)]), "#1c2a4d")  # fmt: skip
    lit = "".join(box(x, y, 26, 34, "#f0b651", 4, 0, INK) for x, y in [(30, 365), (120, 305), (150, 380), (330, 340)])  # fmt: skip
    club = "".join(
        [
            outlined("M392 150H860V560H392Z", "#d9774a", 8, INK),
            flat("M396 154H470V560H396Z", "#b75a38"),
            outlined("M372 118H880V158H372Z", "#efc37a", 8, INK),
            # The window, with who is inside only as shadows.
            box(640, 262, 176, 130, "#ffd873", 8, 0, INK),
            flat(curve([(700, 392, C), (706, 378), (694, 352), (708, 330), (740, 330), (752, 352), (740, 378), (746, 392, C)]), "#a8662e"),
            hat,
            stroke("M728 262V392M640 326H816", 6, INK),
            # The door, open.
            box(486, 272, 112, 240, "#ffd873", 8, 0, INK),
            outlined("M486 272L444 296V530L486 512Z", "#3f6d58", 7, INK),
            disc(456, 414, 5, "#efc37a", 3, INK),
            box(470, 508, 144, 18, "#8b8f9c", 6, 0, INK),
            # The sign.
            outlined("M500 176H800V244H500Z", "#264f43", 7, INK),
            letters("CLUB", 553, 184, 0.98, "#fff0c2"),
        ]
    )  # fmt: skip
    light = flat(poly([(486, 524), (598, 524), (640, 640), (330, 640)]), "#ffd873").replace("<path", '<path opacity="0.5"')  # fmt: skip
    post = (
        glow("post", 352, 196, 120, "#ffe9a8", 0.75)
        + stroke("M352 560V210", 12, INK)
        + outlined("M330 212L338 172H366L374 212Z", "#ffe9a8", 6, INK)
        + outlined("M326 174H378L352 152Z", "#394a72", 6, INK)
    )
    return "".join(
        [
            rect(0, 0, 860, 640, "#223a6b"),
            dots("night", 0, 60, 860, 330, "#2c4a83", 20, (0.4, 7)),
            disc(90, 96, 44, "#fdf3cf", 0),
            disc(109, 86, 38, "#223a6b", 0),
            stars, houses, lit,
            rect(0, 524, 860, 120, "#46527a"),
            stroke("M-10 524H870", 7, INK),
            light, club, post,
            person(hero, 200, 566, 0.92, brows=8),
        ]
    )  # fmt: skip


def room(w: float, h: float, name: str, floor: float = 0.62) -> str:
    """The club inside: a warm wall over dark boards."""
    y = h * floor
    boards = "".join(stroke(f"M{x} {y + 14}V{h}", 4, "#4f2a1b") for x in range(20, int(w), 74))
    return "".join(
        [
            rect(0, 0, w, h, WALL),
            dots(name, 0, 0, w, y, WALL_DARK, 18, (6.4, 0.6)),
            rect(0, y, w, h - y, WAINSCOT),
            boards,
            outlined(f"M-20 {y - 8}H{w + 20}V{y + 14}H-20Z", "#8f5433", 6, INK),
        ]
    )


def champion(x: float = 0, y: float = 0, size: float = 1) -> str:
    """Whoever is in the photo of the club, in the colours of an old photo: long white hair, a black
    suit. Only his eyes are Roca's."""
    ink, paper, grey, dark = "#4a3a2c", "#fbf3df", "#d9c9a8", "#6d5a46"
    return put(
        x, y,
        rect(-100, -100, 200, 200, "#bda67f"),
        outlined(curve([(-74, 100), (-62, 58), (-20, 40), (20, 40), (62, 58), (74, 100)]), dark, 5, ink),
        outlined("M-16 42L0 66L16 42Z", paper, 4, ink),
        outlined(curve([(-56, -14), (-64, 22), (-50, 52), (-34, 30), (34, 30), (50, 52), (64, 22), (56, -14)]), grey, 5, ink),
        ellipse(0, -10, 46, 47, paper, f'stroke="{ink}" stroke-width="5"'),
        outlined(curve([(-50, 4), (-56, -34), (-30, -66), (-6, -66), (26, -72), (54, -40), (50, 4), (38, -26), (4, -44), (-34, -22)]), "#fffaf0", 5, ink),
        stroke("M-34 -10H-9M9 -10H34", 4.4, ink),
        flat("M-28 -8H-14A7 7 0 0 1 -28 -8ZM14 -8H28A7 7 0 0 1 14 -8Z", ink),
        stroke("M-8 16Q4 17 12 11", 3.6, ink),
        size=size,
    )  # fmt: skip


def roca_sits(hero: str) -> str:
    del hero
    return "".join(
        [
            room(440, 470, "in-a", 0.74),
            glow("warm", 220, 300, 300, "#ffd98a", 0.7),
            person("roca", 214, 388, 0.66, brows=5),
            table(434, 440, 80),
        ]
    )


def bad_cards(hero: str) -> str:
    """The hand: a four, a five and a four."""
    del hero
    return "".join(
        [
            rays(222, 560, ("#3c8c74", "#357e68"), 18),
            card("5-basto", 130, 256, 158, -16),
            card("4-oro", 318, 256, 158, 16),
            card("4-copa", 224, 232, 172),
        ]
    )


def truco(hero: str) -> str:
    return "".join(
        [
            rays(560, 330, ("#f2b233", "#f7c85a"), 16),
            dots("loud", 0, 260, 860, 260, "#e08f27", 18, (0.4, 7)),
            speed(560, 330, 330, "#fff1c4", 46),
            person(hero, 610, 336, 1.02, eyes="narrow", mouth="grin", turn=3),
        ]
    )


def doubts(hero: str) -> str:
    del hero
    return "".join(
        [
            rect(0, 0, 440, 470, "#5d4a86"),
            dots("doubt", 0, 0, 440, 470, "#4c3b72", 18, (7, 1)),
            person("roca", 212, 372, 0.98, eyes="narrow", mouth="rest"),
        ]
    )


def the_four(hero: str) -> str:
    del hero
    return "".join(
        [
            rays(212, 250, ("#2e7a5c", "#276a50"), 20, 5),
            boom(212, 256, 226, "#fff1c4", 15, 0.7, 5, 9, 1),
            boom(212, 256, 178, "#f2b233", 13, 0.74, 9, 0, 1),
            card("4-copa", 212, 256, 168, 11),
        ]
    )  # fmt: skip


def laughs(hero: str) -> str:
    del hero
    ha = "M-6 -20C-16 -6 -16 8 -6 20"
    return "".join(
        [
            rays(300, 330, ("#e2603c", "#ef7d4d"), 18, 4),
            dots("joy", 0, 230, 860, 270, "#c94a2c", 18, (0.4, 6.6)),
            person("roca", 280, 392, 1.02, eyes="shut", mouth="laugh", brows=16, turn=-5),
            *(put(x, y, stroke(ha, 9, INK), turn=t, size=1.3) for x, y, t in [(58, 250, 0), (34, 250, 0)]),
            table(462, 860, 60),
        ]
    )  # fmt: skip


def the_photo(hero: str) -> str:
    return "".join(
        [
            room(860, 500, "in-b", 0.66),
            glow("wall", 430, 150, 260, "#ffe2a0", 0.75),
            photo(430, 150, 200, champion(), -2),
            person("roca", 170, 372, 0.8, brows=6),
            person(hero, 690, 384, 0.8, eyes="wide", flip=True),
            table(456, 860, 120),
        ]
    )


def cup(x: float, y: float, size: float) -> str:
    """The cup of the league, over the barrio like a sun."""
    gold, dark, light = "#f6bf3b", "#d08e1f", "#ffe59a"
    handle = stroke("M-92 -120C-190 -150 -190 10 -66 6", 34, INK) + stroke("M-92 -120C-190 -150 -190 10 -66 6", 18, gold)  # fmt: skip
    return put(
        x, y,
        handle, f'<g transform="scale(-1 1)">{handle}</g>',
        outlined("M-22 40H22L30 110H-30Z", dark, 9, INK),
        outlined("M-84 108H84V150H-84Z", "#6d3b26", 9, INK),
        outlined("M-112 -170H112C112 -40 74 52 0 52C-74 52 -112 -40 -112 -170Z", gold, 9, INK),
        flat("M-94 -152H-60C-60 -60 -40 6 -10 36C-70 20 -94 -60 -94 -152Z", light),
        flat("M106 -164C106 -46 70 44 8 47C60 10 76 -70 78 -164Z", dark),
        outlined("M-122 -190H122V-158H-122Z", light, 9, INK),
        size=size,
    )  # fmt: skip


def flags(y: float, w: float, sag: float) -> str:
    """The little flags of a party, from side to side."""
    colours = ("#e2603c", "#fff4e2", "#3c8c74", "#f2b233")
    out = [stroke(f"M-10 {y}Q{w / 2} {y + 2 * sag} {w + 10} {y}", 5, INK)]
    for i in range(12):
        t = (i + 0.5) / 12
        x, top = t * w, y + 4 * sag * t * (1 - t)
        out.append(outlined(f"M{x - 25} {top - 2}H{x + 25}L{x} {top + 48}Z", colours[i % 4], 5, INK))  # fmt: skip
    return "".join(out)


def barrio(y: float) -> str:
    """Low houses, the plaza's trees and a water tank."""
    houses = [(-10, 150, 170, "#e98a5b"), (130, 170, 230, "#f3cf7a"), (290, 130, 150, "#86c2a4"), (410, 180, 260, "#e98a5b"), (580, 130, 180, "#f0e0bd"), (700, 180, 220, "#86c2a4")]  # fmt: skip
    out = []
    for i, (x, w, h, colour) in enumerate(houses):
        out.append(outlined(f"M{x} {y}V{y - h}H{x + w}V{y}Z", colour, 7, INK))
        out.append(box(x - 6, y - h - 12, w + 12, 18, "#8f5433", 6, 0, INK))
        for k in range(2):
            out.append(box(x + 26 + k * (w - 82), y - h + 36, 32, 42, "#3d5f86" if (i + k) % 3 else "#ffe08a", 5, 0, INK))  # fmt: skip
    trees = "".join(
        stroke(f"M{x} {y}V{y - 70}", 14, INK)
        + outlined(curve([(x - 62, y - 80), (x - 40, y - 140), (x, y - 160), (x + 44, y - 138), (x + 60, y - 84), (x, y - 60)]), "#3f7d4e", 7, INK)
        for x in (110, 566)
    )  # fmt: skip
    return "".join(out) + trees


def teacher(hero: str) -> str:
    """Both of them, the club's scarf on, and the first league ahead."""
    return "".join(
        [
            rays(430, 360, ("#7fc9e0", "#9ad9ea"), 26, 4),
            dots("day", 0, 560, 860, 420, "#62b3cd", 20, (0.4, 8)),
            glow("sun", 430, 360, 420, "#fff6cf", 0.95),
            flags(64, 860, 46),
            cup(430, 390, 1.02),
            barrio(1010),
            rect(0, 1010, 860, 560, "#d9b98a"),
            stroke("M-10 1010H870", 7, INK),
            person("roca", 236, 1330, 1.12, mouth="grin", brows=10),
            person(f"{hero}_inicio", 632, 1376, 1.08, mouth="laugh", brows=8),
        ]
    )


# Three pages of 900 x 1600, with a margin of 20 and 12 between the drawings.
PAGES = [
    [
        Panel("street", (20, 20, 860, 620), street, cut=((0, 0), (0, 0), (0, 18), (0, 0))),
        Panel(
            "roca",
            (20, 652, 440, 470),
            roca_sits,
            hero=False,
            cut=((0, 0), (0, 0), (28, 0), (0, 0)),
        ),
        Panel(
            "cards",
            (440, 634, 440, 488),
            bad_cards,
            hero=False,
            cut=((28, 18), (0, 0), (0, 0), (0, 0)),
        ),
        Panel("truco", (20, 1134, 860, 446), truco),
    ],
    [
        Panel(
            "doubts",
            (20, 20, 440, 470),
            doubts,
            hero=False,
            cut=((0, 0), (28, 0), (0, 0), (0, 0)),
        ),
        Panel(
            "four",
            (440, 20, 440, 470),
            the_four,
            hero=False,
            cut=((0, 0), (0, 0), (0, 0), (28, 0)),
        ),
        Panel("laughs", (20, 502, 860, 520), laughs, hero=False),
        Panel("photo", (20, 1034, 860, 546), the_photo),
    ],
    [Panel("teacher", (20, 20, 860, 1560), teacher)],
]
