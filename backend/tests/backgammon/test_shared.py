"""The browser's own moves, for choosing a turn and for the lessons
(`frontend/src/lib/backgammon/rules.ts`), are the engine's: both agree with `turns.json`, the
moves that can come first on boards from whole partidas.

Written with `uv run python -m tests.backgammon.test_shared` after changing the rules."""

import json
import random
from pathlib import Path

from app.backgammon.board import CHECKERS, OFF, START, Position, legal, plays, to_play

SHARED = Path(__file__).parents[3] / "frontend/src/lib/backgammon/turns.json"
PARTIDAS = 4


def turns() -> list[str]:
    """`<mine> <theirs> <dice> <start>-<die> ...`: a side is its 26 counts, in hexadecimal."""
    rng = random.Random(9)
    out = []
    for _ in range(PARTIDAS):
        at = Position(START, START)
        while at.theirs[OFF] < CHECKERS:
            dice = (rng.randint(1, 6), rng.randint(1, 6))
            sides = ["".join(f"{n:x}" for n in checkers) for checkers in at]
            starts = [f"{m.start}-{m.die}" for m in legal(at, to_play(dice))]
            out.append(" ".join([*sides, "{}{}".format(*dice), *starts]))
            found = list(plays(at, to_play(dice)))
            at = (rng.choice(found) if found else at).turned()
    return out


def test_the_browser_moves_as_the_engine() -> None:
    """B3 to B5."""
    assert json.loads(SHARED.read_text())["turns"] == turns()


if __name__ == "__main__":
    SHARED.write_text(json.dumps({"turns": turns()}, indent=2) + "\n")
