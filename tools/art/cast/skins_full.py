"""The skins of Sombra, Cazadora, Voltio and Cabulera that the shop sells: the same face, dressed as another."""

# ruff: noqa: E501
from dataclasses import replace

from cast import cabulera, cazadora, mundial, sombra, voltio
from cast import wardrobe as w
from cast.kit import Avatar, C, Look

AXIS = w.FULL_AXIS
GOLD = ("#e9b542", "#b27c28", "#ffe08a")
WHITE = ("#fbfaf7", "#cbc8d2", "#ffffff")


def tones(look: Look) -> tuple[str, str]:
    return look.skin, look.shade


def tie(ink: str, x: float, y: float, size: float, colours: tuple[str, str]) -> str:
    """A bow tie."""
    side = [(x, y, C), (x - 40 * size, y - 27 * size), (x - 66 * size, y - 24 * size, C), (x - 72 * size, y), (x - 66 * size, y + 30 * size, C), (x - 38 * size, y + 27 * size), (x, y + 9 * size, C)]  # fmt: skip
    shade = w.flat([(x - 90, y + 6 * size), (x, y + 2), (x + 90, y + 6 * size), (x + 90, y + 50), (x - 90, y + 50)], colours[1])  # fmt: skip
    return "\n".join([
        *[w.piece(f"bow-{i}", p, colours[0], ink, 8, shade) for i, p in enumerate(w.twice(side, x))],
        w.piece("bow-knot", w.oval(x, y + 3, 14 * size, 16 * size), colours[0], ink, 7.5),
    ])  # fmt: skip


# --- Sombra ------------------------------------------------------------------------------------

DARK = sombra.LOOK.ink
PALE = tones(sombra.LOOK)
HANDS = w.clothes("sombra", mundial.CARDS["sombra"][0], name="cards", only=mundial.CARDS["sombra"][1])  # fmt: skip
BLACK_HAIR = ("#33363c", "#1f2126", "#5f6672")


def shadow(name: str, clothes: str, *on_top: str, behind: str = "", ears: bool = True) -> Avatar:
    """Sombra without his hat: `on_top` goes on his head."""
    return replace(
        sombra.AVATAR,
        id=f"sombra_{name}",
        name=f"Sombra ({name})",
        body=w.body(
            w.FULL_BOX, w.oval(512, 445, 198, 195),
            behind, clothes, HANDS,
            w.ears(290, 734, 472, *PALE, DARK) if ears else "",
            w.head(512, 445, 203, 200, *PALE, DARK, 11),
            *on_top,
        ),
    )  # fmt: skip


NIGHT = ("#33425f", "#212c43", "#5c719a")
HOOD = [(512, 206), (420, 218), (330, 270), (282, 360), (276, 470), (308, 580), (390, 668), (512, 700), (634, 668), (716, 580), (748, 470), (742, 360), (694, 270), (604, 218)]  # fmt: skip
OPENING = [(512, 326), (430, 330), (362, 352), (326, 410), (326, 490), (356, 560), (424, 616), (512, 634), (600, 616), (668, 560), (698, 490), (698, 410), (662, 352), (594, 330)]  # fmt: skip
RED = ("#c22f3c", "#87202c", "#e8666a")

NINJA = shadow(
    "ninja",
    w.full_top(NIGHT, (NIGHT[1], "#161d2e"), PALE, DARK, top=52, wrist=34, over=(
        w.piece("vest-right", [(604, 660, C), (680, 700, C), (672, 1040, C), (470, 1040, C), (480, 860), (512, 760)], NIGHT[0], DARK, 8.5, w.flat([(610, 680), (640, 850), (620, 1050), (700, 1050), (700, 680)], NIGHT[1])),
        w.piece("vest-left", [(420, 660, C), (344, 700, C), (352, 1040, C), (560, 1040, C), (590, 900), (540, 780)], NIGHT[0], DARK, 8.5, w.flat([(330, 960), (460, 940), (600, 960), (600, 1050), (330, 1050)], NIGHT[1])),
        w.line([(424, 664), (520, 780), (580, 900)], DARK, [34, 34, 34]), w.line([(424, 664), (520, 780), (580, 900)], "#5c719a", [17, 17, 17]),
        w.line([(600, 664), (556, 720), (528, 770)], DARK, [34, 34, 30]), w.line([(600, 664), (556, 720), (530, 766)], "#5c719a", [17, 17, 15]),
        w.piece("sash", [(346, 944, C), (512, 960), (678, 944, C), (680, 996, C), (512, 1012), (344, 996, C)], RED[0], DARK, 8, w.flat([(330, 978), (512, 992), (690, 978), (690, 1030), (330, 1030)], RED[1])),
    )),
    w.piece("hood", w.path(HOOD) + w.path(OPENING), NIGHT[0], DARK, 10, w.flat([(650, 220), (704, 340), (712, 470), (680, 580), (560, 660), (640, 720), (790, 600), (790, 220)], NIGHT[1]), w.flat([(306, 380), (330, 300), (400, 244), (380, 290), (330, 350), (314, 420)], NIGHT[2]), w.line([(420, 676), (512, 664), (604, 676)], DARK, [1, 6, 1])).replace('fill="#33425f" d="', 'fill="#33425f" fill-rule="evenodd" d="'),
    w.piece("band", [(286, 330, C), (330, 278), (420, 250), (512, 244), (604, 250), (694, 278), (738, 330, C), (742, 378, C), (690, 336), (600, 314), (512, 310), (424, 314), (334, 336), (282, 378, C)], RED[0], DARK, 9, w.flat([(280, 380), (340, 320), (424, 298), (512, 292), (600, 298), (684, 320), (744, 380), (744, 400), (280, 400)], RED[1])),
    w.piece("plate", [(428, 246, C), (512, 238), (596, 246, C), (594, 312, C), (512, 306), (430, 312, C)], "#cfd6e0", DARK, 8.5, w.flat([(420, 290), (512, 282), (604, 290), (604, 330), (420, 330)], "#99a3b3"), w.flat("M448 256L470 253L456 300L440 302Z", "#ffffff")),
    f'<g transform="translate(512 276) scale(1.35)"><path stroke="{DARK}" stroke-width="5" stroke-linecap="round" fill="none" d="M-13 -13L13 13M13 -13L-13 13"/><circle r="5.500" fill="{DARK}"/></g>',
    behind="\n".join([
        *[w.piece(f"band-tail-{i}", p, RED[0], DARK, 8.5, w.flat([(740, 380), (800, 420), (900, 430), (900, 520), (740, 440)], RED[1])) for i, p in enumerate(([(720, 330, C), (780, 330), (830, 290), (884, 300, C), (866, 330), (880, 356, C), (820, 366), (776, 392), (724, 380, C)], [(720, 350, C), (770, 380), (800, 430), (852, 450, C), (820, 466), (816, 500, C), (764, 476), (736, 430), (716, 390, C)]))],
        w.piece("katana", "M762 560L806 588L716 730L672 702Z", "#4a4f5c", DARK, 9, *[w.flat(f"M{784 - i * 21} {574 + i * 33}l14 9l-22 14l-14 -9Z", GOLD[0]) for i in range(5)]),
        w.piece("guard", "M652 690Q700 688 744 742L726 766Q680 760 636 714Z", GOLD[0], DARK, 8.5),
    ]),
    ears=False,
)  # fmt: skip

CLOAK = ("#2b2a33", "#19181f", "#57566a")
SLICK = [
    (298, 486, C), (278, 420), (290, 330), (340, 250), (420, 202), (512, 188), (604, 202), (684, 250), (734, 330), (746, 420), (726, 486, C),
    (712, 440), (696, 376, C), (664, 330), (604, 306), (560, 320), (512, 366, C), (464, 320), (420, 306), (360, 330), (328, 376, C), (312, 440),
]  # fmt: skip

VAMPIRO = shadow(
    "vampiro",
    w.full_top(CLOAK, WHITE[:2], PALE, DARK, top=52, wrist=34, over=(
        w.piece("waistcoat", [(436, 668, C), (400, 760), (404, 900), (396, 1040, C), (512, 1050), (628, 1040, C), (620, 900), (624, 760), (588, 668, C)], "#8c2438", DARK, 9, w.flat([(570, 680), (580, 860), (560, 1050), (650, 1050), (650, 680)], "#5f1626"), *[f'<circle cx="512" cy="{y}" r="8" fill="{GOLD[0]}" stroke="{DARK}" stroke-width="5"/>' for y in (960, 1000)]),
        *[w.piece(f"lapel-{i}", p, "#3d3c49", DARK, 9) for i, p in enumerate(w.twice([(440, 654, C), (384, 676, C), (362, 744, C), (396, 760, C), (380, 784, C), (420, 880, C), (426, 760)], AXIS))],
        w.piece("jabot", [(470, 684, C), (444, 724), (460, 744, C), (436, 780), (462, 800, C), (450, 836), (512, 850), (574, 836), (562, 800, C), (588, 780), (564, 744, C), (580, 724), (554, 684, C)], WHITE[0], DARK, 8.5, w.flat([(436, 740), (512, 756), (588, 740), (588, 764), (512, 776), (436, 764)], WHITE[1]), w.flat([(430, 796), (512, 812), (594, 796), (594, 820), (512, 830), (430, 820)], WHITE[1]), w.line([(500, 700), (492, 760), (496, 840)], DARK, [1, 5, 1]), w.line([(526, 700), (534, 760), (528, 840)], DARK, [1, 5, 1])),
        w.piece("collar", [(452, 646, C), (450, 688, C), (512, 706), (574, 688, C), (572, 646, C), (512, 670)], WHITE[0], DARK, 8.5),
        w.piece("brooch", w.oval(512, 702, 25, 21), GOLD[0], DARK, 8), w.piece("ruby", w.oval(512, 702, 13, 11), "#e03c50", DARK, 4.5),
    )),
    w.piece(
        "slick", SLICK, BLACK_HAIR[0], DARK, 10,
        w.flat([(300, 500), (310, 380), (360, 312), (430, 288), (512, 340), (594, 288), (664, 312), (714, 380), (724, 500), (690, 380), (600, 316), (512, 376), (424, 316), (334, 380)], BLACK_HAIR[1]),
        w.flat([(330, 300), (380, 240), (450, 214), (410, 250), (360, 300), (322, 360)], BLACK_HAIR[2]), w.flat([(560, 214), (630, 238), (680, 284), (620, 256)], BLACK_HAIR[2]),
        w.line([(512, 366), (506, 280), (512, 200)], DARK, [6, 5, 1]), w.line([(464, 320), (440, 260), (446, 212)], DARK, [5, 5, 1]), w.line([(560, 320), (584, 260), (578, 212)], DARK, [5, 5, 1]), w.line([(380, 320), (364, 280), (376, 240)], DARK, [4, 5, 1]), w.line([(644, 320), (660, 280), (648, 240)], DARK, [4, 5, 1]),
    ),
    behind="\n".join([
        *[w.piece(f"cape-{i}", p, CLOAK[0], DARK, 10, w.flat([(150, 1000), (300, 960), (400, 980), (624, 980), (724, 960), (874, 1000), (874, 1060), (150, 1060)], CLOAK[1])) for i, p in enumerate(w.twice([(430, 700, C), (330, 710), (244, 790), (190, 910), (156, 1040, C), (420, 1040, C)], AXIS))],
        *[w.piece(f"stand-{i}", p, "#a92a40", DARK, 10, w.flat([(420, 720), (350, 600), (320, 560), (360, 560), (470, 660)] if i == 0 else [(604, 720), (674, 600), (704, 560), (664, 560), (554, 660)], "#711a2c"), w.line([(240, 520), (262, 620), (330, 716)] if i == 0 else [(784, 520), (762, 620), (694, 716)], CLOAK[0], [16, 18, 16])) for i, p in enumerate(w.twice([(460, 730, C), (350, 726), (262, 650), (228, 560), (222, 484, C), (290, 530), (360, 600), (470, 660, C)], AXIS))],
    ]),
)  # fmt: skip

PLUM = ("#6a3f93", "#472868", "#a077c9")
TOP_HAT = [(346, 316, C), (340, 200), (322, 104, C), (410, 92), (512, 88), (614, 92), (702, 104, C), (684, 200), (678, 316, C), (512, 330)]  # fmt: skip
HAT_BRIM = [(222, 330), (260, 302), (350, 296), (512, 304), (674, 296), (764, 302), (802, 330), (770, 366), (690, 374), (600, 350), (512, 344), (424, 350), (334, 374), (254, 366)]  # fmt: skip

MAGO = replace(shadow(
    "mago",
    w.full_top(PLUM, WHITE[:2], PALE, DARK, top=52, wrist=34, over=(
        w.piece("shirt", [(440, 662, C), (412, 780), (420, 940), (404, 1040, C), (512, 1050), (620, 1040, C), (604, 940), (612, 780), (584, 662, C)], WHITE[0], DARK, 9, w.flat([(430, 664), (512, 716), (594, 664), (594, 720), (512, 750), (430, 720)], WHITE[1])),
        w.piece("waist", [(424, 870, C), (512, 930, C), (600, 870, C), (612, 1040, C), (512, 1050), (412, 1040, C)], GOLD[0], DARK, 8.5, w.flat([(540, 860), (556, 1060), (640, 1060), (640, 860)], GOLD[1])),
        *[w.piece(f"lapel-{i}", p, "#2f2c3c", DARK, 9, w.flat([(350, 760), (400, 780), (440, 900), (400, 900)] if i == 0 else [(590, 660), (620, 800), (584, 900), (700, 900), (700, 660)], "#1e1b29")) for i, p in enumerate(w.twice([(440, 650, C), (386, 672, C), (352, 744, C), (388, 762, C), (368, 786, C), (424, 920, C), (432, 780)], AXIS))],
        *[w.piece(f"wing-{i}", p, WHITE[0], DARK, 8) for i, p in enumerate(w.twice([(468, 646, C), (446, 664, C), (470, 706, C), (508, 686, C)], AXIS))],
        tie(DARK, 512, 704, 0.9, (RED[0], RED[1])),
        *[f'<path fill="{GOLD[0]}" stroke="{DARK}" stroke-width="5" stroke-linejoin="round" d="M{x} {y - 20}L{x + 6} {y - 6}L{x + 20} {y}L{x + 6} {y + 6}L{x} {y + 20}L{x - 6} {y + 6}L{x - 20} {y}L{x - 6} {y - 6}Z"/>' for x, y in ((290, 800), (262, 900), (734, 800), (762, 900))],
    )),
    *[w.piece(f"side-{i}", p, BLACK_HAIR[0], DARK, 9.5) for i, p in enumerate(w.twice([(310, 330, C), (288, 400), (298, 470, C), (322, 470, C), (330, 410), (352, 360, C)], AXIS))],
    w.piece("top-hat", TOP_HAT, CLOAK[0], DARK, 10, w.flat([(620, 80), (636, 200), (620, 340), (720, 340), (720, 80)], CLOAK[1]), w.flat("M356 116L396 110L402 230L374 234Z", CLOAK[2])),
    w.piece("hat-card", "M632 150L700 172L672 262L604 240Z", WHITE[0], DARK, 8, w.flat("M640 162L688 178L665 250L617 234Z", RED[0])),
    w.piece("ribbon", [(344, 316, C), (342, 236, C), (512, 252), (682, 236, C), (680, 316, C), (512, 332)], PLUM[0], DARK, 9, w.flat([(610, 230), (620, 340), (700, 340), (700, 230)], PLUM[1])),
    w.piece("hat-brim", HAT_BRIM, CLOAK[0], DARK, 10, w.flat([(214, 344), (340, 350), (424, 330), (512, 326), (600, 330), (684, 350), (810, 344), (810, 390), (214, 390)], CLOAK[1]), w.flat([(250, 322), (300, 310), (400, 310), (330, 320), (264, 338)], CLOAK[2])),
), frame=(152, 70, 720))  # fmt: skip

SHADOWS = [NINJA, VAMPIRO, MAGO]

# --- Cazadora ----------------------------------------------------------------------------------

INK = cazadora.LOOK.ink
TAN = tones(cazadora.LOOK)
HER_PARTS = ("silhouette", "skin", "skin-shade", "blush", "hair", "hair-dark", "hair-light", "gold", "gold-light", "earring")  # fmt: skip
HER_HEAD = "M0 0H1024V505H0Z" + w.oval(505, 398, 177, 178) + "M280 490H372V612H320Z"
PONYTAIL = "M596 545L636 496L676 500L692 516L770 520L752 600L780 660L766 696L716 690L694 652L660 610L606 585Z"
HER_HANDS = w.clothes("cazadora", w.FULL_HANDS, name="hands", only=w.HANDS)


def hunter(name: str, clothes: str, *on_top: str, behind: str = "", hair: str = HER_HEAD, tail: bool = True) -> Avatar:  # fmt: skip
    return replace(
        cazadora.AVATAR,
        id=f"cazadora_{name}",
        name=f"Cazadora ({name})",
        body=w.body(
            w.FULL_BOX, w.traced("cazadora")["face-area"].split(' d="')[1].split('"')[0],
            behind,
            w.clothes("cazadora", PONYTAIL, name="ponytail", only=HER_PARTS) if tail else "",
            w.line([(604, 580), (640, 602), (668, 628), (700, 672)], INK, [9, 9, 9, 9]) if tail else "",
            clothes, HER_HANDS,
            w.clothes("cazadora", hair, name="head", only=HER_PARTS),
            "" if tail else w.line([(660, 498), (636, 524), (604, 545), (560, 561)], INK, [12, 12, 11, 9]),
            *on_top,
        ),
    )  # fmt: skip


SPACE = ("#f2f3f6", "#b9bccb", "#ffffff")
ORANGE = ("#ef7f32", "#b9531f", "#ffb271")

ASTRONAUTA = replace(hunter(
    "astronauta",
    w.full_top(
        SPACE, (ORANGE[0], ORANGE[1]), TAN, INK,
        w.flat("M200 800L350 836V876L190 840ZM824 800L674 836V876L834 840Z", ORANGE[0]),
        w.flat("M412 600H436L424 1050H396ZM612 600H588L600 1050H628Z", "#8f94a8"),
        wrist=24,
        over=(
            w.piece("patch", w.oval(362, 742, 34, 34), "#2f4a86", INK, 7.5, w.flat(w.oval(362, 742, 17, 17), GOLD[0]), '<ellipse cx="362" cy="742" rx="29" ry="8" fill="none" stroke="#fff6e6" stroke-width="5" transform="rotate(-18 362 742)"/>'),
            w.piece("panel", "M636 706H690V776H636Z", "#8f94a8", INK, 7.5, w.flat("M644 716H682V736H644Z", "#5fe0c8")), *[f'<circle cx="{x}" cy="756" r="7" fill="{c}" stroke="{INK}" stroke-width="4"/>' for x, c in ((650, "#e2434a"), (676, "#f2bb3d"))],
            w.piece("ring", [(360, 612), (366, 582), (430, 560), (508, 554), (586, 560), (650, 582), (656, 612), (640, 646), (580, 668), (508, 674), (436, 668), (376, 646)], "#c3c8d6", INK, 9.5, w.flat([(350, 632), (440, 652), (508, 656), (576, 652), (666, 632), (666, 690), (350, 690)], "#8f94a8"), w.flat([(376, 622), (420, 640), (400, 646), (372, 634)], "#ffffff")),
            w.flat([(388, 604), (400, 586), (450, 574), (508, 570), (566, 574), (616, 586), (628, 604), (610, 622), (560, 634), (508, 638), (456, 634), (406, 622)], INK),
            w.flat("M466 560H552V604Q508 630 466 604Z", TAN[1]),
        ),
    ),
    f'<circle cx="508" cy="358" r="270" fill="none" stroke="{INK}" stroke-width="9"/><circle cx="508" cy="358" r="261" fill="none" stroke="#e6f7ff" stroke-width="9" stroke-opacity="0.95"/>',
    w.line([(276, 330), (292, 250), (336, 180), (384, 142)], "#ffffff", [2, 18, 18, 2]), w.line([(270, 400), (272, 380), (273, 366)], "#ffffff", [2, 14, 2]), w.line([(742, 420), (728, 480), (700, 530)], "#ffffff", [1, 10, 1]),
    tail=False,
    behind=w.flat(w.oval(508, 358, 270, 270), "#bfe6f5", 'fill-opacity="0.55"'),
), frame=(166, 44, 684))  # fmt: skip

FOREST = ("#4f7d46", "#33552f", "#86b06f")
HIDE = ("#8c5a34", "#5f3a20", "#bb8455")
TUNIC = ("#ece0c4", "#bfab86", "#fbf4e2")


def arrow(x: float, y: float, turn: float, feather: str) -> str:
    return (
        f'<g transform="translate({x} {y}) rotate({turn})"><path stroke="{INK}" stroke-width="13" d="M0 0V150"/><path stroke="#d9b17a" stroke-width="5" d="M0 0V150"/>'
        f'<path fill="{feather}" stroke="{INK}" stroke-width="6.500" stroke-linejoin="round" d="M0 -14L17 4V54L0 40L-17 54V4Z"/><path stroke="{INK}" stroke-width="4" d="M0 -6V42"/></g>'
    )


ARQUERA = replace(hunter(
    "arquera",
    w.full_top(TUNIC, (HIDE[0], HIDE[1]), TAN, INK, wrist=24, over=(
        w.piece("jerkin", [(420, 640, C), (384, 700), (372, 820), (360, 1040, C), (512, 1048), (664, 1040, C), (652, 820), (640, 700), (604, 640, C), (512, 760, C)], FOREST[0], INK, 9, w.flat([(596, 660), (604, 860), (586, 1060), (690, 1060), (690, 640)], FOREST[1])),
        *[w.line(p, INK, [6, 6]) for p in ([(476, 690), (546, 716)], [(548, 690), (478, 716)], [(492, 720), (534, 738)], [(532, 720), (490, 738)])],
        w.piece("strap", "M326 700L366 672L690 1000L664 1040Z", HIDE[0], INK, 8, w.flat("M326 720L664 1050L640 1060L310 720Z", HIDE[1])),
        w.piece("belt", [(362, 960, C), (512, 972), (662, 960, C), (664, 1000, C), (512, 1012), (360, 1000, C)], HIDE[0], INK, 8), w.piece("buckle", "M486 954H538V1022H486Z", GOLD[0], INK, 8, w.flat("M500 970H524V1006H500Z", HIDE[1])),
        w.piece("mantle", [(424, 594, C), (350, 626), (290, 672), (262, 744, C), (318, 760), (356, 742, C), (420, 744), (470, 716, C), (512, 734), (554, 716, C), (604, 744), (668, 742, C), (706, 760), (762, 744, C), (734, 672), (674, 626), (600, 594, C), (560, 640), (512, 656), (464, 640)], FOREST[0], INK, 9.5, w.flat([(250, 730), (360, 716), (512, 700), (664, 716), (774, 730), (774, 790), (250, 790)], FOREST[1]), w.flat([(330, 660), (380, 632), (420, 620), (400, 650), (350, 686)], FOREST[2])),
        w.piece("folds", [(436, 580, C), (404, 610), (420, 652), (512, 684), (604, 652), (620, 610), (588, 580, C), (560, 620), (512, 634), (464, 620)], FOREST[1], INK, 8.5, w.flat([(410, 606), (440, 640), (512, 660), (512, 676), (420, 650)], FOREST[0])),
        w.piece("leaf", [(512, 652, C), (484, 678), (490, 712), (512, 730, C), (534, 712), (540, 678)], GOLD[0], INK, 7.5, w.line([(512, 664), (512, 722)], INK, [4, 4])),
    )),
    w.piece("cap", [(262, 262, C), (300, 190), (372, 118), (470, 76), (580, 84), (668, 132), (736, 214), (790, 236, C), (740, 268), (660, 262), (580, 232), (500, 216), (420, 222), (340, 252)], FOREST[0], INK, 10, w.flat([(600, 90), (650, 160), (680, 230), (800, 250), (800, 100)], FOREST[1]), w.flat([(330, 180), (392, 126), (470, 96), (420, 130), (360, 190)], FOREST[2])),
    w.piece("cap-brim", [(244, 288, C), (300, 226), (400, 190), (510, 184), (620, 206), (710, 240), (806, 236, C), (762, 292), (680, 300), (590, 262), (500, 246), (410, 252), (330, 282)], FOREST[0], INK, 9.5, w.flat([(240, 290), (340, 256), (420, 232), (510, 226), (600, 242), (690, 282), (810, 250), (780, 320), (240, 320)], FOREST[1])),
    w.piece("feather", [(664, 216, C), (650, 150), (676, 80), (740, 30, C), (752, 90), (736, 140), (700, 190)], RED[0], INK, 8, w.flat([(690, 220), (706, 140), (740, 30), (780, 60), (760, 200)], RED[1])), w.line([(664, 220), (688, 140), (736, 44)], INK, [6, 5, 1]),
    hair="M0 215H1024V505H0Z" + w.oval(505, 398, 177, 178) + "M280 490H372V612H320Z",
    behind="\n".join([arrow(216, 470, -14, "#f4efe6"), arrow(262, 452, -9, RED[0]), arrow(300, 470, -4, "#f4efe6"), w.piece("quiver", "M206 604L318 574L372 730L280 770Z", HIDE[0], INK, 9, w.flat("M206 604L318 574L324 596L212 628Z", HIDE[2]))]),
), frame=(186, 14, 640))  # fmt: skip

VELVET = ("#27555e", "#173840", "#4f8f97")
SHIRT = ("#2f2d38", "#1c1a23", "#5b586b")
SAX = "M590 712H660V798H590Z"


def sax(x: float, y: float, size: float, turn: float) -> str:
    """The saxophone of her own jacket, wherever it goes."""
    pin = w.clothes("cazadora", SAX, name="sax", only=("sax",))
    return f'<g transform="translate({x} {y}) rotate({turn}) scale({size}) translate(-623 -755)">{pin}</g>'


JAZZ = replace(hunter(
    "jazz",
    w.full_top(VELVET, (WHITE[0], WHITE[1]), TAN, INK, wrist=24, over=(
        w.piece("blouse", [(440, 606, C), (416, 760), (424, 920), (410, 1040, C), (512, 1050), (614, 1040, C), (600, 920), (608, 760), (584, 606, C), (512, 720, C)], SHIRT[0], INK, 9, w.flat([(560, 640), (572, 860), (556, 1060), (640, 1060), (640, 640)], SHIRT[1])),
        *[w.piece(f"collar-{i}", p, SHIRT[0], INK, 8.5) for i, p in enumerate(w.twice([(446, 578, C), (414, 606, C), (436, 690, C), (512, 726, C)], AXIS))],
        w.line([(470, 640), (490, 690), (512, 712), (534, 690), (554, 640)], GOLD[0], [5, 6, 6, 6, 5]), w.piece("locket", w.oval(512, 722, 13, 15), GOLD[0], INK, 6),
        *[w.piece(f"lapel-{i}", p, "#e9b542", INK, 9, w.flat([(340, 740), (400, 760), (440, 900), (400, 900)] if i == 0 else [(600, 620), (620, 780), (584, 900), (700, 900), (700, 620)], GOLD[1])) for i, p in enumerate(w.twice([(424, 604, C), (380, 634, C), (348, 716, C), (388, 734, C), (366, 758, C), (424, 900, C), (428, 740)], AXIS))],
    )),
    w.piece("crown", [(330, 222, C), (336, 150), (352, 96, C), (420, 84), (508, 80), (596, 84), (664, 96, C), (680, 150), (686, 222, C), (508, 236)], SHIRT[0], INK, 10, w.flat([(600, 70), (616, 150), (606, 240), (700, 240), (700, 70)], SHIRT[1]), w.flat("M362 116L396 108L394 176L366 180Z", SHIRT[2])),
    w.piece("lip", [(346, 98), (420, 72), (508, 66), (596, 72), (670, 98), (596, 108), (508, 112), (420, 108)], SHIRT[0], INK, 9, w.flat(w.oval(508, 92, 130, 12), SHIRT[1])),
    w.piece("ribbon", [(330, 226, C), (334, 172, C), (420, 186), (508, 190), (596, 186), (682, 172, C), (686, 226, C), (508, 242)], GOLD[0], INK, 8.5, w.flat([(600, 170), (606, 250), (700, 250), (700, 170)], GOLD[1])),
    w.piece("brim", [(236, 226), (270, 204), (340, 212), (508, 222), (676, 212), (746, 204), (780, 226), (752, 262), (680, 268), (590, 250), (508, 246), (426, 250), (336, 268), (264, 262)], SHIRT[0], INK, 10, w.flat([(228, 240), (340, 248), (508, 236), (676, 248), (788, 240), (788, 290), (228, 290)], SHIRT[1]), w.flat([(262, 226), (320, 222), (400, 230), (320, 236), (270, 242)], SHIRT[2])),
    sax(660, 166, 1.35, 8),
    hair="M0 225H1024V505H0Z" + w.oval(505, 398, 177, 178) + "M280 490H372V612H320Z",
), frame=(206, 50, 610))  # fmt: skip

HUNTERS = [ASTRONAUTA, ARQUERA, JAZZ]

# --- Voltio ------------------------------------------------------------------------------------

FAIR = tones(voltio.LOOK)
SPARK = voltio.LOOK.ink
HIS_PARTS = ("silhouette", "skin", "skin-shade", "hair", "hair-dark", "hair-light", "cyan", "cyan-dark", "cyan-light")  # fmt: skip
HIS_HEAD = w.oval(510, 398, 172, 181)
HIS_HANDS = w.clothes(
    "voltio", w.oval(455, 868, 50, 42) + w.oval(570, 868, 50, 42) + "M416 754L468 738V728L550 726L556 740L606 760L584 850L520 876H494L440 850Z",
    name="hands", only=("silhouette", "skin", "skin-shade", "card", "card-edge"),
)  # fmt: skip


def volt(name: str, clothes: str, *on_top: str, hair: str = "M0 0H1024V500H0Z", dye: dict[str, str] | None = None, behind: str = "") -> Avatar:  # fmt: skip
    return replace(
        voltio.AVATAR,
        id=f"voltio_{name}",
        name=f"Voltio ({name})",
        body=w.body(
            w.FULL_BOX, w.traced("voltio")["face-area"].split(' d="')[1].split('"')[0],
            behind, clothes, HIS_HANDS,
            w.clothes("voltio", hair + HIS_HEAD, dye, name="head", only=HIS_PARTS),
            *on_top,
        ),
    )  # fmt: skip


BOLT = "M10 -44L-26 8H-8L-20 44L26 -10H6L18 -44Z"


def bolt(x: float, y: float, size: float, colour: str, edge: float) -> str:
    return f'<path fill="{colour}" stroke="{SPARK}" stroke-width="{edge}" stroke-linejoin="round" transform="translate({x} {y}) scale({size})" d="{BOLT}"/>'


DENIM = ("#40639c", "#2a4472", "#7396cf")
SAFETY = ("#f7c52b", "#c98a1c", "#ffe885")
VIS = ("#ff7a2e", "#c74f19", "#ffab72")
TAPE = "#e8f0f2"

ELECTRICISTA = volt(
    "electricista",
    w.full_top(DENIM, (DENIM[2], DENIM[0]), FAIR, SPARK, over=(
        w.piece("tee", [(440, 606, C), (460, 660), (512, 690), (564, 660), (584, 606, C), (552, 632), (512, 642), (472, 632)], WHITE[0], SPARK, 8),
        *[w.piece(f"collar-{i}", p, DENIM[2], SPARK, 8.5) for i, p in enumerate(w.twice([(452, 580, C), (414, 604, C), (424, 684, C), (490, 672, C)], AXIS))],
        *[w.piece(f"vest-{i}", p, VIS[0], SPARK, 9.5, w.flat([(330, 950), (506, 940), (506, 1050), (330, 1050)] if i == 0 else [(620, 620), (636, 800), (610, 1050), (720, 1050), (720, 620)], VIS[1]), w.flat("M300 920H720V966H300Z", SPARK), w.flat("M300 927H720V959H300Z", TAPE), w.flat([(376, 620, C), (416, 616, C), (420, 930, C), (380, 930, C)] if i == 0 else [(648, 620, C), (608, 616, C), (604, 930, C), (644, 930, C)], TAPE)) for i, p in enumerate(w.twice([(420, 612, C), (366, 636), (338, 652, C), (360, 780), (358, 900), (346, 1036, C), (504, 1046, C), (504, 860), (470, 720)], AXIS))],
        f'<g transform="translate(654 742)"><path fill="{SAFETY[0]}" stroke="{SPARK}" stroke-width="8" stroke-linejoin="round" d="M0 -36L36 28H-36Z"/>{bolt(0, 6, 0.44, SPARK, 0)}</g>',
    )),
    w.piece("helmet", [(318, 262, C), (322, 190), (370, 120), (440, 86), (510, 78), (580, 86), (650, 120), (698, 190), (702, 262, C), (600, 246), (510, 242), (420, 246)], SAFETY[0], SPARK, 10, w.flat([(620, 80), (650, 170), (640, 280), (730, 280), (730, 80)], SAFETY[1]), w.flat([(350, 190), (386, 138), (440, 108), (420, 140), (384, 200), (366, 240)], SAFETY[2])),
    w.piece("ridge", [(476, 86, C), (510, 66), (544, 86, C), (552, 244, C), (510, 240), (468, 244, C)], SAFETY[0], SPARK, 8.5, w.flat([(520, 60), (526, 260), (570, 260), (570, 60)], SAFETY[1])),
    w.piece("rim", [(276, 280, C), (300, 244), (400, 224), (510, 218), (620, 224), (720, 244), (744, 280, C), (700, 290), (610, 268), (510, 260), (410, 268), (320, 290)], SAFETY[0], SPARK, 9.5, w.flat([(270, 284), (320, 272), (410, 252), (510, 246), (610, 252), (700, 272), (750, 284), (750, 310), (270, 310)], SAFETY[1])),
    w.piece("lamp-base", "M462 140H558V212H462Z", "#4a4d57", SPARK, 9), w.piece("lamp", w.oval(510, 176, 33, 33), "#fff6b8", SPARK, 8.5, w.flat(w.oval(500, 166, 14, 12), "#ffffff")),
    hair="M0 255H1024V500H0Z",
    dye={"cyan": "#ecece8", "cyan-dark": "#c5c3bf", "cyan-light": "#fbfcfb"},
)  # fmt: skip

RACE = ("#d5303c", "#99202c", "#f2716e")
SHELL = [
    (334, 566, C), (296, 510), (276, 420), (276, 300), (312, 200), (400, 134), (510, 118), (620, 134), (708, 200), (744, 300), (744, 420), (724, 510), (686, 566, C),
    (656, 548, C), (672, 480), (676, 400), (660, 330), (610, 298), (510, 288), (410, 298), (360, 330), (344, 400), (348, 480), (364, 548, C),
]  # fmt: skip

PILOTO = volt(
    "piloto",
    w.full_top(
        RACE, ("#2f2d38", "#1c1a23"), FAIR, SPARK,
        w.flat("M160 700L352 640V700L190 830ZM864 700L672 640V700L834 830Z", WHITE[0]),
        w.flat("M330 640H396L404 1050H330ZM694 640H628L620 1050H694Z", WHITE[0]), w.flat("M396 640H412L420 1050H404ZM628 640H612L604 1050H620Z", SPARK),
        veil=True,
        over=(
            w.flat("M508 640H516V1040H508Z", SPARK),
            w.piece("stand", [(432, 580, C), (420, 640), (460, 672), (512, 682), (564, 672), (604, 640), (592, 580, C), (560, 616), (512, 628), (464, 616)], WHITE[0], SPARK, 9, w.flat([(420, 650), (512, 660), (604, 650), (604, 700), (420, 700)], WHITE[1])),
            w.piece("badge", "M334 716H396V752H334Z", SAFETY[0], SPARK, 6.5, bolt(365, 734, 0.36, SPARK, 0)),
            w.piece("number", w.oval(656, 742, 30, 30), WHITE[0], SPARK, 7.5, f'<path fill="none" stroke="{SPARK}" stroke-width="8" stroke-linejoin="round" d="M644 728H668L652 760"/>'),
        ),
    ),
    w.piece("shell", SHELL, RACE[0], SPARK, 10, w.flat([(640, 110), (690, 240), (700, 420), (660, 580), (780, 580), (780, 110)], RACE[1]), w.flat([(478, 100, C), (542, 100, C), (548, 300, C), (472, 300, C)], WHITE[0]), w.flat([(462, 100, C), (478, 100, C), (472, 300, C), (454, 300, C)], SPARK), w.flat([(542, 100, C), (558, 100, C), (566, 300, C), (548, 300, C)], SPARK), w.flat([(300, 320), (326, 240), (380, 180), (420, 164), (370, 220), (330, 300), (312, 380)], RACE[2])),
    w.piece("visor", [(282, 262, C), (330, 188), (410, 150), (510, 142), (610, 150), (690, 188), (738, 262, C), (744, 300, C), (680, 240), (600, 212), (510, 206), (420, 212), (340, 240), (276, 300, C)], "#3d5a86", SPARK, 9, w.flat([(330, 214), (400, 174), (460, 162), (400, 196), (330, 244)], "#a9d4f2"), w.flat([(700, 214), (650, 186), (600, 170), (650, 204), (706, 250)], "#7fa6d6")),
    *[w.piece(f"hinge-{i}", w.oval(x, 312, 21, 21), "#d6dbe4", SPARK, 7.5, w.flat(w.oval(x, 312, 7, 7), SPARK)) for i, x in enumerate((302, 718))],
    hair="M345 280H675V500H345Z",
)  # fmt: skip

PINK = ("#ff5fa8", "#c42f7a", "#ffb0d6")
GRAPE = ("#4b3a86", "#33265f", "#7f6bc4")
CREAM = ("#f6efe2", "#cdbfb8", "#ffffff")
BARS = ((420, 40), (444, 70), (468, 30), (556, 58), (580, 84), (604, 44))

DJ = replace(volt(
    "dj",
    w.full_top(CREAM, (PINK[0], PINK[1]), FAIR, SPARK, over=(
        w.piece("tee", [(440, 606, C), (420, 760), (424, 1040, C), (512, 1048), (600, 1040, C), (604, 760), (584, 606, C), (552, 634), (512, 646), (472, 634)], "#2a2733", SPARK, 8.5, *[w.flat(f"M{x} {1016 - h}h16v{h}h-16Z", c) for (x, h), c in zip(BARS, (PINK[0], "#ffd84d", "#5fe0e8", PINK[0], "#ffd84d", "#5fe0e8"), strict=True)]),
        *[w.piece(f"front-{i}", p, GRAPE[0], SPARK, 9.5, w.flat([(330, 960), (440, 940), (440, 1050), (330, 1050)] if i == 0 else [(620, 620), (640, 800), (616, 1050), (720, 1050), (720, 620)], GRAPE[1])) for i, p in enumerate(w.twice([(424, 606, C), (366, 634), (334, 650, C), (356, 780), (356, 900), (342, 1036, C), (440, 1044, C), (436, 860), (416, 720)], AXIS))],
        *[w.piece(f"rib-{i}", p, GRAPE[1], SPARK, 8.5, w.line([(428, 600), (420, 660), (440, 740)] if i == 0 else [(596, 600), (604, 660), (584, 740)], PINK[0], [8, 8, 8])) for i, p in enumerate(w.twice([(450, 584, C), (404, 604), (396, 660), (424, 760, C), (452, 752, C), (442, 670), (462, 626, C)], AXIS))],
        bolt(644, 736, 0.86, "#ffd84d", 9),
    )),
    w.line([(328, 400), (300, 280), (330, 160), (410, 84), (510, 58), (610, 84), (690, 160), (720, 280), (692, 400)], SPARK, [52] * 9),
    w.line([(328, 400), (300, 280), (330, 160), (410, 84), (510, 58), (610, 84), (690, 160), (720, 280), (692, 400)], "#3a3547", [32] * 9),
    w.line([(312, 230), (346, 150), (420, 92), (510, 70)], PINK[0], [2, 11, 11, 2]),
    *[w.piece(f"cup-{i}", p, PINK[0], SPARK, 10, w.flat([(200, 430), (400, 440), (400, 520), (200, 520)] if i == 0 else [(620, 430), (820, 430), (820, 520), (620, 520)], PINK[1])) for i, p in enumerate(w.twice([(322, 326, C), (274, 332), (254, 370), (254, 440), (274, 480), (322, 486, C)], 510))],
    *[w.piece(f"pad-{i}", p, "#3a3547", SPARK, 9) for i, p in enumerate(w.twice([(318, 318), (344, 326), (352, 406), (344, 486), (318, 494), (308, 406)], 510))],
    dye={"cyan": PINK[0], "cyan-dark": PINK[1], "cyan-light": PINK[2]},
), frame=(203, 22, 620))  # fmt: skip

VOLTS = [ELECTRICISTA, PILOTO, DJ]

# --- Cabulera ----------------------------------------------------------------------------------

COAL = cabulera.LOOK.ink
ROSE = tones(cabulera.LOOK)
LUCKY_PARTS = ("silhouette", "skin", "skin-shade", "hair", "hair-dark", "hair-light", "ribbon", "ribbon-dark", "clover", "clover-veins")  # fmt: skip
LUCKY_HEAD = "M0 0H1024V646H0Z" + w.oval(511, 450, 190, 205)
LUCKY_HANDS = w.clothes(
    "cabulera", w.oval(452, 910, 47, 40) + w.oval(566, 910, 47, 40) + "M414 812L466 795L474 795L534 791L553 797L609 810L590 890L520 910H494L436 890Z",
    name="hands", only=("silhouette", "skin", "skin-shade", "card", "card-edge"),
)  # fmt: skip
# The edge of the middle card, which the traced top runs into.
LUCKY_HANDS += (
    "\n"
    + w.flat("M477 796L530 792L528 799L478 802Z", "#f8f1e6")
    + w.flat("M463 799L470 788L538 783L557 796L550 800L532 793L476 797Z", COAL)
)


def lucky(name: str, clothes: str, *on_top: str, hair: str = LUCKY_HEAD, dye: dict[str, str] | None = None, behind: str = "", frame: tuple[float, float, float] = cabulera.AVATAR.frame) -> Avatar:  # fmt: skip
    return replace(
        cabulera.AVATAR,
        id=f"cabulera_{name}",
        name=f"Cabulera ({name})",
        frame=frame,
        body=w.body(
            w.FULL_BOX, w.traced("cabulera")["face-area"].split(' d="')[1].split('"')[0],
            behind, clothes, LUCKY_HANDS,
            w.clothes("cabulera", hair, dye, name="head", only=LUCKY_PARTS),
            *on_top,
        ),
    )  # fmt: skip


def clover(x: float, y: float, size: float) -> str:
    leaves = "".join(f'<path transform="rotate({turn})" d="M0 0C-18 -10 -17 -31 -6 -30C-2 -30 0 -26 0 -25C0 -26 2 -30 6 -30C17 -31 18 -10 0 0Z"/>' for turn in (0, 90, 180, 270))  # fmt: skip
    return f'<g transform="translate({x} {y}) rotate(20) scale({size})"><path fill="none" stroke="{COAL}" stroke-width="9" stroke-linecap="round" d="M0 0Q12 26 26 34"/><g fill="#79c455" stroke="{COAL}" stroke-width="6" stroke-linejoin="round">{leaves}</g><g fill="#79c455">{leaves}</g></g>'


# What covers the clover of her hair, under a hood or a turban.
NO_CLOVER = w.flat(w.oval(668, 296, 44, 36), "#b26748")

ELF = ("#3f9a55", "#28683b", "#7fd08a")

DUENDE = lucky(
    "duende",
    w.full_top(ELF, (GOLD[0], GOLD[1]), ROSE, COAL, top=58, wrist=44, over=(
        w.piece("shirt", [(446, 672, C), (430, 800), (434, 1040, C), (512, 1048), (590, 1040, C), (594, 800), (578, 672, C)], WHITE[0], COAL, 8.5, *[w.flat(f"M420 {y}H610V{y + 17}H420Z", "#e78f3a") for y in range(700, 1050, 36)], w.flat([(560, 680), (566, 1050), (610, 1050), (610, 680)], COAL, 'fill-opacity="0.15"')),
        *[w.piece(f"lapel-{i}", p, ELF[2], COAL, 8.5) for i, p in enumerate(w.twice([(446, 662, C), (386, 686, C), (366, 756, C), (402, 768, C), (386, 790, C), (432, 890, C), (434, 780)], AXIS))],
        *[f'<circle cx="{x}" cy="{y}" r="11" fill="{GOLD[0]}" stroke="{COAL}" stroke-width="6"/>' for y in (976, 1012) for x in (398, 626)],
        *[w.piece(f"point-{i}", p, WHITE[0], COAL, 8) for i, p in enumerate(w.twice([(474, 650, C), (444, 672, C), (462, 724, C), (510, 698, C)], AXIS))],
        tie(COAL, 512, 712, 0.95, ("#e78f3a", "#b35c1c")),
    )),
    '<g transform="rotate(-7 512 150)">',
    w.piece("hat", [(418, 178, C), (412, 100), (400, 26, C), (512, 14), (624, 26, C), (612, 100), (606, 178, C), (512, 190)], ELF[0], COAL, 9.5, w.flat([(572, 10), (582, 100), (570, 200), (650, 200), (650, 10)], ELF[1]), w.flat("M424 42L450 38L456 110L434 112Z", ELF[2])),
    w.piece("hat-ribbon", [(416, 180, C), (412, 118, C), (512, 130), (612, 118, C), (608, 180, C), (512, 194)], "#26402e", COAL, 8.5),
    w.piece("hat-buckle", "M484 118H540V182H484Z", GOLD[0], COAL, 8, w.flat("M500 134H524V166H500Z", "#26402e")),
    w.piece("hat-rim", [(346, 186), (376, 166), (430, 166), (512, 174), (594, 166), (648, 166), (678, 186), (648, 210), (590, 212), (512, 204), (434, 212), (376, 210)], ELF[0], COAL, 9.5, w.flat([(340, 198), (430, 198), (512, 190), (594, 198), (684, 198), (684, 230), (340, 230)], ELF[1])),
    "</g>",
    dye={"ribbon": ELF[0], "ribbon-dark": ELF[1]},
    frame=(152, 2, 720),
)  # fmt: skip

CAT = ("#3d3a4a", "#272531", "#6c6880")
CAT_HOOD = [(512, 176), (410, 190), (318, 244), (258, 340), (242, 460), (262, 570), (320, 654), (410, 706, C), (512, 722), (614, 706, C), (704, 654), (762, 570), (782, 460), (766, 340), (706, 244), (614, 190)]  # fmt: skip
CAT_FACE = [(512, 262), (420, 272), (346, 316), (306, 396), (300, 490), (326, 570), (390, 630), (512, 657), (634, 630), (698, 570), (724, 490), (718, 396), (678, 316), (604, 272)]  # fmt: skip
CAT_EAR = [(276, 330, C), (262, 220), (278, 110, C), (360, 142), (436, 200, C), (350, 250)]
EAR_IN = [(300, 280, C), (290, 210), (298, 146, C), (350, 172), (396, 206, C), (340, 236)]

GATO = lucky(
    "gato",
    w.full_top(CAT, (CAT[2], CAT[0]), ROSE, COAL, top=58, wrist=44, over=(
        w.piece("tummy", [(430, 730, C), (404, 840), (400, 960), (420, 1040, C), (512, 1050), (604, 1040, C), (624, 960), (620, 840), (594, 730, C)], "#efeaf2", COAL, 8.5, w.flat([(570, 740), (586, 900), (560, 1060), (660, 1060), (660, 740)], "#c6bfd2")),
        w.piece("ribbon-neck", [(394, 694, C), (402, 734, C), (512, 762), (622, 734, C), (630, 694, C), (512, 724)], RED[0], COAL, 8.5, w.flat([(390, 722), (512, 748), (634, 722), (634, 780), (390, 780)], RED[1])),
        w.piece("bell", w.oval(512, 768, 28, 28), GOLD[0], COAL, 8.5, w.flat(w.oval(520, 780, 28, 22), GOLD[1])), w.flat("M484 764H540V772H484Z", COAL), f'<circle cx="512" cy="782" r="5" fill="{COAL}"/>',
    )),
    NO_CLOVER,
    *[w.piece(f"cat-ear-{i}", p, CAT[0], COAL, 10, w.flat(q, "#f2a3b4")) for i, (p, q) in enumerate(zip(w.twice(CAT_EAR, AXIS), w.twice(EAR_IN, AXIS), strict=True))],
    w.piece("hood", w.path(CAT_HOOD) + w.path(CAT_FACE), CAT[0], COAL, 10, w.flat([(630, 180), (720, 320), (740, 470), (700, 600), (580, 690), (640, 730), (800, 640), (800, 200)], CAT[1]), w.flat([(280, 400), (300, 320), (360, 248), (400, 240), (340, 310), (296, 420)], CAT[2])).replace(f'fill="{CAT[0]}" d="', f'fill="{CAT[0]}" fill-rule="evenodd" d="'),
    *[w.line(p, CAT[2], [2, 8, 8, 2]) for p in ([(486, 192), (488, 212), (488, 230), (490, 246)], [(512, 190), (512, 212), (512, 234), (512, 252)], [(538, 192), (536, 212), (536, 230), (534, 246)])],
    hair=w.path([(512, 214), (400, 230), (310, 300), (274, 400), (272, 500), (300, 600), (390, 655), (512, 668), (634, 655), (724, 600), (752, 500), (750, 400), (714, 300), (624, 230)]),
    behind=w.flat(CAT_FACE, CAT[1]),
)  # fmt: skip

SILK = ("#7a4bb0", "#53307f", "#b088dc")
SHAWL = ("#2b3f7a", "#1c2a56", "#5870b8")
TURBAN = [(262, 336, C), (252, 250), (296, 170), (380, 116), (512, 96), (644, 116), (728, 170), (772, 250), (762, 336, C), (680, 290), (600, 272), (512, 268), (424, 272), (344, 290)]  # fmt: skip

ADIVINA = lucky(
    "adivina",
    w.full_top(("#f4ead8", "#cdb9a2", "#ffffff"), (GOLD[0], GOLD[1]), ROSE, COAL, top=58, wrist=44, over=(
        w.piece("bodice", [(416, 830, C), (402, 940), (396, 1040, C), (512, 1050), (628, 1040, C), (622, 940), (608, 830, C), (512, 850)], SILK[0], COAL, 8.5, w.flat([(570, 830), (580, 1060), (650, 1060), (650, 830)], SILK[1])),
        w.piece("shawl", [(430, 660, C), (350, 688), (274, 750), (232, 850, C), (300, 866), (372, 850, C), (440, 850), (512, 880, C), (584, 850), (652, 850, C), (724, 866), (792, 850, C), (750, 750), (674, 688), (594, 660, C), (560, 730), (512, 760), (464, 730)], SHAWL[0], COAL, 9.5, w.flat([(220, 830), (330, 820), (440, 820), (512, 846), (584, 820), (694, 820), (804, 830), (804, 890), (220, 890)], SHAWL[1])),
        *[mundial.star(x, y, r, t) for x, y, r, t in ((330, 742, 13, 0.2), (290, 806, 11, 0.1), (384, 800, 10, 0), (694, 742, 13, -0.2), (734, 806, 11, 0), (640, 800, 10, 0.3), (400, 710, 8, 0.2), (624, 710, 8, 0))],
        *[f'<circle cx="{x}" cy="{y}" r="10" fill="{GOLD[0]}" stroke="{COAL}" stroke-width="5"/>' for x, y in ((236, 862), (268, 872), (302, 874), (336, 868), (788, 862), (756, 872), (722, 874), (688, 868))],
        w.line([(470, 680), (484, 726), (512, 744), (540, 726), (554, 680)], GOLD[0], [5, 6, 6, 6, 5]), w.piece("amulet", w.oval(512, 760, 20, 20), "#5fd6d0", COAL, 7.5, w.flat(w.oval(505, 752, 7, 6), "#ffffff")),
    )),
    NO_CLOVER,
    *[w.piece(f"hoop-{i}", w.oval(x, 545, 22, 26) + w.oval(x, 545, 11, 15), GOLD[0], COAL, 6).replace(f'fill="{GOLD[0]}"', f'fill="{GOLD[0]}" fill-rule="evenodd"') for i, x in enumerate((258, 766))],
    w.piece("turban", TURBAN, SILK[0], COAL, 10, w.flat([(640, 100), (690, 180), (700, 320), (800, 340), (800, 100)], SILK[1]), w.flat([(300, 230), (340, 176), (410, 140), (390, 176), (336, 226), (310, 280)], SILK[2]), w.line([(264, 300), (380, 240), (512, 200), (560, 110)], COAL, [6, 7, 7, 4]), w.line([(760, 300), (644, 240), (512, 200), (440, 112)], COAL, [6, 7, 7, 4]), w.line([(330, 290), (420, 240), (512, 220)], COAL, [4, 6, 3]), w.line([(694, 290), (604, 240), (512, 220)], COAL, [4, 6, 3])),
    w.piece("plume", [(500, 150, C), (470, 90), (486, 30), (548, 6, C), (560, 50), (546, 110), (524, 150, C)], SHAWL[2], COAL, 8.5, w.flat([(514, 160), (530, 80), (548, 0), (580, 20), (560, 150)], SHAWL[0])),
    w.piece("jewel-setting", w.oval(512, 200, 38, 44), GOLD[0], COAL, 9, w.flat(w.oval(522, 212, 36, 40), GOLD[1])), w.piece("jewel", w.oval(512, 200, 20, 26), "#e8395a", COAL, 6, w.flat(w.oval(505, 190, 7, 8), "#ffc2cf")),
    *[f'<circle cx="{x}" cy="{y}" r="11" fill="{GOLD[0]}" stroke="{COAL}" stroke-width="5.500"/>' for x, y in ((346, 296), (394, 284), (442, 277), (582, 277), (630, 284), (678, 296))],
    hair="M262 250H762V420H1024V646H0V420H262Z" + w.oval(511, 450, 190, 205),
    frame=(157, 0, 710),
)  # fmt: skip

LUCKY = [DUENDE, GATO, ADIVINA]

AVATARS = [*SHADOWS, *HUNTERS, *VOLTS, *LUCKY]
