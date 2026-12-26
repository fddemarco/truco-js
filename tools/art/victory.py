# /// script
# requires-python = ">=3.12"
# ///
"""Draw the MVP's victory scenes ($lib/victory): `frontend/static/victory/<character>.svg`.

    uv run tools/art/victory.py [character...]

Each file is a scene made of parts (`data-part`) that the browser moves, in four layers: what is
behind (`data-layer="back"`), the avatar (`"character"`), what is before it (`"front"`) and what
covers the whole window (`"over"`). The avatar is a puppet: the head and the clothes are those of
its portrait and the arms are loose, so they can take any pose. The scene's units: x from its
middle, y from 0 at the top to 900 at the bottom.

The drawings are in `victories/`: a file for each character with what is around it, the puppets in
`cast.py`. Flat inks with a black line, like the hub's matchbox labels. Never edit the SVGs by hand.
"""

import importlib
import sys
from dataclasses import replace
from pathlib import Path

from victories.cast import ALL
from victories.puppet import draw

OUT = Path(__file__).resolve().parents[2] / "frontend" / "static" / "victory"


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[1:] or ["tiburon", *ALL]:
        scene = importlib.import_module(f"victories.{name}")
        layers = scene.scenery()
        if name in ALL:
            layers["character"] = draw(replace(ALL[name], props=getattr(scene, "PROPS", {})))
        else:  # a puppet of its own
            layers["character"] = scene.puppet()
        drawing = "\n".join(
            f'<g data-layer="{layer}">\n{layers[layer]}\n</g>'
            for layer in ("back", "character", "front", "over")
        )
        file = OUT / f"{name}.svg"
        file.write_text(f'<svg xmlns="http://www.w3.org/2000/svg">\n{drawing}\n</svg>\n')
        print(f"{file.name}: {file.stat().st_size // 1024} kB")


if __name__ == "__main__":
    main()
