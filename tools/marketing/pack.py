# /// script
# requires-python = ">=3.12"
# dependencies = ["pillow"]
# ///
"""What to hand over, once the pieces are made: a sheet for each group of them, to see them all at
a glance (`overview-*.jpg`), and `ignitro-marketing.zip` with every piece.

    uv run tools/marketing/pack.py
"""

from pathlib import Path
from zipfile import ZIP_STORED, ZipFile

from PIL import Image

OUT = Path(__file__).parents[2] / "data/marketing"
GAP = 16
# Each sheet: its pieces, how many in a row, and how high each one is.
SHEETS = {
    "google-play": ("google-play/es/screenshot-*.png", 8, 540),
    "social": ("social/post-*.png", 4, 675),
    "avatars": ("social/avatars/*.png", 5, 675),
    "story-mode": ("story-mode/*.png", 5, 675),
}


def sheet(name: str, pieces: str, columns: int, high: int) -> None:
    images = [Image.open(file).convert("RGB") for file in sorted(OUT.glob(pieces))]
    if not images:
        return
    images = [im.resize((round(im.width * high / im.height), high)) for im in images]
    wide = max(im.width for im in images)
    rows = -(-len(images) // columns)
    across = min(columns, len(images))
    size = (across * (wide + GAP) + GAP, rows * (high + GAP) + GAP)
    page = Image.new("RGB", size, "white")
    for i, im in enumerate(images):
        x = GAP + (i % columns) * (wide + GAP) + (wide - im.width) // 2
        page.paste(im, (x, GAP + (i // columns) * (high + GAP)))
    page.save(OUT / f"overview-{name}.jpg", quality=90)
    print(f"overview-{name}.jpg")


for name, (pieces, columns, high) in SHEETS.items():
    sheet(name, pieces, columns, high)

files = [OUT / "ignitro-video.mp4"]
for folder in ("google-play", "social", "story-mode"):
    files += sorted((OUT / folder).rglob("*.*"))
# Images and videos are compressed already.
with ZipFile(OUT / "ignitro-marketing.zip", "w", ZIP_STORED) as pack:
    for file in files:
        if file.exists():
            pack.write(file, Path("ignitro-marketing") / file.relative_to(OUT))
    print(f"ignitro-marketing.zip, {len(pack.namelist())} files")
