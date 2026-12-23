"""What a room asks of the game it is set to (app/games/room.py): its `GameEntry`
(app/games/entry.py), whether it can be played like this, and the table it becomes."""

from collections.abc import Sequence
from typing import Any

from app.games.catalogue import GAMES
from app.games.entry import GameEntry, Sitter
from app.games.platform import GameError, TableGame
from app.games.room_schemas import RoomBot, RoomOptions


def rules(options: RoomOptions) -> GameEntry:
    return GAMES[options.game]


def check(options: RoomOptions, bot: RoomBot | None = None) -> None:
    """Refuse options, or a bot, the game can't be played with, before it starts: whatever a
    table made with them would refuse. Raises `GameError`."""
    people = [Sitter("", None)] * (rules(options).places(options) - (bot is not None))
    try:
        table("", options, [*people, *([Sitter("", None, bot)] if bot else [])])
    except ValueError as e:
        raise GameError(str(e)) from e


def table(game_id: str, options: RoomOptions, sitters: Sequence[Sitter]) -> TableGame[Any]:
    entry = rules(options)
    return entry.table(game_id, entry.body(options, sitters))
