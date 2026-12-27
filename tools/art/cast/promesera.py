"""Promesera: Cabulera's aunt. The same eyes, a braided crown with a ribbon for each promise, and a shawl."""

# ruff: noqa: E501
import math
from dataclasses import replace

from cast import cabulera
from cast import wardrobe as w
from cast.kit import C

LOOK = cabulera.LOOK
INK = LOOK.ink
AXIS = cabulera.AXIS
HAIR = ("#8a4a3a", "#66322c", "#b8755c")
RED = ("#d65753", "#a83a3d")
LACE = ("#f6efe3", "#d8c9bb")

CROWN = [
    (300, 540, C), (278, 470), (272, 390), (290, 300), (336, 226), (410, 180), (512, 166), (614, 180), (688, 226), (734, 300), (752, 390), (746, 470), (724, 540, C),
    (714, 470), (700, 410), (664, 350), (600, 300), (512, 268, C), (424, 300), (360, 350), (324, 410), (310, 470),
]  # fmt: skip
SHAWL = [
    (430, 676, C),
    (350, 700),
    (290, 770),
    (262, 868, C),
    (340, 880),
    (430, 860),
    (512, 800, C),
    (594, 860),
    (684, 880),
    (762, 868, C),
    (734, 770),
    (674, 700),
    (594, 676, C),
    (512, 752, C),
]


def braid() -> str:
    """The braid round the head, plait by plait, with a ribbon through it."""
    parts = []
    turns = [math.radians(a) for a in range(-164, -15, 17)]
    for i, a in enumerate(turns):
        x, y = 512 + 232 * math.cos(a), 384 + 212 * math.sin(a)
        ribbon = i % 3 == 1
        base, dark = RED if ribbon else HAIR[:2]
        turn = math.degrees(a) + 90 + 24
        parts.append(
            f'<g transform="translate({x:.1f} {y:.1f}) rotate({turn:.1f})">'
            + w.piece(
                f"plait-{i}",
                [(-46, 4), (-26, -26), (10, -32), (42, -10), (44, 10), (18, 28), (-22, 26)],
                base,
                INK,
                9,
                w.flat([(-50, 14), (0, 14), (50, 4), (50, 50), (-50, 50)], dark),
                *(
                    []
                    if ribbon
                    else [w.flat([(-24, -14), (-4, -22), (16, -20), (-4, -12)], HAIR[2])]
                ),
            )
            + "</g>"
        )
    return "\n".join(parts)


def medal() -> str:
    return (
        f'<g id="medal"><path fill="none" stroke="{INK}" stroke-width="5" d="M468 690Q486 740 512 750Q538 740 556 690"/>'
        f'<ellipse cx="512" cy="762" rx="19" ry="22" fill="#e6b04a" stroke="{INK}" stroke-width="6"/>'
        f'<path fill="#fff0c4" d="M512 748L516 758H526L518 765L521 776L512 769L503 776L506 765L498 758H508Z"/></g>'
    )


def shawl() -> str:
    hem = [
        w.flat(w.oval(x, y, 11, 11), LACE[1])
        for x, y in (
            (292, 838),
            (330, 846),
            (370, 846),
            (410, 836),
            (448, 816),
            (482, 792),
            (732, 838),
            (694, 846),
            (654, 846),
            (614, 836),
            (576, 816),
            (542, 792),
        )
    ]
    dots = [
        w.flat(w.oval(x, y, 6, 6), LACE[1])
        for x, y in (
            (340, 780),
            (384, 790),
            (360, 740),
            (404, 744),
            (430, 780),
            (684, 780),
            (640, 790),
            (664, 740),
            (620, 744),
            (594, 780),
        )
    ]
    fringe = "".join(
        f"M{x} {y}v28"
        for x, y in (
            (276, 874),
            (302, 878),
            (328, 882),
            (354, 880),
            (380, 876),
            (644, 876),
            (670, 880),
            (696, 882),
            (722, 878),
            (748, 874),
        )
    )
    return (
        f'<path stroke="{INK}" stroke-width="8" stroke-linecap="round" d="{fringe}"/>\n'
        + w.piece("shawl", SHAWL, LACE[0], INK, 9.5, *hem, *dots)
    )


BASE = cabulera.AVATAR
DRESS = {
    "cardigan": "#7a3b63",
    "cardigan-dark": "#5a2949",
    "cardigan-light": "#a35f88",
    "top": "#e9c9b6",
    "top-shade": "#cba593",
}
CARDS = (
    w.oval(448, 912, 46, 38)
    + w.oval(566, 912, 46, 38)
    + "M422 817L469 801V792L548 789L553 801L603 816L586 900H440Z"
)

AVATAR = replace(
    BASE,
    id="promesera",
    name="Promesera",
    frame=(162, 82, 700),
    body=w.body(
        w.FULL_BOX, w.oval(511.5, 450, 188, 194),
        w.clothes("cabulera", "M0 668H460V640H564V668H1024V1024H0Z", DRESS, without=("hair", "hair-dark", "hair-light", "ribbon", "ribbon-dark", "horseshoe", "gold")),
        shawl(),
        medal(),
        w.clothes("cabulera", CARDS, name="hands", only=w.HANDS),
        w.ears(288, 736, 478, LOOK.skin, LOOK.shade, INK),
        w.piece("stud-left", w.oval(284, 528, 11, 11), RED[0], INK, 6), w.piece("stud-right", w.oval(740, 528, 11, 11), RED[0], INK, 6),
        w.head(511.5, 450, 193, 199, LOOK.skin, LOOK.shade, INK, 11),
        w.piece(
            "hair", CROWN, HAIR[0], INK, 10.5,
            w.flat([(290, 550), (300, 440), (350, 350), (424, 290), (512, 256), (600, 290), (674, 350), (724, 440), (734, 550), (700, 560), (690, 400), (512, 220), (334, 400), (324, 560)], HAIR[1]),
            w.flat([(476, 180, C), (500, 172), (506, 220), (506, 270, C), (470, 282), (440, 296, C), (462, 240)], "#d9cdc6"),
            w.flat([(330, 330), (360, 280), (400, 246), (384, 280), (350, 336)], HAIR[2]), w.flat([(630, 250), (668, 284), (690, 330), (656, 296)], HAIR[2]),
            w.line([(512, 166), (508, 220), (512, 268)], INK, [6, 6, 5]), w.line([(494, 230), (420, 262), (350, 330), (314, 410)], INK, [0.6, 5, 5, 0.6]), w.line([(530, 230), (604, 262), (674, 330), (710, 410)], INK, [0.6, 5, 5, 0.6]),
        ),
        braid(),
    ),
)  # fmt: skip
