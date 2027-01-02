"""The rules the browser works its lessons out with (`frontend/src/lib/checkers/rules.ts`) are the
engine's: both agree on what may be moved in every position of `positions.json`."""

import json
from pathlib import Path

import pytest

from app.checkers.board import BLACK, WHITE, lawful
from tests.checkers.test_game import paths, put

SHARED = Path(__file__).parents[3] / "frontend/src/lib/checkers/positions.json"
POSITIONS = json.loads(SHARED.read_text())


@pytest.mark.parametrize("position", POSITIONS, ids=lambda p: p["about"])
def test_the_browser_knows_the_same_moves(position):
    side = {"white": WHITE, "black": BLACK}[position["side"]]
    assert paths(lawful(put(**position["pieces"]), side)) == set(position["moves"])
