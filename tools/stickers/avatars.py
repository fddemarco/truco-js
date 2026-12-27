# /// script
# requires-python = ">=3.12"
# dependencies = ["svgelements>=1.9"]
# ///
"""Draw avatars making a seña with nothing in their hands, for the chat stickers.

    uv run tools/stickers/avatars.py <folder> <avatar>-<seña>...    # tiburon-02 maniaca-06

`pnpm gen-stickers` runs it. They are the figures of the MVP's scenes (`tools/art/victories/`):
the portrait without the cards and the hands, cut above where they were, with the face of
`tools/art/cast/<avatar>.py`.
"""

# ruff: noqa: E501

import importlib
import re
import sys
import xml.etree.ElementTree as ET
from dataclasses import replace
from pathlib import Path

ART = Path(__file__).resolve().parents[1] / "art"
sys.path.insert(0, str(ART))

import tiburon  # noqa: E402
from cast.kit import Avatar  # noqa: E402
from draw_cast import draw  # noqa: E402
from victories.figure import BASES, Figure  # noqa: E402
from victories.figures import ALL  # noqa: E402
from victories.kit import flat  # noqa: E402
from victories.tiburon import tiburon as shark  # noqa: E402

SVG = "http://www.w3.org/2000/svg"
# How far under the chin it is cut, for each unit of the head's size.
SHOULDERS = 0.75


def without_the_hats_card(body: str) -> str:
    """Sombra has a card in the hat's band: the crown goes on where it was, in the base's inks."""
    ink, felt, dark = "#252727", "#4d504f", "#3c3e3d"
    side = "M696.4 182C706 205 712 238 723.5 268"  # of the crown, from over the card to the band
    patch = "".join(
        [
            flat(f"{side}L707 263L680 174Z", ink),
            flat("M636 176L640 162L656 162L666 249.6L627 240.6L611.5 238Z", felt),
            flat("M655.5 166.5C660 190 664.5 215 664.8 248.8L694.5 257.8L706.5 262.8C703 236 695 204 681.4 173Z", dark),
        ]
    )  # fmt: skip
    # What stuck out of the hat's side is cut away.
    keep = "M-9 -9H1033V1033H-9ZM696.4 182H770V268H723.5C712 238 706 205 696.4 182Z"
    clip = f'<clipPath id="crown"><path clip-rule="evenodd" d="{keep}"/></clipPath>'
    return f'{clip}<g clip-path="url(#crown)">{body}{patch}</g>'


def with_empty_hands(figure: Figure) -> str:
    """Its body, as `victories.figure.portrait` leaves it, and no card anywhere."""
    base = (BASES / f"{figure.id}.svg").read_text()
    area = re.search(r'<path id="face-area"[^>]*>', base)
    assert area
    body = base[base.index(">") + 1 : base.rindex("</svg>")].replace(area[0], "")
    body = re.sub(r'<path id="card(-edge)?"[^>]*>', "", body) + figure.patch()
    if figure.id == "sombra":
        body = without_the_hats_card(body)
    return f"{base[: base.index('>') + 1]}{area[0]}{body}</svg>"


def drawing(name: str, sena: str) -> tuple[str, Figure]:
    if name == "tiburon":
        whole = ET.fromstring(tiburon.svg(sena, full=True))  # noqa: S314 (our own drawing)
        for parent in list(whole.iter()):
            for el in list(parent):
                if el.get("id") in ("arms", "hands", "cards"):
                    parent.remove(el)
        ET.register_namespace("", SVG)
        return ET.tostring(whole, encoding="unicode"), shark()[0]
    figure = ALL[name]
    avatar: Avatar = importlib.import_module(f"cast.{name}").AVATAR
    return draw(replace(avatar, body=with_empty_hands(figure)), sena, full=True), figure


def main() -> None:
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    for which in sys.argv[2:]:
        name, sena = which.split("-")
        svg, figure = drawing(name, sena)
        head = re.search(r"<svg[^>]*>", svg)
        assert head
        # A square from the shoulders up, with room for the widest hat: what is empty is cut away
        # with the rest of the picture (stickers.mjs).
        (x, chin), size = figure.chin, figure.face[2]
        side = 5 * size
        box = f"{x - side / 2:.1f} {chin + SHOULDERS * size - side:.1f} {side:.1f} {side:.1f}"
        svg = svg.replace(
            head[0], f'<svg xmlns="{SVG}" viewBox="{box}" width="1000" height="1000">', 1
        )
        (out / f"{which}.svg").write_text(svg)


if __name__ == "__main__":
    main()
