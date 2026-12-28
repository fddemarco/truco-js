"""The skins of Tiburón, Roca and Calculadora that the shop sells: the same face, dressed as another."""

# ruff: noqa: E501
from dataclasses import replace

import tiburon as t
from cast import calculadora, roca
from cast import wardrobe as w
from cast.kit import Avatar, C

INK, SKIN, SHADE = roca.LOOK.ink, roca.LOOK.skin, roca.LOOK.shade
BOX = (40.0, 420.0, 500.0, 700.0)


def bow(colours: tuple[str, str], y: float = 452) -> str:
    """A bow tie under the chin."""
    side = [(263, y, C), (236, y - 18), (218, y - 16, C), (214, y), (218, y + 20, C), (238, y + 18), (263, y + 6, C)]  # fmt: skip
    return "\n".join([
        *[w.piece(f"bow-{i}", p, colours[0], INK, 5.5, w.flat([(200, y + 6), (263, y + 2), (326, y + 6), (326, y + 30), (200, y + 30)], colours[1])) for i, p in enumerate(w.twice(side))],
        w.piece("bow-knot", w.oval(263, y + 2, 10, 11), colours[0], INK, 5),
    ])  # fmt: skip


def button(x: float, y: float, colour: str, r: float = 6) -> str:
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{colour}" stroke="{INK}" stroke-width="3.4"/>'


# --- Tiburón -----------------------------------------------------------------------------------


def shark(name: str, clothes: str, *on_top: str, behind: str = "") -> Avatar:
    """Tiburón over other clothes. `on_top` goes over his hair."""
    return Avatar(
        f"tiburon_{name}",
        f"Tiburón ({name})",
        (0, 0, 512),
        rest={
            "strand-shadow": w.flat(t.STRAND_SHADOW, t.SHADE) + w.flat(t.STRAND_SHADOW_LOW, t.SHADE),
            **t.REST,
            "hair": t.hair(),
            "on-top": "\n".join(on_top),
            "strand": t.strand(),
        },
        senas=t.SENAS,
        over={"hair", "on-top", "strand"},
        body=w.body(
            "-78 10 700 700",
            w.oval(264.2, 265.7, 152.7, 139.3),
            behind,
            f'<g id="outfit" transform="translate(9 20)">\n{clothes}\n</g>',
            t.head(),
        ),
    )  # fmt: skip


CARNATION = "\n".join([
    w.line([(352, 498), (356, 512), (354, 526)], INK, [8, 8, 6]), w.line([(352, 498), (356, 512), (354, 524)], "#4d9a55", [4, 4, 3]),
    w.curls("carnation", [(340, 488, 10), (356, 484, 11), (350, 498, 10), (362, 496, 9), (346, 478, 9)], ("#d8323f", "#96203a", "#f07a7c"), INK, 5),
])  # fmt: skip

SMOKING = shark(
    "smoking",
    w.stick_suit(
        ("#f7f1e4", "#d2c5b2", "#ffffff"), ("#ffffff", "#cfcdd8"), None, SKIN, INK,
        bow(("#2b2b33", "#17171c")), button(263, 498, "#2b2b33", 4), CARNATION, lapel="#2b2b33",
    ),
)  # fmt: skip


def flower(x: float, y: float, size: float, colour: str, heart: str) -> str:
    petals = "".join(
        f'<ellipse cx="0" cy="-11" rx="8.4" ry="11.500" transform="rotate({turn})"/>'
        for turn in range(0, 360, 72)
    )
    return f'<g transform="translate({x} {y}) scale({size})"><g fill="{colour}">{petals}</g><circle r="5.400" fill="{heart}"/></g>'  # fmt: skip


def leaf(x: float, y: float, turn: float, colour: str) -> str:
    """A palm leaf."""
    blades = "".join(f"M0 {i * 9}Q{s * 15} {i * 9 - 10} {s * 25} {i * 9 + 5}Q{s * 12} {i * 9 + 2} 0 {i * 9 + 7}Z" for i in range(5) for s in (-1, 1))  # fmt: skip
    return f'<path fill="{colour}" transform="translate({x} {y}) rotate({turn})" d="M-2 -10H2V54H-2Z{blades}"/>'


ISLAND = [
    leaf(110, 470, 30, "#0f5f68"), leaf(190, 450, -20, "#0f5f68"), leaf(330, 470, 24, "#0f5f68"), leaf(410, 480, -34, "#0f5f68"), leaf(180, 610, 40, "#0f5f68"), leaf(348, 600, -30, "#0f5f68"), leaf(262, 620, 10, "#0f5f68"),
    flower(140, 536, 1.25, "#fff4e2", "#f3b93a"), flower(196, 500, 1.05, "#ff8f7a", "#fff0b8"), flower(340, 520, 1.25, "#fff4e2", "#f3b93a"), flower(396, 556, 1.05, "#ff8f7a", "#fff0b8"), flower(180, 646, 1.2, "#fff4e2", "#f3b93a"), flower(330, 650, 1.2, "#ff8f7a", "#fff0b8"), flower(116, 580, 0.9, "#ff8f7a", "#fff0b8"), flower(164, 588, 1, "#fff4e2", "#f3b93a"), flower(368, 604, 1, "#ff8f7a", "#fff0b8"),
]  # fmt: skip


def sunglasses(frame: str, lens: tuple[str, str]) -> str:
    """Sunglasses pushed up on his hair."""
    return f'<g transform="translate(-4 -6) rotate(-4 262 100)">{w.raised_glasses(frame, lens, INK)}</g>'


CAMP_COLLAR = [
    w.flat([(228, 442, C), (263, 540, C), (298, 442, C), (263, 452)], SKIN), w.flat([(228, 442, C), (240, 470), (263, 478), (286, 470), (298, 442, C), (263, 452)], SHADE),
    w.line([(226, 440), (246, 450), (263, 453), (280, 450), (300, 440)], INK, [6, 6, 6, 6, 6]),
    w.line([(228, 440), (246, 490), (263, 540), (280, 490), (298, 440)], INK, [5, 5, 5, 5, 5]),
    w.stick_neck(INK, 466),
    *[w.piece(f"camp-{i}", p, "#1e8a90", INK, 6, w.flat([(200, 480), (240, 480), (240, 520), (200, 520)], "#0f5f68")) for i, p in enumerate(w.twice([(232, 418, C), (204, 432, C), (190, 474, C), (220, 480, C), (216, 494, C), (250, 512, C), (240, 466)]))],
]  # fmt: skip

VACACIONES = shark(
    "vacaciones",
    w.stick_tee(("#1e8a90", "#14666d", "#6cc6c4"), "#1e8a90", SKIN, INK, *ISLAND)
    + "\n" + "\n".join(CAMP_COLLAR) + "\n" + w.stick_hands(INK, SKIN, arms=False),
    sunglasses("#f0b13c", ("#f0842f", "#ffd9a0")),
)  # fmt: skip

RUBBER = ("#2c313b", "#1a1d25", "#566074")
YELLOW = ("#f6c12f", "#c8871f", "#ffe27a")
MASK = [(150, 74), (196, 56), (262, 50), (328, 56), (374, 74), (384, 104), (362, 134), (310, 142), (280, 130), (262, 118), (244, 130), (214, 142), (162, 134), (140, 104)]  # fmt: skip
GLASS = [(164, 84), (204, 70), (262, 65), (320, 70), (360, 84), (366, 104), (348, 122), (310, 127), (286, 116), (262, 104), (238, 116), (214, 127), (176, 122), (158, 104)]  # fmt: skip

BUZO = shark(
    "buzo",
    w.stick_top(
        RUBBER, YELLOW[0], SKIN, INK,
        w.flat("M196 420L214 520L206 700H120V420ZM330 420L312 520L320 700H406V420Z", YELLOW[0]),
        w.flat("M40 560L170 520V548L40 590ZM486 560L356 520V548L486 590Z", YELLOW[0]),
        w.flat("M168 420L186 520L176 700H60V420ZM358 420L340 520L350 700H466V420Z", RUBBER[0]),
        over=(
            w.piece("roll", [(214, 414), (206, 436), (230, 456), (263, 462), (296, 456), (320, 436), (312, 414), (263, 404)], RUBBER[0], INK, 6.5, w.flat([(200, 440), (263, 450), (326, 440), (326, 470), (200, 470)], RUBBER[1]), w.line([(222, 424), (263, 432), (304, 424)], RUBBER[2], [1, 5, 1])),
            w.flat("M258 458H268V680H258Z", INK), w.piece("zip-pull", "M256 474H270V498L263 506L256 498Z", "#d9dde4", INK, 4),
            f'<g id="fin-badge" transform="translate(336 486)"><circle r="19" fill="#f4f7fa" stroke="{INK}" stroke-width="5"/><path fill="#28595f" d="M-11 9C-8 -4 0 -12 11 -13C5 -6 5 2 9 9Z"/></g>',
        ),
    ),
    w.piece("mask-strap", [(66, 160, C), (108, 104), (160, 84, C), (166, 116, C), (112, 136), (74, 196, C)], RUBBER[0], INK, 6.5),
    w.piece("mask-strap-right", [(462, 160, C), (420, 104), (364, 84, C), (358, 116, C), (416, 136), (454, 196, C)], RUBBER[0], INK, 6.5),
    w.piece("snorkel", "M434 196V60Q434 26 462 26H480V46H466Q456 46 456 62V196Z", YELLOW[0], INK, 6.5, w.flat("M446 20H458V200H446Z", YELLOW[1]), w.flat("M430 60H460V84H430Z", "#d8434e")),
    w.piece("mask", MASK, YELLOW[0], INK, 7.5, w.flat([(140, 112), (214, 134), (262, 112), (310, 134), (386, 112), (386, 150), (140, 150)], YELLOW[1])),
    w.piece("glass", GLASS, "#7fd3e6", INK, 6, w.flat([(150, 108), (214, 116), (262, 98), (310, 116), (372, 108), (372, 140), (150, 140)], "#4ba6c4"), w.flat("M196 66L216 64L190 126L172 122Z", "#e4fbff"), w.flat("M226 62L234 62L210 126L202 126Z", "#e4fbff")),
)  # fmt: skip

SHARKS = [SMOKING, VACACIONES, BUZO]

# --- Roca --------------------------------------------------------------------------------------


def old_man(name: str, *layers: str, behind: str = "") -> Avatar:
    """Roca without his beret: the first layer is what he wears, and the others go on his head."""
    clothes, *hat = layers
    return replace(
        roca.AVATAR,
        id=f"roca_{name}",
        name=f"Roca ({name})",
        body=w.body(
            w.STICK_BOX, w.oval(261, 236, 170, 153),
            behind, clothes,
            w.head(261, 236, 173, 156, SKIN, SHADE, INK, 11),
            *hat,
        ),
    )  # fmt: skip


KHAKI = ("#a99b63", "#7c7044", "#cdc08a")
BUCKET = [(104, 138, C), (118, 84), (136, 30), (170, 8), (261, -2), (352, 8), (386, 30), (404, 84), (418, 138, C), (340, 150), (261, 154), (182, 150)]  # fmt: skip
BRIM = [(94, 108, C), (166, 118), (261, 122), (356, 118), (428, 108, C), (462, 160), (478, 192, C), (420, 190), (352, 166), (261, 156), (170, 166), (102, 190), (44, 192, C), (60, 160)]  # fmt: skip


def lure(x: float, y: float, turn: float, body: str, tail: str) -> str:
    """A fishing fly, with its hook."""
    return (
        f'<g transform="translate({x} {y}) rotate({turn})"><path fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round" d="M0 -8V16Q0 26 10 24"/><path fill="none" stroke="#dfe5ea" stroke-width="3" stroke-linecap="round" d="M0 -8V16Q0 26 10 24"/>'
        f'<path fill="{tail}" stroke="{INK}" stroke-width="4" stroke-linejoin="round" d="M0 0L-15 -18L-6 -20L0 -28L6 -20L15 -18Z"/><ellipse cy="2" rx="7" ry="11" fill="{body}" stroke="{INK}" stroke-width="4"/></g>'
    )


def pocket(name: str, x: float, y: float, wide: float, high: float, cloth: tuple[str, str, str]) -> str:  # fmt: skip
    return "\n".join([
        w.piece(name, f"M{x} {y}H{x + wide}V{y + high - 8}Q{x + wide} {y + high} {x + wide - 8} {y + high}H{x + 8}Q{x} {y + high} {x} {y + high - 8}Z", cloth[0], INK, 5, w.flat(f"M{x} {y + high * 0.7}H{x + wide}V{y + high}H{x}Z", cloth[1])),
        w.piece(f"{name}-flap", f"M{x - 4} {y - 4}H{x + wide + 4}V{y + 12}L{x + wide / 2} {y + 20}L{x - 4} {y + 12}Z", cloth[2], INK, 5),
    ])  # fmt: skip


VEST_SIDE = [(222, 424, C), (184, 436), (158, 450, C), (166, 540), (176, 612), (164, 674, C), (244, 684, C), (240, 560), (224, 480)]  # fmt: skip

PESCADOR = old_man(
    "pescador",
    w.stick_top(
        ("#c9473f", "#94302f", "#e87a68"), "#c9473f", SKIN, INK,
        w.checks(BOX, 26, 11, "#5e1f28", 0.45), w.checks(BOX, 26, 3, "#ffe9c9", 0.7),
        over=(
            w.piece("tee", [(216, 420, C), (232, 456), (263, 468), (294, 456), (310, 420, C)], "#f3ece0", INK, 5),
            w.stick_neck(INK, 452),
            *[w.piece(f"point-{i}", p, "#c9473f", INK, 5.5) for i, p in enumerate(w.twice([(236, 412, C), (212, 424, C), (222, 474, C), (258, 460, C)]))],
            *[w.piece(f"vest-{i}", p, KHAKI[0], INK, 6.5, w.flat([(150, 640), (260, 630), (260, 700), (150, 700)] if i == 0 else [(320, 430), (330, 560), (290, 640), (280, 700), (400, 700), (400, 430)], KHAKI[1])) for i, p in enumerate(w.twice(VEST_SIDE))],
            pocket("pocket", 312, 470, 44, 44, KHAKI),
            lure(192, 492, -16, "#d8434e", "#4f9ad0"),
        ),
    ),
    w.piece("bucket", BUCKET, KHAKI[0], INK, 8, w.flat([(330, -10), (350, 60), (350, 160), (440, 160), (440, -10)], KHAKI[1]), w.flat([(140, 44), (166, 20), (184, 24), (164, 60), (156, 104), (132, 104)], KHAKI[2])),
    w.piece("band", [(110, 110, C), (116, 78, C), (188, 92), (261, 96), (334, 92), (406, 78, C), (412, 110, C), (336, 124), (261, 128), (186, 124)], "#5b4632", INK, 6),
    w.piece("brim", BRIM, KHAKI[0], INK, 8, w.flat([(40, 184), (110, 172), (180, 146), (261, 138), (342, 146), (412, 172), (484, 184), (484, 210), (40, 210)], KHAKI[1]), w.flat([(74, 156), (100, 124), (170, 132), (120, 140), (84, 168)], KHAKI[2])),
    lure(176, 88, 14, "#f3b93a", "#d8434e"), lure(336, 90, -12, "#4f9ad0", "#f4efe6"),
)  # fmt: skip

CHALK = ("#4a4c56", "#31323a", "#72757f")
FEDORA = [(110, 146, C), (112, 90), (130, 30), (176, 2), (224, 4), (261, 20), (300, 2), (352, 2), (394, 34), (412, 92), (414, 146, C), (336, 152), (261, 154), (186, 152)]  # fmt: skip
WING = [(20, 178), (64, 138), (150, 124), (261, 118), (372, 124), (458, 138), (502, 160), (470, 186), (412, 190), (344, 166), (261, 156), (178, 166), (108, 194), (52, 202)]  # fmt: skip
SILK = ("#f7f3ea", "#c9c1c0")

TANGUERO = old_man(
    "tanguero",
    w.stick_suit(
        CHALK, ("#26262d", "#17171c"), None, SKIN, INK,
        *[f'<path stroke="#c9c9d2" stroke-width="2.200" stroke-opacity="0.75" d="M{x} 520V668"/>' for x in (186, 204, 222, 304, 322, 340)],
        w.piece("lengue", [(214, 420, C), (206, 446), (230, 466), (263, 472), (296, 466), (320, 446), (312, 420, C), (290, 440), (263, 446), (236, 440)], SILK[0], INK, 6, w.flat([(200, 448), (263, 460), (326, 448), (326, 480), (200, 480)], SILK[1])),
        w.piece("lengue-end", [(256, 464, C), (232, 500), (244, 540, C), (263, 524), (284, 536, C), (290, 500), (272, 464, C)], SILK[0], INK, 5.5, w.flat([(266, 470), (270, 540), (300, 540), (300, 470)], SILK[1])),
        w.piece("lengue-knot", w.oval(264, 466, 13, 12), SILK[0], INK, 5.5),
        w.curls("carnation", [(340, 484, 9), (354, 480, 10), (349, 493, 9), (359, 491, 8)], ("#d8323f", "#96203a", "#f07a7c"), INK, 5),
        lapel="#3b3c45",
    ),
    '<g id="hat" transform="rotate(-6 261 150)">',
    w.piece("fedora", FEDORA, "#3a3a43", INK, 8, w.flat([(336, -10), (352, 70), (350, 160), (430, 160), (430, -10)], "#26262d"), w.flat([(134, 56), (156, 26), (182, 18), (164, 50), (156, 92), (126, 96)], "#5d5e6b"), w.line([(230, 14), (250, 50), (261, 76)], INK, [1, 6, 1]), w.line([(296, 14), (276, 50), (266, 70)], INK, [1, 5, 1])),
    w.piece("fedora-band", [(108, 148, C), (110, 100, C), (186, 112), (261, 116), (336, 112), (412, 100, C), (414, 148, C)], SILK[0], INK, 6, w.flat([(336, 90), (346, 160), (430, 160), (430, 90)], SILK[1])),
    w.piece("wing", WING, "#3a3a43", INK, 8, w.flat([(20, 190), (110, 176), (180, 150), (261, 140), (342, 150), (412, 172), (506, 168), (506, 220), (20, 220)], "#26262d"), w.flat([(48, 164), (90, 144), (170, 134), (120, 146), (66, 172)], "#5d5e6b")),
    "</g>",
)  # fmt: skip

RED = ("#cf2f38", "#97202f", "#ee6a63")
FUR = ("#fdfcfa", "#cfcad6", "#ffffff")


def fur(name: str, points: list[tuple[float, float]], r: float) -> str:
    """A strip of white fur: balls that share one outline."""
    return w.curls(name, [(x, y, r) for x, y in points], FUR, INK, 7)


NOEL = old_man(
    "noel",
    w.stick_top(
        RED, FUR[0], SKIN, INK,
        over=(
            fur("fur-front", [(263, 480 + i * 22) for i in range(9)], 14),
            f'<path fill="#26262d" stroke="{INK}" stroke-width="6" d="M166 622Q263 640 360 622L362 654Q263 672 164 654Z"/>',
            f'<rect x="236" y="622" width="54" height="46" rx="8" fill="none" stroke="{INK}" stroke-width="17"/><rect x="236" y="622" width="54" height="46" rx="8" fill="none" stroke="#f0b93c" stroke-width="8"/>',
            fur("fur-collar", [(188, 446), (206, 456), (226, 465), (248, 470), (278, 470), (300, 465), (320, 456), (338, 446)], 19),
            w.stick_neck(INK, 452),
        ),
    ),
    w.piece("hat", [(100, 140, C), (106, 74), (156, 14), (240, -14), (330, -8), (412, 34), (462, 104), (478, 176, C), (440, 190, C), (430, 146), (410, 118), (414, 150, C), (261, 130)], RED[0], INK, 8, w.flat([(300, 60), (380, 70), (420, 110), (440, 200), (490, 200), (470, 90), (420, 30)], RED[1]), w.flat([(134, 66), (170, 32), (236, 10), (196, 46), (160, 90), (124, 110)], RED[2]), w.line([(410, 118), (380, 88), (340, 76)], INK, [7, 6, 0.8])),
    fur("bobble", [(446, 190), (468, 178), (482, 196), (474, 216), (452, 214), (463, 199)], 19),
    fur("fur-hat", [(92, 160), (116, 142), (144, 128), (174, 118), (206, 112), (240, 109), (274, 109), (308, 112), (340, 118), (372, 128), (402, 142), (428, 160)], 23),
)  # fmt: skip

OLD_MEN = [PESCADOR, TANGUERO, NOEL]

# --- Calculadora -------------------------------------------------------------------------------

# Her head and her hair, without the headphones round her neck.
HER_HEAD = "M-100 -17H612V380H-100Z" + w.oval(261, 240, 166, 160)
VIOLET = ("#8a5bb5", "#5f3b85", "#b58fd8")


def girl(name: str, clothes: str, *on_top: str, hair: dict[str, str] | None = None) -> Avatar:
    return replace(
        calculadora.AVATAR,
        id=f"calculadora_{name}",
        name=f"Calculadora ({name})",
        body=w.body(
            "-100 -17 712 712", face_area("calculadora"),
            clothes,
            w.clothes("calculadora", HER_HEAD, hair, without=("hoodie", "hoodie-dark", "phones", "phones-dark", "violet"), name="head"),
            *on_top,
        ),
    )  # fmt: skip


def face_area(base: str) -> str:
    return w.traced(base)["face-area"].split(' d="')[1].split('"')[0]


COAT = ("#fbfbfd", "#c9cbd8", "#ffffff")
GOGGLES = [(158, 96), (166, 62), (210, 50), (262, 58), (314, 50), (358, 62), (366, 96), (350, 122), (306, 126), (262, 104), (218, 126), (174, 122)]  # fmt: skip

LABORATORIO = girl(
    "laboratorio",
    '<g transform="translate(-1 6)">' +
    w.stick_suit(
        COAT, (VIOLET[0], VIOLET[1]), None, SKIN, INK,
        w.piece("breast-pocket", "M318 520H366V566H318Z", COAT[0], INK, 5, w.flat("M318 552H366V570H318Z", COAT[1])),
        *[w.piece(f"pen-{i}", f"M{x} 498H{x + 9}V526H{x}Z", c, INK, 4) for i, (x, c) in enumerate(((326, "#d8434e"), (340, "#3f7fd0"), (353, "#e9b43c")))],
        w.piece("badge", "M160 500H204V530H160Z", "#eaf6ff", INK, 5, w.flat("M160 500H204V509H160Z", VIOLET[0]), w.flat("M166 514H178V526H166Z", "#8a93a8"), w.flat("M183 515H199V518H183ZM183 521H195V524H183Z", "#8a93a8")),
    ) + "</g>",
    w.piece("goggles-strap", [(66, 164, C), (106, 100), (170, 74, C), (172, 106, C), (112, 130), (72, 196, C)], "#3c3844", INK, 6),
    w.piece("goggles-strap-right", [(458, 164, C), (418, 100), (354, 74, C), (352, 106, C), (412, 130), (452, 196, C)], "#3c3844", INK, 6),
    w.piece("goggles", GOGGLES, "#e8f4fa", INK, 13),
    w.piece("goggles-glass", GOGGLES, "#a7ecd0", "#f4f7fa", 5, w.flat([(150, 98), (218, 108), (262, 88), (306, 108), (370, 98), (370, 140), (150, 140)], "#6cc9a8"), w.flat("M196 50L216 48L192 122L174 118Z", "#eefff8"), w.flat("M226 48L234 50L212 124L204 124Z", "#eefff8")),
)  # fmt: skip

TWEED = ("#b98a55", "#86603a", "#dcb482")
TWEED_LINES = (w.checks((-40, -40, 560, 700), 30, 9, "#6b4326", 0.35), w.checks((-55, -55, 560, 700), 30, 2.4, "#fbe6bd", 0.55))  # fmt: skip
CAPE = [(214, 424, C), (160, 440), (112, 480), (74, 548), (60, 610, C), (120, 628), (190, 622, C), (214, 560), (263, 480, C), (312, 560), (336, 622, C), (406, 628), (466, 610, C), (452, 548), (414, 480), (366, 440), (312, 424, C), (263, 450)]  # fmt: skip

DETECTIVE = girl(
    "detective",
    "\n".join([
        '<g transform="translate(-1 6)">',
        w.stick_top(TWEED, TWEED[0], SKIN, INK, *TWEED_LINES, over=(
            w.flat("M259 520H267V679H259Z", INK), button(280, 640, "#5b3a22"),
            w.piece("cape", CAPE, TWEED[0], INK, 7, *TWEED_LINES, w.flat([(50, 590), (130, 602), (200, 590), (214, 640), (50, 640)], TWEED[1], 'fill-opacity="0.8"'), w.flat([(476, 590), (396, 602), (326, 590), (312, 640), (476, 640)], TWEED[1], 'fill-opacity="0.8"')),
            *[w.line(p, INK, [0.6, 5, 5]) for p in w.twice([(140, 520), (124, 570), (120, 626)])],
            w.piece("shirt-front", [(222, 424, C), (263, 500, C), (304, 424, C)], "#f7f3ea", INK, 5),
            *[w.piece(f"cape-collar-{i}", p, "#8a5a34", INK, 6, w.flat([(180, 470), (270, 490), (270, 520), (180, 520)], "#64402a")) for i, p in enumerate(w.twice([(228, 414, C), (190, 432, C), (196, 480, C), (258, 500, C)]))],
            w.stick_neck(INK, 456),
            bow(("#c9323f", "#96203a"), 474),
        )),
        "</g>",
    ]),
    w.piece("flap-left", [(110, 60, C), (76, 110), (52, 180), (48, 236), (76, 262), (108, 244), (122, 190), (150, 130, C)], TWEED[0], INK, 7, *TWEED_LINES, w.flat([(40, 216), (90, 230), (130, 180), (130, 280), (40, 280)], TWEED[1], 'fill-opacity="0.7"')),
    w.piece("flap-right", [(412, 60, C), (446, 110), (470, 180), (474, 236), (446, 262), (414, 244), (400, 190), (372, 130, C)], TWEED[0], INK, 7, *TWEED_LINES, w.flat([(482, 200), (446, 214), (420, 150), (400, 160), (392, 280), (482, 280)], TWEED[1], 'fill-opacity="0.7"')),
    w.piece("crown", [(86, 128, C), (100, 66), (150, 14), (261, -8), (372, 14), (422, 66), (436, 128, C), (350, 142), (261, 146), (172, 142)], TWEED[0], INK, 8, *TWEED_LINES, w.flat([(340, 0), (366, 60), (364, 160), (450, 160), (450, 0)], TWEED[1], 'fill-opacity="0.7"')),
    w.line([(261, -8), (260, 60), (261, 130)], INK, [6, 6, 6]),
    w.piece("peak", [(84, 134, C), (150, 104), (261, 92), (372, 104), (438, 134, C), (424, 160), (350, 140), (261, 132), (172, 140), (98, 160)], TWEED[0], INK, 7.5, *TWEED_LINES, w.flat([(80, 150), (170, 130), (261, 120), (352, 130), (442, 150), (442, 180), (80, 180)], TWEED[1], 'fill-opacity="0.7"')),
    *[w.piece(f"ribbon-{i}", p, "#8a5a34", INK, 5.5) for i, p in enumerate(w.twice([(261, -8, C), (232, -13), (210, -8), (212, 14), (234, 16)], 261))],
)  # fmt: skip

BOARD = "".join(f"M{x} {y}h20v20h-20Z" for i, x in enumerate(range(142, 400, 20)) for j, y in enumerate(range(430, 700, 20)) if (i + j) % 2)  # fmt: skip

AJEDREZ = girl(
    "ajedrez",
    "\n".join([
        '<g transform="translate(-1 6)">',
        w.stick_top(COAT, COAT[0], SKIN, INK, over=(
            w.piece(
                "knit", [(210, 426, C), (182, 436), (166, 450, C), (172, 540), (178, 612), (164, 670, C), (263, 680), (362, 670, C), (348, 612), (354, 540), (360, 450, C), (344, 436), (316, 426, C), (263, 520, C)],
                "#f4f1ea", INK, 6.5, w.flat(BOARD, "#34313d"), w.flat("M150 650H380V700H150Z", "#34313d"),
                w.flat([(330, 440), (340, 560), (326, 700), (400, 700), (400, 440)], "#34313d", 'fill-opacity="0.25"'),
            ),
            *[w.line(p, INK, [17, 17, 17]) for p in w.twice([(212, 430), (238, 476), (263, 520)])],
            *[w.line(p, "#c9323f", [7, 7, 7]) for p in w.twice([(212, 430), (238, 476), (262, 518)])],
            w.piece("tie", [(255, 466, C), (271, 466, C), (277, 496), (263, 514, C), (249, 496)], "#c9323f", INK, 5),
            *[w.piece(f"point-{i}", p, COAT[0], INK, 5.5) for i, p in enumerate(w.twice([(236, 412, C), (212, 424, C), (224, 474, C), (258, 460, C)]))],
            w.stick_neck(INK, 456),
        )),
        "</g>",
    ]),
    '<g transform="translate(0 11)">',
    w.piece("queen", "M190 62L176 6L208 30L224 -8L250 22L262 -14L274 22L300 -8L316 30L348 6L334 62Q262 44 190 62Z", "#f0b93c", INK, 7, w.flat("M190 62Q262 34 334 62V80H190Z", "#b8832a"), w.flat("M296 0H350V70H300Z", "#b8832a", 'fill-opacity="0.5"')),
    *[w.piece(f"pearl-{i}", w.oval(x, y, 7.5, 7.5), "#fdfcfa", INK, 4.5) for i, (x, y) in enumerate(((176, 6), (224, -6), (300, -6), (348, 6)))],
    "</g>",
    hair={"hair": "#e9e7f0", "hair-dark": "#a9a5bd", "hair-light": "#ffffff", "pencil": "#c9323f", "pencil-dark": "#96203a"},
)  # fmt: skip

GIRLS = [LABORATORIO, DETECTIVE, AJEDREZ]

AVATARS = [*SHARKS, *OLD_MEN, *GIRLS]
