"""Roca as the true champion: the same old Roca, beret and moustache, in a champion's black suit
with a wine tie and the gold pin of the crossed matches, and without his mate."""

# ruff: noqa: E501
from dataclasses import replace

from cast import roca
from cast import wardrobe as w

INK = roca.LOOK.ink

SUIT = w.stick_suit(
    ("#26272d", "#141519", "#4b4d57"), ("#f6f5fa", "#c4c2ce"), ("#8c2434", "#5c1622"), roca.LOOK.skin, INK,
    w.crossed_matches("pin", 340, 474, 0.92, INK), lapel="#34363e",
)  # fmt: skip

AVATAR = replace(
    roca.AVATAR,
    id="roca_campeon",
    name="Roca, campeón",
    body=w.body(
        w.STICK_BOX,
        w.oval(261, 236, 170, 153),
        SUIT,
        # His head and his beret, down to the neck.
        w.clothes("roca", "M-101 -27H612V402H-101Z", name="head"),
    ),
)
