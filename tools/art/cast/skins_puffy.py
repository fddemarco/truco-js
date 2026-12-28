"""The skins of Maniaca, Fanfarrón and Novato that the shop sells: the same face, dressed as another."""

# ruff: noqa: E501
import math
from dataclasses import replace

from cast import fanfarron, maniaca, novato
from cast import wardrobe as w
from cast.kit import Avatar, C

INK, SKIN = maniaca.LOOK.ink, (maniaca.LOOK.skin, maniaca.LOOK.shade)
GOLD = ("#f2bb3d", "#c0842a", "#ffe08a")
CREAM = ("#fff6e6", "#d9c8bd", "#ffffff")


def star(x: float, y: float, r: float, colour: str, edge: float = 0, turn: float = 0) -> str:
    points = " ".join(
        f"{x + q * math.sin(a):.1f},{y - q * math.cos(a):.1f}"
        for a, q in ((math.tau * i / 10 + turn, r if i % 2 == 0 else r * 0.46) for i in range(10))
    )
    line = f' stroke="{INK}" stroke-width="{edge}" stroke-linejoin="round"' if edge else ""
    return f'<polygon fill="{colour}"{line} points="{points}"/>'


def moon(x: float, y: float, size: float, colour: str, turn: float = -24) -> str:
    return f'<path fill="{colour}" transform="translate({x} {y}) rotate({turn}) scale({size})" d="M4 -10A10.500 10.500 0 1 0 4 10A12 12 0 0 1 4 -10Z"/>'


BOLT = "M10 -44L-26 8H-8L-20 44L26 -10H6L18 -44Z"


def bolt(x: float, y: float, size: float, colour: str, edge: float = 6) -> str:
    return f'<path fill="{colour}" stroke="{INK}" stroke-width="{edge}" stroke-linejoin="round" transform="translate({x} {y}) scale({size})" d="{BOLT}"/>'


# --- Maniaca -----------------------------------------------------------------------------------

# Her head, her hair and her earring. The collar of her jacket starts under her chin.
HER_HEAD = "M-71 18H601V412H330L300 402H206L176 412H-71Z" + w.oval(254, 274, 137, 134)


def wild(name: str, clothes: str, *on_top: str, hair: dict[str, str], behind: str = "") -> Avatar:
    area = w.traced("maniaca")["face-area"].split(' d="')[1].split('"')[0]
    return replace(
        maniaca.AVATAR,
        id=f"maniaca_{name}",
        name=f"Maniaca ({name})",
        body=w.body(
            "-71 18 672 672", area, behind, clothes,
            w.clothes("maniaca", HER_HEAD, hair, without=("jacket", "jacket-dark", "jacket-light"), name="head"),
            *on_top,
        ),
    )  # fmt: skip


PYJAMA = ("#a9c9f2", "#7b9bd0", "#d6e8ff")
NIGHT = [
    star(84, 560, 15, "#fff3b8"), moon(120, 498, 1.5, "#fff6e6"), star(150, 612, 12, "#fff6e6", turn=0.3), moon(70, 620, 1.4, "#fff3b8"), star(152, 474, 10, "#fff3b8"),
    star(430, 566, 15, "#fff3b8"), moon(392, 500, 1.5, "#fff6e6"), star(366, 616, 12, "#fff6e6", turn=0.3), moon(440, 626, 1.4, "#fff3b8"), star(362, 474, 10, "#fff3b8"),
    star(184, 480, 11, "#fff6e6"), moon(330, 486, 1.3, "#fff3b8"), star(200, 632, 12, "#fff3b8"), moon(256, 624, 1.3, "#fff6e6"), star(316, 634, 12, "#fff3b8"),
]  # fmt: skip
SLEEP = [(150, 176, C), (196, 148), (254, 140), (312, 148), (362, 176, C), (372, 204), (356, 222), (318, 214), (284, 196), (254, 190), (224, 196), (190, 214), (154, 222), (138, 204)]  # fmt: skip

PIJAMA = wild(
    "pijama",
    "\n".join([
        w.puffy_jersey(PYJAMA, PYJAMA, SKIN, INK, trim="#fff6e6"),
        '<clipPath id="pyjama-cut"><path d="M60 440H200L170 500L166 540L146 640L200 680H40V540ZM452 440H312L342 500L346 540L366 640L312 680H472V540Z"/></clipPath>',
        f'<g clip-path="url(#pyjama-cut)">{"".join(NIGHT[:10])}</g>', *NIGHT[10:],
        w.flat("M252 456H260V676H252Z", INK), *[f'<circle cx="270" cy="{y}" r="6" fill="#fff6e6" stroke="{INK}" stroke-width="4"/>' for y in (604, 640)],
        w.puffy_hands(*SKIN),
    ]),
    w.piece("sleep-mask", SLEEP, "#8f7ad6", INK, 7, w.flat([(130, 200), (190, 200), (254, 176), (318, 200), (380, 200), (380, 240), (130, 240)], "#6a55b3"), w.flat([(168, 176), (206, 158), (244, 152), (206, 168)], "#b9a8f0")),
    *[w.line(p, INK, [2, 7, 7, 2]) for p in w.twice([(170, 180), (184, 194), (204, 192), (218, 176)], 254)],
    *[w.line(p, INK, [5, 1]) for q in ([(176, 188), (167, 198)], [(194, 195), (192, 206)], [(210, 187), (218, 195)]) for p in w.twice(q, 254)],
    hair={"bandana": "#8f7ad6", "bandana-dark": "#6a55b3"},
)  # fmt: skip

LEATHER = ("#3a3644", "#23202c", "#6b6579")
STUDS = [(134, 452), (150, 444), (120, 466), (108, 482)]
SKULL = (
    f'<g transform="translate(256 176) scale(0.92)"><path fill="#fff6e6" stroke="{INK}" stroke-width="5" stroke-linejoin="round" d="M-18 -4C-18 -26 18 -26 18 -4C18 4 14 8 11 10V18H-11V10C-14 8 -18 4 -18 -4Z"/>'
    f'<circle cx="-7" cy="-3" r="4.800" fill="{INK}"/><circle cx="7" cy="-3" r="4.800" fill="{INK}"/><path stroke="{INK}" stroke-width="2.600" d="M-4 11V18M4 11V18"/></g>'
)  # fmt: skip

ROCKERA = wild(
    "rockera",
    w.puffy_jacket(
        LEATHER, LEATHER, ("#e23f78", "#a8244f"), SKIN, INK,
        *[f'<path fill="#dfe3ec" stroke="{INK}" stroke-width="4" stroke-linejoin="round" d="M{x} {y - 9}L{x + 8} {y + 6}H{x - 8}Z"/>' for a, y in STUDS for x in (a, 512 - a)],
        f'<g id="patch"><circle cx="96" cy="560" r="25" fill="#ffd84d" stroke="{INK}" stroke-width="5"/>{bolt(96, 560, 0.4, "#e23f78", 9)}</g>',
        f'<path fill="none" stroke="{INK}" stroke-width="9" stroke-linecap="round" d="M352 606Q376 650 420 636"/><path fill="none" stroke="#dfe3ec" stroke-width="4" stroke-dasharray="7 4" d="M352 606Q376 650 420 636"/>',
    ),
    SKULL,
    hair={"hair": "#3fc3a2", "hair-dark": "#1f8a7c", "hair-light": "#8cf0cc", "bandana": "#3a3644", "bandana-dark": "#23202c"},
)  # fmt: skip

HERO = ("#3d6fe0", "#2949a8", "#83a9ff")
CAPE = [(196, 420, C), (120, 440), (60, 500), (20, 590), (-6, 676, C), (60, 660), (120, 688, C), (256, 660), (392, 688, C), (452, 660), (518, 676, C), (492, 590), (452, 500), (392, 440), (316, 420, C)]  # fmt: skip

HEROINA = wild(
    "heroina",
    "\n".join([
        w.puffy_jersey(HERO, HERO, SKIN, INK, trim=GOLD[0]),
        w.piece("yoke", [(200, 408, C), (150, 436), (126, 456, C), (180, 480), (256, 492), (332, 480), (386, 456, C), (362, 436), (312, 408, C), (292, 440), (256, 452), (220, 440)], "#d8323f", INK, 6.5, w.flat([(120, 462), (256, 480), (392, 462), (392, 500), (120, 500)], "#96203a")),
        *[w.piece(f"clasp-{i}", w.oval(x, 442, 15, 15), GOLD[0], INK, 6, w.flat(w.oval(x + 5, 448, 14, 13), GOLD[1])) for i, x in enumerate((166, 346))],
        w.piece("neck-ring", [(196, 406, C), (220, 432), (256, 441), (292, 432), (316, 406, C), (328, 414, C), (300, 448), (256, 458), (212, 448), (184, 414, C)], GOLD[0], INK, 6), w.neck_line(INK, end=444),
        w.piece("belt", [(160, 606, C), (256, 622), (352, 606, C), (354, 634, C), (256, 650), (158, 634, C)], GOLD[0], INK, 6, w.flat([(150, 626), (256, 640), (362, 626), (362, 660), (150, 660)], GOLD[1])),
        bolt(256, 632, 0.5, "#d8323f", 9),
        w.puffy_hands(*SKIN),
    ]),
    w.piece("tiara", [(236, 170, C), (232, 132), (254, 104, C), (276, 132), (272, 170, C), (254, 182)], GOLD[0], INK, 6.5, w.flat([(256, 100), (290, 130), (280, 190), (256, 190)], GOLD[1])),
    w.piece("gem", [(254, 124, C), (266, 145, C), (254, 168, C), (242, 145, C)], "#e23f78", INK, 5, w.flat([(254, 124, C), (254, 145, C), (242, 145, C)], "#ff9dbd")),
    hair={"bandana": GOLD[0], "bandana-dark": GOLD[1]},
    behind=w.piece("cape", CAPE, "#d8323f", INK, 7.5, w.flat([(120, 440), (80, 560), (90, 700), (140, 700), (150, 480)], "#96203a"), w.flat([(392, 440), (432, 560), (422, 700), (372, 700), (362, 480)], "#96203a")),
)  # fmt: skip

WILD = [PIJAMA, ROCKERA, HEROINA]

# --- Fanfarrón ---------------------------------------------------------------------------------


def boaster(name: str, clothes: str, *on_top: str) -> Avatar:
    """Fanfarrón without his hat: `on_top` goes on his head."""
    return replace(
        fanfarron.AVATAR,
        id=f"fanfarron_{name}",
        name=f"Fanfarrón ({name})",
        body=w.body(
            "-90 -12 689 689", w.oval(254, 254, 130, 129),
            clothes,
            w.head(254, 254, 133, 133, *SKIN, INK, 8),
            *on_top,
        ),
    )  # fmt: skip


ROBE = ("#a92a4c", "#741735", "#d65c74")


def ermine(name: str, points: list[tuple]) -> str:
    """White fur with its black tails."""
    return w.piece(name, points, CREAM[0], INK, 7)


def tail(x: float, y: float, turn: float = 0) -> str:
    return f'<path fill="{INK}" transform="translate({x} {y}) rotate({turn})" d="M0 -9Q6 3 0 10Q-6 3 0 -9Z"/>'


CROWN = "M136 150L112 34L176 82L206 14L256 70L306 14L336 82L400 34L376 150Q256 112 136 150Z"

REY = boaster(
    "rey",
    "\n".join([
        w.puffy_suit(ROBE, ROBE[0], (CREAM[0], CREAM[1]), (GOLD[0], GOLD[1]), SKIN, INK),
        w.piece("tunic", [(206, 420, C), (190, 540), (196, 672, C), (256, 682), (316, 672, C), (322, 540), (306, 420, C)], "#4b3f8f", INK, 6.5, w.flat([(196, 640), (256, 620), (316, 640), (316, 700), (196, 700)], "#352a6b")),
        *[w.piece(f"trim-{i}", p, CREAM[0], INK, 6.5, w.flat([(170, 640), (220, 630), (220, 700), (160, 700)] if i == 0 else [(330, 440), (330, 700), (360, 700), (360, 440)], CREAM[1])) for i, p in enumerate(w.both([(206, 430, C), (174, 450, C), (170, 540), (180, 620), (166, 670, C), (206, 678, C), (212, 600), (204, 520)]))],
        *[tail(x, y) for a, y in ((186, 500), (194, 640)) for x in (a, 512 - a)],
        w.piece("ermine", [(196, 396, C), (150, 414), (112, 446), (94, 486), (134, 500), (190, 494), (256, 488), (322, 494), (378, 500), (418, 486), (400, 446), (362, 414), (316, 396, C), (290, 424), (256, 432), (222, 424)], CREAM[0], INK, 7, w.flat([(90, 484), (180, 482), (256, 474), (332, 482), (422, 484), (422, 520), (90, 520)], CREAM[1])),
        *[tail(x, y, t if x < 256 else -t) for a, y, t in ((130, 462, 20), (164, 436, 16), (174, 474, 8), (212, 456, 6)) for x in (a, 512 - a)],
        w.piece("medal", w.oval(256, 462, 20, 20), GOLD[0], INK, 6, w.flat(w.oval(262, 468, 19, 18), GOLD[1]), star(256, 462, 12, "#fff6e6")),
        w.puffy_hands(*SKIN),
    ]),
    w.piece("crown", CROWN, GOLD[0], INK, 8, w.flat("M330 0L322 160H420V0Z", GOLD[1]), w.flat("M136 78L150 140L166 134L158 82Z", GOLD[2]), w.flat("M120 152Q256 108 392 152V130Q256 88 120 130Z", GOLD[1])),
    *[w.piece(f"ball-{i}", w.oval(x, y, 12, 12), "#fff6e6", INK, 5.5) for i, (x, y) in enumerate(((112, 32), (206, 12), (306, 12), (400, 32)))],
    *[w.piece(f"jewel-{i}", w.oval(x, y, 11, 13), c, INK, 5.5) for i, (x, y, c) in enumerate(((186, 108, "#3d6fe0"), (256, 98, "#d8323f"), (326, 108, "#3d6fe0")))],
)  # fmt: skip

NAVY = ("#2f4a86", "#1f2f5c", "#5f7fc4")
FELT = ("#39333f", "#241f2a", "#645c70")
TRICORN = [(-14, 160, C), (18, 108), (70, 62), (140, 30), (256, 14), (372, 30), (442, 62), (494, 108), (526, 160, C), (470, 156), (400, 164), (340, 160), (256, 132), (172, 160), (112, 164), (42, 156)]  # fmt: skip
BRAID = [(-14, 160, C), (42, 156), (112, 164), (172, 160), (256, 132), (340, 160), (400, 164), (470, 156), (526, 160, C)]  # fmt: skip

PIRATA = replace(boaster(
    "pirata",
    "\n".join([
        w.puffy_suit(NAVY, GOLD[0], (CREAM[0], CREAM[1]), ("#d8323f", "#96203a"), SKIN, INK),
        w.piece("sailor", [(206, 414, C), (196, 520), (200, 676, C), (256, 684), (312, 676, C), (316, 520), (306, 414, C)], CREAM[0], INK, 6.5, *[w.flat(f"M150 {y}H360V{y + 15}H150Z", "#d8323f") for y in range(424, 700, 32)], w.flat([(300, 420), (296, 700), (340, 700), (340, 420)], INK, 'fill-opacity="0.15"')),
        *[w.piece(f"facing-{i}", p, NAVY[0], INK, 6.5, w.flat([(150, 640), (230, 620), (230, 700), (150, 700)] if i == 0 else [(330, 420), (340, 700), (380, 700), (380, 420)], NAVY[1])) for i, p in enumerate(w.both([(204, 402, C), (166, 420), (148, 440, C), (164, 520), (162, 600), (168, 670, C), (218, 680, C), (220, 580), (210, 480)]))],
        *[w.line(p, GOLD[0], [7, 7, 7, 7]) for p in w.both([(203, 412), (208, 490), (216, 580), (214, 672)])],
        *[f'<circle cx="{x}" cy="{y}" r="8" fill="{GOLD[0]}" stroke="{INK}" stroke-width="4"/>' for y in (470, 640) for x in (186, 326)],
        w.neck_line(INK, end=430),
        w.piece("kerchief", [(188, 384, C), (184, 408), (214, 432), (256, 444), (298, 432), (328, 408), (324, 384, C), (256, 400)], "#d8323f", INK, 6.5, w.flat([(180, 412), (256, 430), (332, 412), (332, 460), (180, 460)], "#96203a")),
        w.piece("kerchief-end", [(244, 432, C), (228, 468, C), (256, 482, C), (284, 468, C), (268, 432, C)], "#d8323f", INK, 6, w.flat([(258, 430), (258, 490), (300, 490), (300, 430)], "#96203a")),
        w.puffy_hands(*SKIN),
    ]),
    w.piece("bandana", [(124, 206, C), (130, 160), (170, 120), (256, 100), (342, 120), (382, 160), (388, 206, C), (340, 168), (256, 152), (172, 168)], "#d8323f", INK, 7, w.flat([(124, 200), (172, 160), (256, 144), (340, 160), (388, 200), (388, 220), (124, 220)], "#96203a")),
    w.piece("tricorn", TRICORN, FELT[0], INK, 8, w.flat([(-20, 150), (110, 146), (172, 140), (256, 112), (340, 140), (402, 146), (532, 150), (532, 190), (-20, 190)], FELT[1]), w.flat([(28, 122), (76, 78), (140, 48), (100, 82), (62, 126)], FELT[2])),
    w.line([p[:2] for p in BRAID], INK, [3, 14, 16, 16, 16, 16, 16, 14, 3]), w.line([p[:2] for p in BRAID], GOLD[0], [1, 6, 8, 8, 8, 8, 8, 6, 1]),
    f'<g transform="translate(256 78)"><g stroke="{INK}" stroke-width="15" stroke-linecap="round"><path d="M-34 -18L34 24M34 -18L-34 24"/></g><g stroke="#fff6e6" stroke-width="7" stroke-linecap="round"><path d="M-34 -18L34 24M34 -18L-34 24"/></g></g>',
    SKULL.replace("translate(256 176) scale(0.92)", "translate(256 78) scale(1.35)"),
), frame=(-22, -12, 556))  # fmt: skip

JET = ("#2d2a3c", "#1b1826", "#5d5a7d")
QUIFF = [
    (122, 262, C), (112, 210), (112, 160), (96, 120), (112, 70), (156, 34), (220, 10), (296, 6), (360, 26), (404, 68), (412, 120), (398, 164), (398, 210), (388, 262, C),
    (372, 236, C), (376, 214), (364, 190, C), (332, 163), (280, 156), (226, 144), (182, 134, C), (152, 166), (138, 200), (138, 236, C),
]  # fmt: skip
SUIT = ("#fbf8f2", "#cfc6d6", "#ffffff")

IDOLO = boaster(
    "idolo",
    "\n".join([
        w.puffy_suit(SUIT, SUIT[0], (SKIN[0], SKIN[1]), (GOLD[0], GOLD[1]), SKIN, INK),
        w.piece("chest", [(206, 374, C), (216, 480), (256, 590, C), (296, 480), (306, 374, C)], SKIN[0], INK, 6, w.flat([(190, 380, C), (210, 420), (256, 436), (302, 420), (322, 380, C)], SKIN[1])),
        *[w.piece(f"wing-{i}", p, SUIT[0], INK, 7, w.flat([(120, 400), (180, 470), (240, 500), (240, 540), (120, 520)], SUIT[1], 'fill-opacity="0.8"')) for i, p in enumerate(w.both([(216, 396, C), (176, 376), (140, 372, C), (132, 420), (150, 462, C), (196, 480), (254, 590, C), (240, 500), (222, 440)]))],
        *[w.line(p, GOLD[0], [1, 6, 6, 1]) for p in w.both([(148, 384), (144, 424), (160, 456), (200, 470)])],
        w.neck_line(INK, end=446),
        w.line([(210, 424), (226, 470), (256, 494), (286, 470), (302, 424)], INK, [9, 9, 9, 9, 9]), w.line([(210, 424), (226, 470), (256, 494), (286, 470), (302, 424)], GOLD[0], [4, 4, 4, 4, 4]),
        *[star(x, y, r, GOLD[0], 5, t) for x, y, r, t in ((110, 520, 17, 0.1), (84, 584, 14, 0.3), (136, 580, 12, 0), (402, 520, 17, -0.1), (428, 584, 14, -0.3), (376, 580, 12, 0))],
        w.piece("belt", [(166, 616, C), (256, 632), (346, 616, C), (350, 654, C), (256, 670), (162, 654, C)], GOLD[0], INK, 6.5, w.flat([(150, 640), (256, 654), (362, 640), (362, 690), (150, 690)], GOLD[1])),
        star(256, 650, 17, "#d8323f", 5),
        w.puffy_hands(*SKIN),
    ]),
    w.piece(
        "quiff", QUIFF, JET[0], INK, 8,
        w.flat([(108, 262), (118, 190), (150, 150), (190, 130), (240, 128), (290, 140), (340, 138), (376, 130), (412, 130), (412, 262), (370, 240), (366, 170), (280, 186), (180, 150), (140, 200)], JET[1]),
        w.flat([(134, 88), (180, 50), (250, 32), (310, 36), (256, 52), (196, 74), (152, 112)], JET[2]),
        w.line([(182, 134), (150, 116), (140, 96), (156, 70)], INK, [7, 6, 5, 1]), w.line([(226, 144), (200, 110), (214, 84), (260, 66)], INK, [2, 6, 5, 1]), w.line([(330, 156), (302, 130), (312, 100), (356, 84)], INK, [2, 6, 5, 1]),
    ),
)  # fmt: skip

# --- Novato ------------------------------------------------------------------------------------

NIGHT_INK, MINT = novato.LOOK.ink, (novato.LOOK.skin, novato.LOOK.shade)


def beginner(name: str, clothes: str, *on_top: str, frame: tuple[float, float, float] = novato.PLAIN.frame, behind: str = "") -> Avatar:  # fmt: skip
    """Novato without his woollen hat."""
    return replace(
        novato.PLAIN,
        id=f"novato_{name}",
        name=f"Novato ({name})",
        frame=frame,
        body=novato.dressed("\n".join([behind, clothes]), "\n".join(on_top)),
    )


GI = ("#fbfaf6", "#c9cbdc", "#ffffff")
RIBBON = ("#e0444e", "#9c2436")

KARATECA = beginner(
    "karateca",
    "\n".join([
        w.puffy_jersey(GI, GI, MINT, NIGHT_INK, trim=GI[0]),
        w.piece("chest", [(206, 374, C), (226, 450), (268, 520, C), (300, 440), (306, 374, C)], MINT[0], NIGHT_INK, 6, w.flat([(190, 380, C), (212, 420), (256, 436), (300, 420), (322, 380, C)], MINT[1])),
        w.neck_line(NIGHT_INK, end=446),

        *[line for p in ([(316, 404), (290, 480), (240, 560), (190, 620)], [(196, 404), (222, 480), (272, 560), (322, 620)]) for line in (w.line(p, NIGHT_INK, [34, 36, 38, 40]), w.line(p, GI[0], [21, 23, 25, 27]))],
        w.piece("belt", [(156, 602, C), (256, 618), (356, 602, C), (358, 632, C), (256, 648), (154, 632, C)], "#ffffff", NIGHT_INK, 6.5, w.flat([(150, 622), (256, 636), (362, 622), (362, 660), (150, 660)], GI[1])),
        *[w.piece(f"belt-end-{i}", p, "#ffffff", NIGHT_INK, 6) for i, p in enumerate(([(246, 630, C), (212, 676, C), (234, 690, C), (264, 640, C)], [(266, 630, C), (300, 676, C), (278, 690, C), (248, 640, C)]))],
        w.piece("belt-knot", w.oval(256, 632, 17, 15), "#ffffff", NIGHT_INK, 6),
        w.puffy_hands(*MINT),
    ]),
    w.piece("headband", [(121, 214, C), (130, 164), (188, 132), (256, 122), (324, 132), (382, 164), (391, 214, C), (378, 178, C), (324, 168), (256, 160), (188, 168), (134, 178, C)], RIBBON[0], NIGHT_INK, 7, w.flat([(120, 214), (134, 172), (188, 154), (256, 146), (324, 154), (378, 172), (392, 214), (392, 230), (120, 230)], RIBBON[1])),
    star(256, 141, 15, "#fff6e6"),
    behind="\n".join([w.piece(f"headband-tail-{i}", p, RIBBON[0], NIGHT_INK, 7, w.flat([(380, 200), (440, 220), (480, 300), (400, 260)], RIBBON[1])) for i, p in enumerate(([(376, 170, C), (420, 158), (450, 124), (494, 128, C), (482, 150), (496, 172, C), (446, 178), (416, 200), (378, 206, C)], [(380, 186, C), (420, 206), (440, 246), (482, 264, C), (460, 276), (460, 302, C), (416, 278), (396, 240), (376, 212, C)]))]),
)  # fmt: skip

DINO = ("#66b85a", "#3d8445", "#a5e08a")
SPIKES = ("#f6a23c", "#c26a23")
BELLY = "#f7eeb8"
HOOD = [(256, 34), (180, 46), (116, 100), (88, 180), (86, 270), (108, 350), (156, 402, C), (256, 424), (356, 402, C), (404, 350), (426, 270), (424, 180), (396, 100), (332, 46)]  # fmt: skip
FACE_WINDOW = [(256, 142), (196, 146), (150, 170), (128, 220), (128, 280), (146, 336), (194, 376), (256, 387), (318, 376), (366, 336), (384, 280), (384, 220), (362, 170), (316, 146)]  # fmt: skip


def spike(x: float, y: float, turn: float, size: float = 1) -> str:
    return f'<path fill="{SPIKES[0]}" stroke="{NIGHT_INK}" stroke-width="7" stroke-linejoin="round" transform="translate({x} {y}) rotate({turn}) scale({size})" d="M-26 14Q-12 -14 0 -38Q12 -14 26 14Z"/>'


DINOSAURIO = beginner(
    "dinosaurio",
    "\n".join([
        w.puffy_jersey(DINO, DINO, MINT, NIGHT_INK, trim=DINO[0]),
        w.piece("belly", [(214, 420, C), (188, 500), (186, 600), (204, 664, C), (256, 672), (308, 664, C), (326, 600), (324, 500), (298, 420, C)], BELLY, NIGHT_INK, 6, *[f'<path fill="none" stroke="#d9c883" stroke-width="6" d="M170 {y}Q256 {y + 14} 342 {y}"/>' for y in (600, 628, 654)]),
        *[f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r * 0.8}" fill="{DINO[1]}"/>' for x, y, r in ((100, 540, 13), (74, 596, 10), (128, 590, 8), (410, 536, 13), (440, 592, 10), (386, 592, 8))],
        w.puffy_hands(*MINT),
    ]),
    w.piece("hood", w.path(HOOD) + w.path(FACE_WINDOW), DINO[0], NIGHT_INK, 8, w.flat([(330, 30), (384, 130), (404, 260), (380, 360), (300, 400), (340, 430), (440, 380), (440, 60)], DINO[1]), w.flat([(112, 200), (128, 130), (176, 82), (196, 86), (152, 134), (126, 190)], DINO[2])).replace(f'fill="{DINO[0]}" d="', f'fill="{DINO[0]}" fill-rule="evenodd" d="'),
    *[f'<path fill="#ffffff" stroke="{NIGHT_INK}" stroke-width="5" stroke-linejoin="round" transform="translate({x} {y}) rotate({t})" d="M-11 0H11L0 23Z"/>' for x, y, t in ((164, 162, 28), (194, 149, 12), (226, 144, 4), (286, 144, -4), (318, 149, -12), (348, 162, -28))],
    *[w.piece(f"eye-{i}", w.oval(x, 82, 25, 27), "#ffffff", NIGHT_INK, 7, w.flat(w.oval(x + 3, 88, 12, 15), NIGHT_INK), w.flat(w.oval(x - 1, 81, 5, 6), "#ffffff")) for i, x in enumerate((186, 326))],
    *[f'<ellipse cx="{x}" cy="112" rx="5" ry="6.500" fill="{NIGHT_INK}"/>' for x in (242, 270)],
    behind="\n".join([spike(92, 170, -62), spike(74, 256, -84), spike(420, 170, 62), spike(438, 256, 84), spike(136, 84, -40), spike(376, 84, 40), spike(256, 30, 0, 1.15)]),
    frame=(-18, -30, 548),
)  # fmt: skip

TOQUE = [(148, 116), (112, 92), (106, 46), (140, 14), (184, 20), (206, -10), (256, -18), (306, -10), (328, 20), (372, 14), (406, 46), (400, 92), (364, 116), (356, 150, C), (256, 160), (156, 150, C)]  # fmt: skip
TOMATO = ("#dc3f3a", "#97242c")

COCINERO = beginner(
    "cocinero",
    "\n".join([
        w.puffy_jersey(GI, GI, MINT, NIGHT_INK, trim=GI[0]),
        w.piece("flap", [(190, 440, C), (318, 440, C), (336, 540), (324, 672, C), (188, 676, C), (176, 540)], GI[0], NIGHT_INK, 6, w.flat([(300, 430), (310, 690), (350, 690), (350, 430)], GI[1])),
        *[f'<circle cx="{x}" cy="{y}" r="7.500" fill="{TOMATO[0]}" stroke="{NIGHT_INK}" stroke-width="4"/>' for y in (612, 644) for x in (206, 306)],
        w.piece("sauce", [(384, 512), (398, 506), (410, 518), (404, 534), (388, 532)], TOMATO[0], NIGHT_INK, 0), w.neck_line(NIGHT_INK, end=430),
        w.piece("kerchief", [(188, 384, C), (184, 408), (214, 432), (256, 444), (298, 432), (328, 408), (324, 384, C), (256, 400)], TOMATO[0], NIGHT_INK, 6.5, w.flat([(180, 412), (256, 430), (332, 412), (332, 460), (180, 460)], TOMATO[1])),
        *[w.piece(f"kerchief-end-{i}", p, TOMATO[0], NIGHT_INK, 6) for i, p in enumerate(w.both([(256, 436, C), (222, 446), (206, 474, C), (240, 480, C), (260, 452, C)]))], w.piece("kerchief-knot", w.oval(256, 440, 15, 13), TOMATO[0], NIGHT_INK, 6),
        w.puffy_hands(*MINT),
    ]),
    w.piece("toque", TOQUE, "#ffffff", NIGHT_INK, 8, w.flat([(330, -20), (350, 60), (330, 170), (430, 170), (430, -20)], GI[1]), w.flat([(100, 110), (170, 112), (256, 122), (342, 112), (412, 110), (412, 170), (100, 170)], GI[1]), *[w.line(p, NIGHT_INK, [1, 5, 5]) for p in ([(196, 50), (204, 90), (206, 120)], [(256, 40), (256, 84), (256, 122)], [(316, 50), (308, 90), (306, 120)])]),
    w.piece("toque-band", [(136, 180, C), (142, 118, C), (200, 108), (256, 106), (312, 108), (370, 118, C), (376, 180, C), (316, 162), (256, 156), (196, 162)], "#ffffff", NIGHT_INK, 7.5, w.flat([(330, 100), (330, 190), (390, 190), (390, 100)], GI[1])),
    f'<g transform="translate(256 134) scale(0.9)"><circle r="17" fill="{TOMATO[0]}" stroke="{NIGHT_INK}" stroke-width="6"/><path fill="#66b85a" stroke="{NIGHT_INK}" stroke-width="4.500" stroke-linejoin="round" d="M0 -9L-13 -15L-4 -19L0 -29L4 -19L13 -15Z"/></g>',
    frame=(-22, -30, 556),
)  # fmt: skip

BEGINNERS = [KARATECA, DINOSAURIO, COCINERO]

AVATARS = [*WILD, REY, PIRATA, IDOLO, *BEGINNERS]
