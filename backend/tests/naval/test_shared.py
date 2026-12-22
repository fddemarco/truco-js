"""The fleets the browser places ships with are the engine's."""

import json
from pathlib import Path

from app.naval.board import FLEETS, LENGTH, SIDE

SHARED = Path(__file__).parents[3] / "frontend/src/lib/naval/fleets.json"


def test_the_browser_has_the_engines_ships() -> None:
    """N1, N2.1."""
    assert json.loads(SHARED.read_text()) == {
        "side": SIDE,
        "lengths": {kind.value: length for kind, length in LENGTH.items()},
        "fleets": {
            fleet.value: [kind.value for kind in kinds] for fleet, kinds in FLEETS.items()
        },
    }
