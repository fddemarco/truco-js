# /// script
# requires-python = ">=3.12"
# dependencies = ["svgelements>=1.9", "pillow>=11"]
# ///
"""Draw the story's comics, panel by panel, into `assets/work/comics/<comic>/`, and write where each
one goes on its page into `frontend/src/lib/story/comics/layout.json`.

    uv run tools/art/comic.py [comic...]

Then `cd frontend && pnpm import-art --only comics`. The drawings are `comics/<comic>.py`, with the
game's own characters (`comics/people.py`). What they say isn't here: it is text of the app, over
the drawing. A panel with the hero is drawn twice, for Novato and for Novata.
"""

import importlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LAYOUT = ROOT / "frontend/src/lib/story/comics/layout.json"
COMICS = sorted(
    p.stem
    for p in (ROOT / "tools/art/comics").glob("*.py")
    if p.stem not in ("kit", "people", "puppet", "places", "faces", "__init__")
)


def main() -> None:
    LAYOUT.parent.mkdir(parents=True, exist_ok=True)
    layout = json.loads(LAYOUT.read_text()) if LAYOUT.exists() else {}
    for name in sys.argv[1:] or COMICS:
        out = ROOT / "assets/work/comics" / name
        out.mkdir(parents=True, exist_ok=True)
        pages = importlib.import_module(f"comics.{name}").PAGES
        layout[name] = [
            [{"id": p.id, "box": p.box, "hero": p.hero} for p in page] for page in pages
        ]
        for page in pages:
            for panel in page:
                for hero in ("novato", "novata") if panel.hero else ("",):
                    file = out / f"{panel.id}{'-' + hero if hero else ''}.svg"
                    file.write_text(panel.svg(hero))
        print(name)
    text = json.dumps(dict(sorted(layout.items())), indent=2)
    boxes = re.sub(r"\[\s+([\d.,\s]+?)\s+\]", lambda m: f"[{' '.join(m[1].split())}]", text)
    LAYOUT.write_text(boxes + "\n")


if __name__ == "__main__":
    main()
