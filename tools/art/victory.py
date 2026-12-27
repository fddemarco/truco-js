# /// script
# requires-python = ">=3.12"
# dependencies = ["svgelements>=1.9"]
# ///
"""Draw the MVP's victory scenes ($lib/victory): `frontend/static/victory/<character>.svg`.

    uv run tools/art/victory.py [character...]

Each file is a scene in three layers: what is behind (`data-layer="back"`), the avatar
(`"character"`) and what is before it (`"front"`). What is around is made of parts (`data-part`)
that the browser moves. The avatar is one drawing, its portrait without the cards and the hands,
made only of paths, and the browser bends it. The scene's units: x from its middle, y from 0 at the
top to 900 at the bottom.

The drawings are in `victories/`: a file for each character with what is around it, and the avatars
in `figures.py`. Flat inks with a black line, like the hub's matchbox labels. Never edit the SVGs by
hand.
"""

import importlib
import sys
from pathlib import Path

from victories.figure import figure, portrait
from victories.figures import ALL

OUT = Path(__file__).resolve().parents[2] / "frontend" / "static" / "victory"


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[1:] or ["tiburon", *ALL]:
        scene = importlib.import_module(f"victories.{name}")
        layers = scene.scenery()
        avatar = figure(ALL[name], portrait(ALL[name])) if name in ALL else figure(*scene.tiburon())
        drawing = "\n".join(
            [
                f'<g data-layer="back">\n{layers["back"]}\n</g>',
                avatar,
                f'<g data-layer="front">\n{layers["front"]}\n</g>',
            ]
        )
        file = OUT / f"{name}.svg"
        file.write_text(f'<svg xmlns="http://www.w3.org/2000/svg">\n{drawing}\n</svg>\n')
        print(f"{file.name}: {file.stat().st_size // 1024} kB")


if __name__ == "__main__":
    main()
