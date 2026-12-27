"""What the current cast wears in the Mundial: their own clothes in black, white and gold.

Winning the story's Mundial gives these. Tiburón's is in his own script, `tools/art/tiburon.py`."""

# ruff: noqa: E501
import math
from dataclasses import replace

from cast import cabulera, calculadora, cazadora, fanfarron, maniaca, sombra, voltio
from cast import wardrobe as w
from cast.kit import Avatar, C

# Each part of the traced body that changes, by its id: (tone, dark, light) for the parts in tones.
Dye = dict[str, str | tuple[str, ...]]

BLACK = ("#34333c", "#22212a", "#5a5966")
IVORY = ("#f4ecdc", "#d3c3a8", "#fffaf0")
GOLD = ("#e8b440", "#b8832a", "#fbd980")
WINE = ("#8e2438", "#651629", "#b8475a")


def star(x: float, y: float, r: float, turn: float) -> str:
    points = [
        (x + q * math.sin(a), y - q * math.cos(a), C)
        for a, q in ((math.tau * i / 10 + turn, r if i % 2 == 0 else r * 0.45) for i in range(10))
    ]
    return w.flat(points, GOLD[0])


def night_sky() -> str:
    """The moon and the stars embroidered on Cabulera's cardigan, for luck."""
    stars = (
        (346, 812, 11, 0.2), (430, 728, 8, 0.1), (640, 752, 16, 0.1), (676, 812, 10, 0.4),
        (596, 724, 8, 0.3), (408, 976, 12, 0.2), (640, 1004, 10, 0.1), (388, 1008, 7, 0.3),
    )  # fmt: skip
    moon = f'<path fill="{GOLD[0]}" transform="translate(388 762) rotate(-24) scale(1.9)" d="M4 -10A10.5 10.5 0 1 0 4 10A12 12 0 0 1 4 -10Z"/>'
    return "\n".join(['<g id="night-sky">', moon, *(star(*s) for s in stars), "</g>"])


# These two have their cards in the colour of their clothes: they keep the red ones.
CARDS = {
    "cazadora": (w.FULL_HANDS, w.HANDS),
    "sombra": (
        w.oval(454, 900, 48, 42) + w.oval(562, 900, 48, 42) + "M418 802L466 786V776L550 772L556 784L608 806L582 890L520 900H490L436 880Z",
        ("silhouette", "skin", "skin-shade", "red", "red-dark", "red-light", "card-edge"),
    ),
}  # fmt: skip

NIGHT_SKY = night_sky()

OUTFITS: list[tuple[Avatar, Dye]] = [
    (fanfarron.AVATAR, {"hat": IVORY, "hat-shine": "#ffffff", "hat-band": GOLD[1], "jacket": BLACK, "vest": GOLD[0], "vest-light": GOLD[2]}),
    (maniaca.AVATAR, {"jacket": IVORY, "bandana": GOLD}),
    (cazadora.AVATAR, {"jacket": BLACK, "fleece": IVORY, "scarf": GOLD, "shirt": WINE[1]}),
    (cabulera.AVATAR, {"cardigan": BLACK, "ribbon": GOLD}),
    (sombra.AVATAR, {"hat": IVORY, "coat": IVORY, "red": GOLD}),
    (calculadora.AVATAR, {"hoodie": BLACK, "phones": IVORY, "violet": GOLD[0]}),
    (voltio.AVATAR, {"jacket": IVORY, "cyan": GOLD, "magenta": BLACK[0]}),
]  # fmt: skip


def dyed(avatar: Avatar, skin: str, dye: Dye, over: str = "") -> Avatar:
    """The avatar in other colours, as `<id>_<skin>`. `over` goes on the clothes, clear of the cards."""
    colours: dict[str, str] = {}
    for part, tones in dye.items():
        if isinstance(tones, str):
            colours[part] = tones
        else:
            colours |= zip((part, f"{part}-dark", f"{part}-light"), tones, strict=True)
    body = w.dyed(avatar.id, colours)
    if avatar.id in CARDS:
        cut, parts = CARDS[avatar.id]
        cards = w.clothes(avatar.id, cut, name="cards", only=parts)
        body = body.replace("</svg>", f"{cards}\n</svg>")
    if over:
        body = body.replace("</svg>", f"{over}\n</svg>")
    return replace(
        avatar,
        id=f"{avatar.id}_{skin}",
        name=f"{avatar.name} ({skin})",
        body=body,
    )


AVATARS = [
    dyed(avatar, "mundial", dye, NIGHT_SKY if avatar.id == "cabulera" else "")
    for avatar, dye in OUTFITS
]
