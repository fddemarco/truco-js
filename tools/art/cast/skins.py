"""Skins kept for later: finished drawings that nothing in the app or the story gives yet.

They are looks that were drawn for the story and gave their place to another one. The ones that the
shop sells are in `skins_stick.py`, `skins_puffy.py` and `skins_full.py`. Each is a
character in other clothes, with the same face and the same señas."""

# ruff: noqa: E501
from collections.abc import Callable
from dataclasses import replace

from cast import baqueano, cabulera, chispita, novata, novato
from cast import wardrobe as w
from cast.kit import Avatar, C, Look
from cast.mundial import GOLD, IVORY, NIGHT_SKY, WINE, dyed


def skin(avatar: Avatar, name: str, body: str) -> Avatar:
    return replace(avatar, id=f"{avatar.id}_{name}", name=f"{avatar.name} ({name})", body=body)


# --- Cabulera ----------------------------------------------------------------------------------

MIDNIGHT = ("#2b3157", "#1c2040", "#4d5688")
# The traced top runs into the edges of the cards, and the light of the cards into the top: with
# another colour in the top, the cards are drawn again and those bits covered.
WINE_TOP = "\n".join([
    w.clothes("cabulera", "M420 824L436 887L441 891L452 881L472 880L489 886L495 905L496 911L526 917L527 891L541 880L561 880L582 887L589 894L592 875L604 824L601 813L551 799L548 792L541 790L473 793L470 804L423 816Z", dict(zip(("cardigan", "cardigan-dark", "cardigan-light"), IVORY, strict=True)), name="cards"),
    w.flat("M468.9 795.5L472.3 788.7L546.0 783.5L549.8 785.6L549.8 790.1L540.9 787.8L474.0 792.1ZM525.4 775.3L537.4 773.9L553.2 769.1L552.5 773.3L537.4 777.4L525.4 778.4Z", WINE[0]),
    w.flat("M548.4 784.9L554.6 788.0L557.3 791.4L558.3 797.6L553.9 795.5L548.4 789.0Z", WINE[1]),
])  # fmt: skip

CABULERA = [
    dyed(cabulera.AVATAR, "medianoche", {"cardigan": MIDNIGHT, "ribbon": GOLD}, NIGHT_SKY),
    dyed(cabulera.AVATAR, "marfil", {"cardigan": IVORY, "ribbon": WINE, "top": WINE[0], "top-shade": WINE[1]}, WINE_TOP),
    dyed(cabulera.AVATAR, "vino", {"cardigan": WINE, "ribbon": GOLD}),
]  # fmt: skip

# --- Novato and Novata -------------------------------------------------------------------------

CELESTE, WHITE = "#79bfe8", ("#ffffff", "#c7cbe2", "#ffffff")


def wheat(ink: str) -> str:
    """An ear of wheat on the sleeve of the provincial jacket."""
    grains = "".join(
        f'<ellipse cx="{104 + side * 6.4}" cy="{y}" rx="4.4" ry="7.4" transform="rotate({side * 32} {104 + side * 6.4} {y})" fill="#f2c14e"/>'
        for y in (506, 517, 528)
        for side in (-1, 1)
    )
    return (
        f'<g id="patch" transform="rotate(14 104 520)"><circle cx="104" cy="520" r="25" fill="#fff4e2" stroke="{ink}" stroke-width="5"/>'
        f'<path stroke="#b9822c" stroke-width="3" d="M104 502V538"/>{grains}<ellipse cx="104" cy="501" rx="4" ry="7" fill="#f2c14e"/></g>'
    )


def pupil(plain: Avatar, dressed: Callable[..., str], look: Look) -> list[Avatar]:
    """The provincial jacket, the national shirt and the champion's suit, with the woollen hat."""
    ink, tones = look.ink, (look.skin, look.shade)
    stripes = [
        f'<rect x="{x}" y="380" width="29" height="320" fill="{CELESTE}"/>'
        for x in range(9, 500, 58)
    ]
    clothes = {
        "campera": w.puffy_jacket(("#7d2f45", "#5c1f37", "#a34d5f"), ("#f3e3c6", "#d3b795", "#fff6e4"), ("#fff4e2", "#d8c3b4"), tones, ink, wheat(ink)),
        "celeste": w.puffy_jersey(WHITE, WHITE, tones, ink, *stripes, trim="#27407c") + "\n" + w.sun_badge("crest", 393, 512, 19, ink),
        "traje": w.puffy_suit(("#2f3a6e", "#212850", "#4e5b9b"), "#dfaa3e", ("#ffffff", "#cfcbe0"), ("#c9323f", "#96203a"), tones, ink),
    }  # fmt: skip
    return [skin(plain, name, dressed(outfit)) for name, outfit in clothes.items()]


FRINGE = [
    # the outside, from the left lock over the top to the right one
    (112, 336, C), (94, 300), (84, 236), (94, 158), (130, 98), (190, 58), (256, 46), (322, 58), (382, 98), (418, 158), (428, 236), (418, 300), (400, 336, C),
    # the hairline back: the right lock, the fringe, clear of the raised brows, and the left lock
    (396, 290), (388, 240), (372, 186, C), (354, 164), (336, 150), (328, 162, C), (312, 142), (292, 131), (281, 153, C), (264, 146), (248, 137), (238, 159, C), (222, 150), (208, 143), (192, 161, C), (176, 156), (164, 156), (146, 186, C), (130, 226), (120, 284),
]  # fmt: skip


def headband() -> str:
    """Novata's fringe and a knitted headband, instead of the hat."""
    band = [
        (88, 184, C),
        (120, 122),
        (180, 82),
        (256, 68),
        (332, 82),
        (392, 122),
        (424, 184, C),
        (420, 218, C),
        (376, 156),
        (322, 118),
        (256, 106),
        (190, 118),
        (136, 156),
        (92, 218, C),
    ]
    ribs = [
        [(150, 98), (160, 112), (164, 136)], [(200, 75), (208, 92), (210, 114)], [(256, 68), (260, 86), (256, 106)],
        [(312, 75), (304, 92), (302, 114)], [(362, 98), (352, 112), (348, 136)], [(112, 142), (124, 156), (126, 176)], [(400, 142), (388, 156), (386, 176)],
    ]  # fmt: skip
    return "\n".join([
        w.piece(
            "hair", FRINGE, novata.HAIR, novata.INK, 7.5,
            w.flat([(440, 120), (404, 150), (398, 220), (404, 350), (440, 350)], novata.HAIR_DARK),
            w.flat([(90, 330), (130, 330), (140, 210), (190, 170), (240, 164), (284, 158), (300, 124), (270, 132), (222, 138), (170, 148), (128, 186), (104, 260)], novata.HAIR_DARK),
            w.flat([(292, 132), (312, 146), (328, 166), (364, 186), (390, 236), (376, 170), (340, 140)], novata.HAIR_DARK),
            w.flat([(104, 236), (112, 200), (130, 178), (124, 200), (116, 240), (108, 276)], novata.HAIR_LIGHT),
            w.flat([(190, 140), (232, 124), (270, 122), (240, 134), (206, 152)], novata.HAIR_LIGHT),
            novata.outline([(288, 138), (285, 126), (288, 110)], [5, 3.4, 0.6]),
            novata.outline([(246, 140), (245, 128), (250, 116)], [4.4, 3, 0.4]),
            novata.outline([(205, 146), (207, 134), (216, 122)], [4.4, 3, 0.4]),
            novata.outline([(164, 160), (170, 148), (182, 136)], [4.4, 3, 0.4]),
            novata.outline([(340, 154), (330, 142), (316, 130)], [4.4, 3, 0.4]),
        ),
        w.piece(
            "headband", band, novata.WOOL[0], novata.INK, 7,
            w.flat([(108, 210), (140, 160), (190, 126), (256, 114), (322, 126), (372, 160), (404, 210), (430, 170), (392, 112), (366, 120), (330, 104), (256, 96), (182, 108), (124, 160)], novata.WOOL[1]),
            w.flat([(104, 160), (130, 122), (184, 88), (240, 76), (186, 98), (140, 132)], novata.WOOL[2]),
            *[novata.outline(rib, [3.4, 4, 3]) for rib in ribs],
        ),
    ])  # fmt: skip


PUPILS = [
    *pupil(novato.PLAIN, novato.dressed, novato.LOOK),
    *pupil(novata.PLAIN, novata.dressed, novata.LOOK),
    skin(novata.PLAIN, "vincha", novata.dressed(w.clothes("novato", w.UNDER_NOVATO, novata.HOODIE), hair=headband())),
]  # fmt: skip

# --- The relatives -----------------------------------------------------------------------------

OCHRE = ("#c08a4e", "#8a5a30", "#deb27c")
MANE = [
    (330, 330, C), (312, 270), (324, 200), (368, 142), (436, 106), (520, 98), (604, 112), (668, 150), (710, 206), (720, 272), (700, 330, C),
    (676, 310), (638, 280), (598, 260), (560, 252), (500, 258), (440, 262), (392, 280), (354, 310),
]  # fmt: skip
STRANDS = [
    [(440, 262), (424, 196), (450, 140)], [(500, 258), (492, 190), (520, 136)], [(556, 252), (566, 186), (598, 144)], [(606, 262), (634, 206), (660, 184)], [(392, 280), (372, 226), (384, 188)],
]  # fmt: skip


def mane() -> str:
    """Baqueano's hair without the hat, combed back."""
    base, dark, light = baqueano.HAIR
    return w.piece(
        "mane", MANE, base, baqueano.INK, 10,
        w.flat([(320, 330), (350, 290), (400, 256), (450, 236), (520, 230), (610, 228), (676, 250), (720, 290), (720, 340), (320, 340)], dark),
        w.flat([(350, 210), (390, 160), (450, 130), (520, 122), (450, 152), (396, 188)], light),
        *[w.line(points, baqueano.INK, [6, 5, 3, 0.6]) for points in STRANDS],
    )  # fmt: skip


BOLT = "M272 54L236 96H252L240 126L280 86H262L276 54Z"
CURLS = [(126, 330), (96, 300), (88, 256), (92, 212), (120, 176), (255, 150), (390, 176), (418, 212), (422, 256), (414, 300), (384, 330)]  # fmt: skip

RELATIVES = [
    skin(
        replace(baqueano.AVATAR, frame=baqueano.BASE.frame), "ocre",
        baqueano.dressed(baqueano.poncho(OCHRE, ("#a93433", "#f0e2c4"), baqueano.RED), mane()),
    ),
    skin(
        chispita.AVATAR, "gorra",
        chispita.dressed(
            w.cloud("hair", CURLS, chispita.HAIR, chispita.INK, 7.5),
            w.puffy_cap(chispita.YELLOW, chispita.INK, w.flat(BOLT, "#c5306b", f'stroke="{chispita.INK}" stroke-width="4.5" stroke-linejoin="round"')),
        ),
    ),
]  # fmt: skip

AVATARS = [*CABULERA, *PUPILS, *RELATIVES]
