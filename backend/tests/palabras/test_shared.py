"""The table's own copy of the board and the tiles is the engine's: the browser counts a word
while it is being put down, and the server counts it for real."""

import json
from pathlib import Path

from app.palabras.board import FULL_RACK, SQUARES
from app.palabras.tiles import COMODIN, RACK, TILES

SHARED = Path(__file__).parents[3] / "frontend/src/lib/palabras/tiles.json"


def test_the_browser_has_the_engines_board_and_tiles() -> None:
    shared = json.loads(SHARED.read_text())
    assert shared["squares"] == SQUARES
    assert shared["rack"] == RACK
    assert shared["fullRack"] == FULL_RACK
    assert set(shared["tiles"]) == {lengua.value for lengua in TILES}
    for lengua, tiles in TILES.items():
        mine = shared["tiles"][lengua.value]
        assert {k: tuple(v) for k, v in mine.items()} == {
            letter: (tiles.counts[letter], tiles.values[letter])
            for letter in tiles.counts
            if letter != COMODIN
        }
        assert shared["comodines"] == tiles.counts[COMODIN]
