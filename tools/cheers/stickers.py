# /// script
# requires-python = ">=3.12"
# dependencies = ["pillow>=11", "numpy>=2"]
# ///
"""Cut the painted words over the table ($lib/cheers) out of their green background.

    uv run tools/cheers/stickers.py <folder with fire.png, hot.jpg...>

Each picture (docs/art-prompts.md, Part 6) becomes `frontend/static/cheers/<word>.webp`,
trimmed to the sticker, and its size goes in `frontend/src/lib/cheers/stickers.json`.
"""

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "frontend" / "static" / "cheers"
SIZES = ROOT / "frontend" / "src" / "lib" / "cheers" / "stickers.json"
# Twice the widest a word is shown on a phone, and about as much as on a computer.
WIDTH = 800


def cut(picture: Image.Image) -> Image.Image:
    """Everything green goes, the shadow painted on it too: a dark green is still green."""
    rgb = np.asarray(picture.convert("RGB")).astype(np.float32)
    red, green, blue = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    other = np.maximum(red, blue)
    # How much of a pixel is background: all of it, or a part along the sticker's edge.
    share = np.clip((green - other) / np.maximum(green, 1) * 1.15 - 0.08, 0, 1)
    alpha = np.clip((1 - share) * 1.25 - 0.25, 0, 1)
    # What is left of the green along the edge.
    rgb[..., 1] = np.where(share > 0, np.minimum(green, other), green)
    cut = np.dstack([rgb, alpha * 255]).round().astype(np.uint8)
    image = Image.fromarray(cut, "RGBA")
    return image.crop(image.getchannel("A").point(lambda a: 255 * (a > 24)).getbbox())


def main() -> None:
    parser = argparse.ArgumentParser(description=(__doc__ or "").split("\n")[0])
    parser.add_argument("folder", type=Path)
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    sizes = json.loads(SIZES.read_text()) if SIZES.exists() else {}
    for file in sorted(f for f in args.folder.iterdir() if f.suffix in (".png", ".jpg", ".jpeg")):
        image = cut(Image.open(file))
        image = image.resize((WIDTH, round(WIDTH * image.height / image.width)), Image.LANCZOS)
        out = OUT / f"{file.stem}.webp"
        image.save(out, quality=80, method=6)
        sizes[file.stem] = [image.width, image.height]
        print(f"{out.name}: {image.width}x{image.height}, {out.stat().st_size // 1024} kB")
    SIZES.write_text(json.dumps(dict(sorted(sizes.items())), indent=2) + "\n")


if __name__ == "__main__":
    main()
