# /// script
# requires-python = ">=3.12"
# dependencies = ["fonttools[woff]>=4.60"]
# ///
"""The characters painted on the mahjong tiles, as SVG outlines.

The tiles (`frontend/scripts/mahjong-tiles.mjs`) carry Chinese characters. Few devices have the
same font for them, and an SVG used as an image can't load one, so their outlines are taken once
from Noto Serif TC Black (SIL Open Font License 1.1, which allows using the outlines in artwork)
and committed as `frontend/scripts/mahjong-glyphs.json`. Run this again only to change them:

    curl -s https://registry.npmjs.org/@fontsource/noto-serif-tc/-/noto-serif-tc-5.3.2.tgz | tar xz
    uv run tools/art/mahjong_glyphs.py package/files

Each outline is centred on the origin, in units of a 100 by 100 em.
"""

import argparse
import json
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

CHARACTERS = "一二三四五六七八九萬東南西北中發梅蘭菊竹春夏秋冬123456789ESOWN"
OUT = Path(__file__).parents[2] / "frontend" / "scripts" / "mahjong-glyphs.json"


def outline(font: TTFont, char: str) -> str:
    """The character's outline, centred, y down."""
    glyphs = font.getGlyphSet()
    name = font.getBestCmap()[ord(char)]
    bounds = BoundsPen(glyphs)
    glyphs[name].draw(bounds)
    x0, y0, x1, y1 = bounds.bounds
    scale = 100 / font["head"].unitsPerEm
    pen = SVGPathPen(glyphs, ntos=lambda v: f"{v:.1f}".removesuffix(".0"))
    move = (scale, 0, 0, -scale, -scale * (x0 + x1) / 2, scale * (y0 + y1) / 2)
    glyphs[name].draw(TransformPen(pen, move))
    return pen.getCommands()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fonts", type=Path, help="the folder with the font's woff2 files")
    parser.add_argument("--weight", default="900")
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    found: dict[str, str] = {}
    # The web font is cut in many files by the characters each one holds.
    for path in sorted(args.fonts.glob(f"*-{args.weight}-normal.woff2")):
        font = TTFont(path)
        for char in CHARACTERS:
            if char not in found and ord(char) in font.getBestCmap():
                found[char] = outline(font, char)
    missing = [c for c in CHARACTERS if c not in found]
    if missing:
        raise SystemExit(f"not in the font: {' '.join(missing)}")
    ordered = {c: found[c] for c in CHARACTERS}
    args.out.write_text(json.dumps(ordered, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main()
