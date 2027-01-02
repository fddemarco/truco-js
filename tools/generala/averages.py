"""Work out what every generala sheet is still going to score, played as well as it can be, and
write it to `backend/app/generala/averages.py` for the `hard` bot (some seconds).

    cd backend && uv run python ../tools/generala/averages.py [--check]

From a sheet with every box used (worth 0) back to the empty one: the average of a sheet is
that of its next turn, played with the exact odds of `app/generala/odds.py`, plus the average
of the sheet that turn leaves.
"""

import base64
import sys
from array import array
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))

from app.generala.odds import all_rolls, before_last, best_keep, keeping  # noqa: E402
from app.generala.sheet import ROLLS  # noqa: E402
from app.generala.strategy import STATES, open_boxes, state, writer  # noqa: E402

OUT = Path(__file__).resolve().parents[2] / "backend" / "app" / "generala" / "averages.py"
HEADER = '''"""What each sheet is still going to score, on average, played as well as it can be, by
its number (`strategy.state`), in hundredths of a point. Written by `tools/generala/averages.py`.
"""

import base64
from array import array

AVERAGES = array("H", base64.b64decode(
'''


def averages() -> list[float]:
    known = [0.0] * STATES
    order = sorted(range(STATES), key=lambda n: len(open_boxes(n)[1]))
    for number in order:
        sheet, free = open_boxes(number)
        if not free:
            continue
        double = number >> 9 < 3

        def later(box, scored, sheet=sheet, double=double):
            return known[state({**sheet, box: scored}, double)]

        kept = before_last(writer(sheet, free, later), ROLLS - 1)
        served = writer(sheet, free, later, served=True)
        first = {r: max(served(r), kept[best_keep(r, kept)]) for r in all_rolls()}
        known[number] = keeping(first)[()]
    return known


def main() -> None:
    table = array("H", [round(100 * x) for x in averages()])
    if sys.byteorder == "big":
        table.byteswap()
    text = base64.b64encode(table.tobytes()).decode()
    lines = [f'    "{text[i : i + 90]}"\n' for i in range(0, len(text), 90)]
    out = HEADER + "".join(lines) + "))\n"
    if "--check" in sys.argv:
        from app.generala.averages import AVERAGES

        sys.exit(0 if table == AVERAGES else "averages.py is out of date")
    OUT.write_text(out)
    print(f"{OUT}: {STATES} sheets, an empty one averages {table[511] / 100}", file=sys.stderr)


if __name__ == "__main__":
    main()
