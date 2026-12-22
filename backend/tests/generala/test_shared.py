"""The browser's own count of the dice, for the lessons (`frontend/src/lib/generala/rules.ts`),
is the engine's: both agree with `made.json`, every roll that makes a game and which."""

import json
from pathlib import Path

from app.generala.odds import all_rolls
from app.generala.sheet import SERVED, WORTH, Box, points

SHARED = Path(__file__).parents[3] / "frontend/src/lib/generala/made.json"


def test_the_browser_counts_as_the_engine() -> None:
    """G4, G5.1."""
    sheet = {Box.GENERALA: 50}
    made = {
        "".join(map(str, roll)): boxes
        for roll in all_rolls()
        if (boxes := [box.value for box in WORTH if points(box, roll, False, sheet)])
    }
    shared = json.loads(SHARED.read_text())
    assert shared["made"] == made
    assert shared["worth"] == {box.value: worth for box, worth in WORTH.items()}
    assert shared["served"] == SERVED
