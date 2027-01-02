"""Barracuda: Shark's sister and the national champion. His eyes, his strand and a long mane."""

# ruff: noqa: E501
import null as t
from cast import wardrobe as w
from cast.kit import Avatar, C, rest_mouth

LOOK = t.LOOK
INK = t.INK
HAIR = (t.HAIR, t.HAIR_DARK, "#3f7f88")
TEAL = ("#2e8a90", "#1d6268")

MANE = [
    (120, 120, C), (74, 180), (58, 260), (56, 350), (42, 430), (48, 500), (32, 560, C), (74, 556), (90, 578, C), (112, 540), (150, 480), (200, 440), (264, 430), (330, 440), (378, 480), (414, 540), (438, 578, C), (454, 556), (496, 560, C), (482, 500), (488, 430), (472, 350), (470, 260), (456, 180), (408, 120, C),
]  # fmt: skip
TOP = [
    (112, 340, C), (84, 300), (70, 240), (78, 168), (112, 104), (166, 60), (226, 40), (290, 36), (352, 52), (408, 92), (446, 156), (458, 236), (446, 300), (418, 340, C),
    (424, 280), (420, 224), (396, 178), (350, 148), (306, 134), (282, 128, C), (240, 132), (190, 148), (146, 180), (116, 226), (108, 284),
]  # fmt: skip
STRANDS = [
    [(282, 128), (232, 112), (176, 124), (120, 166)], [(282, 104), (232, 84), (170, 94), (108, 144)], [(286, 78), (240, 62), (190, 66), (140, 92)],
    [(306, 134), (352, 118), (398, 138), (436, 186)], [(304, 104), (352, 88), (400, 106), (436, 148)], [(302, 74), (344, 66), (382, 80), (412, 106)],
    [(110, 280), (96, 250), (92, 214), (102, 182)], [(422, 280), (436, 250), (440, 214), (428, 182)],
]  # fmt: skip


def fin() -> str:
    """A silver hairpin, the shape of a fin."""
    return w.piece(
        "fin",
        [
            (104, 176, C),
            (110, 140),
            (140, 112),
            (166, 106, C),
            (152, 128),
            (150, 150),
            (160, 168, C),
            (132, 164),
        ],
        "#dfe5ea",
        INK,
        6,
        w.flat([(140, 110), (132, 140), (140, 176), (180, 176), (180, 100)], "#a3b1bb"),
    )


def earring(x: float) -> str:
    return w.piece(
        f"earring-{x:g}",
        [(x - 9, 344, C), (x + 9, 344, C), (x + 5, 368), (x, 384, C), (x - 5, 368)],
        "#dfe5ea",
        INK,
        5,
    )


CLOTHES = w.recolour(t.body(full=True), {
    t.SHIRT: "#33363d", t.SHADE: "#1d1f24", t.VEST: TEAL[0], t.VEST_DARK: TEAL[1],
    t.TEAL: "#dfe5ea", t.TEAL_DARK: "#a3b1bb", "#4a4b4e": "#1d6268",
})  # fmt: skip
STRAND = t.strand()

REST = {**t.REST, "mouth": rest_mouth(LOOK, 268, 338, 33, 5)}
del REST["toothpick"]
SIGNALS = {
    signal: {name: part for name, part in parts.items() if name != "toothpick"}
    for signal, parts in t.SIGNALS.items()
}

AVATAR = Avatar(
    "barracuda",
    "Barracuda",
    (-6, 8, 540),
    rest={
        "strand-shadow": w.flat(t.STRAND_SHADOW, t.SHADE) + w.flat(t.STRAND_SHADOW_LOW, t.SHADE),
        **REST,
        "strand": STRAND,
    },
    signals=SIGNALS,
    over={"strand"},
    body=w.body(
        "-86 4 706 706", w.oval(264.2, 265.7, 152.7, 139.3),
        w.piece(
            "mane", MANE, HAIR[0], INK, 8,
            w.flat([(110, 330), (120, 420), (96, 500), (90, 600), (260, 600), (430, 600), (434, 500), (410, 420), (420, 330)], HAIR[1]),
            *[w.flat(p, HAIR[2]) for p in w.twice([(72, 300), (68, 360), (58, 420), (72, 400), (82, 340)], 264)],
            *[w.line(p, INK, [0.6, 4, 4, 0.6]) for p in w.twice([(92, 330), (90, 410), (72, 480), (66, 540)], 264)],
        ),
        CLOTHES,
        t.head(),
        w.piece(
            "hair", TOP, HAIR[0], INK, 8,
            w.flat([(282, 130), (240, 124), (180, 138), (130, 176), (100, 240), (96, 350), (130, 350), (150, 200), (290, 160)], HAIR[1]),
            w.flat([(290, 128), (350, 136), (402, 172), (430, 240), (430, 350), (400, 350), (380, 200)], HAIR[1]),
            w.flat([(150, 100), (190, 78), (232, 70), (200, 84), (164, 104)], HAIR[2]), w.flat([(338, 74), (374, 86), (400, 108), (372, 98)], HAIR[2]),
            *[w.line(s, "#000", [4.6, 4, 3, 0.6]) for s in STRANDS],
        ),
        fin(), earring(106), earring(424),
    ),
)  # fmt: skip
