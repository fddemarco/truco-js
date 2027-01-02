"""The table's own copy of the board and the tiles is the engine's: the browser counts a word
while it is being put down, and the server counts it for real."""

import json
from pathlib import Path

from app.wordboard.board import FULL_RACK, SQUARES
from app.wordboard.tiles import JOKER, RACK, TILES

SHARED = Path(__file__).parents[3] / "frontend/src/lib/wordboard/tiles.json"


def test_the_browser_has_the_engines_board_and_tiles() -> None:
    shared = json.loads(SHARED.read_text())
    assert shared["squares"] == SQUARES
    assert shared["rack"] == RACK
    assert shared["fullRack"] == FULL_RACK
    assert set(shared["tiles"]) == {language.value for language in TILES}
    for language, tiles in TILES.items():
        mine = shared["tiles"][language.value]
        assert {k: tuple(v) for k, v in mine.items()} == {
            letter: (tiles.counts[letter], tiles.values[letter])
            for letter in tiles.counts
            if letter != JOKER
        }
        assert shared["jokers"] == tiles.counts[JOKER]
