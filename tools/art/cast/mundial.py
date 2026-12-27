"""What the current cast wears in the Mundial: their own clothes in black, white and gold.

Winning the story's Mundial gives these. Tiburón's is in his own script, `tools/art/tiburon.py`."""

# ruff: noqa: E501
from dataclasses import replace

from cast import cabulera, calculadora, cazadora, fanfarron, maniaca, sombra, voltio
from cast import wardrobe as w
from cast.kit import Avatar

# Each part of the traced body that changes, by its id: (tone, dark, light) for the parts in tones.
Dye = dict[str, str | tuple[str, ...]]

BLACK = ("#34333c", "#22212a", "#5a5966")
IVORY = ("#f4ecdc", "#d3c3a8", "#fffaf0")
GOLD = ("#e8b440", "#b8832a", "#fbd980")
WINE = ("#8e2438", "#651629", "#b8475a")
EMERALD = ("#2c8a63", "#1d654a", "#58b48a")

# These two have their cards in the colour of their clothes: they keep the red ones.
CARDS = {
    "cazadora": (w.FULL_HANDS, w.HANDS),
    "sombra": (
        w.oval(454, 900, 48, 42) + w.oval(562, 900, 48, 42) + "M418 802L466 786V776L550 772L556 784L608 806L582 890L520 900H490L436 880Z",
        ("silhouette", "skin", "skin-shade", "red", "red-dark", "red-light", "card-edge"),
    ),
}  # fmt: skip

OUTFITS: list[tuple[Avatar, Dye]] = [
    (fanfarron.AVATAR, {"hat": IVORY, "hat-shine": "#ffffff", "hat-band": GOLD[1], "jacket": BLACK, "vest": GOLD[0], "vest-light": GOLD[2]}),
    (maniaca.AVATAR, {"jacket": IVORY, "bandana": GOLD}),
    (cazadora.AVATAR, {"jacket": BLACK, "fleece": IVORY, "scarf": GOLD, "shirt": WINE[1]}),
    (cabulera.AVATAR, {"cardigan": EMERALD, "ribbon": GOLD}),
    (sombra.AVATAR, {"hat": IVORY, "coat": IVORY, "red": GOLD}),
    (calculadora.AVATAR, {"hoodie": BLACK, "phones": IVORY, "violet": GOLD[0]}),
    (voltio.AVATAR, {"jacket": IVORY, "cyan": GOLD, "magenta": BLACK[0]}),
]  # fmt: skip


def dyed(avatar: Avatar, dye: Dye) -> Avatar:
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
    return replace(
        avatar,
        id=f"{avatar.id}_mundial",
        name=f"{avatar.name} (mundial)",
        body=body,
    )


AVATARS = [dyed(avatar, dye) for avatar, dye in OUTFITS]
