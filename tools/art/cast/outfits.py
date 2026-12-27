"""The clothes that Novato and Novata win in the story, one outfit for each tier."""

# ruff: noqa: E501
from collections.abc import Callable
from dataclasses import replace

from cast import wardrobe as w
from cast.kit import Avatar, Look

CLUB = ("#d8434e", "#fff4e2")  # the club's colours
CELESTE, WHITE = "#79bfe8", "#ffffff"


def patch(ink: str) -> str:
    """An ear of wheat on the provincial jacket's sleeve."""
    grains = "".join(
        f'<ellipse cx="{104 + side * 6.4}" cy="{y}" rx="4.4" ry="7.4" transform="rotate({side * 32} {104 + side * 6.4} {y})" fill="#f2c14e"/>'
        for y in (506, 517, 528)
        for side in (-1, 1)
    )
    return (
        f'<g id="patch" transform="rotate(14 104 520)"><circle cx="104" cy="520" r="25" fill="#fff4e2" stroke="{ink}" stroke-width="5"/>'
        f'<path stroke="#b9822c" stroke-width="3" d="M104 502V538"/>{grains}<ellipse cx="104" cy="501" rx="4" ry="7" fill="#f2c14e"/></g>'
    )


def wear(
    plain: Avatar, dressed: Callable[[str], str], hoodie: dict[str, str], look: Look
) -> list[Avatar]:
    """The avatar in the outfits of the four tiers, over the one it starts with."""
    ink, skin = look.ink, (look.skin, look.shade)
    stripes = [
        f'<rect x="{x}" y="380" width="29" height="320" fill="{CELESTE}"/>'
        for x in range(9, 500, 58)
    ]
    outfits = {
        "barrial": w.clothes("novato", w.UNDER_NOVATO, hoodie) + "\n" + w.puffy_scarf(CLUB, ("#7c1d3a", "#7c1d3a"), ink),
        "provincial": w.puffy_jacket(("#7d2f45", "#5c1f37", "#a34d5f"), ("#f3e3c6", "#d3b795", "#fff6e4"), ("#fff4e2", "#d8c3b4"), skin, ink, patch(ink)),
        "nacional": w.puffy_tee((WHITE, "#c7cbe2", WHITE), skin, ink, *stripes, trim="#27407c") + "\n" + w.sun_badge("crest", 405, 506, 19, ink),
        "mundial": w.puffy_suit(("#2f3a6e", "#212850", "#4e5b9b"), "#dfaa3e", ("#ffffff", "#cfcbe0"), ("#c9323f", "#96203a"), skin, ink),
    }  # fmt: skip
    return [
        replace(
            plain, id=f"{plain.id}_{tier}", name=f"{plain.name} ({tier})", body=dressed(clothes)
        )
        for tier, clothes in outfits.items()
    ]
