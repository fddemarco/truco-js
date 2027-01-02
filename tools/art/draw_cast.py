# /// script
# requires-python = ">=3.12"
# ///
"""Draw the avatars that wear a traced body and a drawn face: base, portrait and signals, in SVG.

    uv run tools/art/draw_cast.py [character...]

The hair, hats, clothes and hands of the ten first ones are in `assets/bases/<character>.svg` (vectors, with
no face and a `face-area` that says where the skin of the face is). The faces are here, in
`cast/<character>.py`, built from `cast/kit.py`. The drawings go to `assets/avatars/<character>/`,
from where `pnpm import-art` makes the images of the app. Shark has a script of his own.
"""

# The SVG markup reads better in one line.
# ruff: noqa: E501

import importlib
import re
import sys
from pathlib import Path

from cast.kit import Avatar

ROOT = Path(__file__).resolve().parents[2]
CAST = sorted(
    p.stem
    for p in (ROOT / "tools/art/cast").glob("*.py")
    if p.stem not in ("kit", "wardrobe", "outfits", "__init__")
)
SIGNALS = ("01", "02", "03", "04", "05", "06", "07", "12")
FACE_AREA = re.compile(r'<path id="face-area"[^>]* d="([^"]+)"/>')


def draw(avatar: Avatar, signal: str | None, full: bool) -> str:
    body = avatar.body or (ROOT / "assets/bases" / f"{avatar.id}.svg").read_text()
    area = FACE_AREA.search(body)
    box = re.search(r'viewBox="([^"]+)"', body)
    assert area and box
    x, y, side = avatar.frame
    parts = {**avatar.rest, **(avatar.signals[signal] if signal else {})}
    under = [part for name, part in parts.items() if part and name not in avatar.over]
    over = [part for name, part in parts.items() if part and name in avatar.over]
    inner = body[body.index(">") + 1 : body.rindex("</svg>")].replace(area[0], "").strip()
    return "\n".join(
        [
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box[1] if full else f"{x:g} {y:g} {side:g} {side:g}"}">',
            f"<title>{avatar.name}</title>",
            f'<clipPath id="face-area"><path d="{area[1]}"/></clipPath>',
            f'<g id="body">\n{inner}\n</g>',
            '<g id="face">',
            '<g clip-path="url(#face-area)">',
            *under,
            "</g>",
            *over,
            "</g>",
            "</svg>",
            "",
        ]
    )


def main() -> None:
    for name in sys.argv[1:] or CAST:
        module = importlib.import_module(f"cast.{name}")
        avatars: list[Avatar] = getattr(module, "AVATARS", None) or [module.AVATAR]
        for avatar in avatars:
            out = ROOT / "assets/avatars" / avatar.id
            out.mkdir(parents=True, exist_ok=True)
            (out / "base.svg").write_text(draw(avatar, None, False))
            (out / "portrait.svg").write_text(draw(avatar, None, True))
            for signal in SIGNALS:
                (out / f"signal_{signal}.svg").write_text(draw(avatar, signal, False))
            print(avatar.id)


if __name__ == "__main__":
    main()
