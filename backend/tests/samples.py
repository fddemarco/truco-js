"""What the tests of every game need to play each one: the `SAMPLE` of `tests/<id>/sample.py`.
A new game adds its own there, and its name to no shared test (docs/adding-a-game.md)."""

from dataclasses import dataclass, field
from importlib import import_module
from typing import Any

from app.games.catalogue import GAMES


@dataclass(frozen=True)
class RoomSample:
    """A room set to `options` (the game's own, without `game`) seats `places`."""

    options: dict[str, Any]
    places: int
    teams: bool = False


@dataclass(frozen=True, kw_only=True)
class Sample:
    rooms: list[RoomSample]
    # What a player's view has something in once the first hand is dealt.
    dealt: str = "my_cards"
    # The options of a table for people only, and how many. Two is one against one: when one
    # gives the game up, the other wins it.
    table: dict[str, Any] = field(default_factory=dict)
    people: int = 2
    # Any valid body for `/play`: the test of a finished game sends it.
    move: dict[str, Any]
    # What each player does before their first turn, if the game has something (a fleet to place).
    before: dict[str, Any] | None = None


# Truco has its own tests: its rooms, its moves and its endings are the richest.
SAMPLES: dict[str, Sample] = {
    game: import_module(f"tests.{game}.sample").SAMPLE for game in GAMES if game != "truco"
}
