"""Turning a create request of any game into its table, for everywhere one is made: the API's
create routes, a room when it starts (app/games/room_games.py) and the browser's offline games
(app/games/local.py, so no web or database imports). What can't be played raises `GameError`,
or `ValueError` from the engine."""

from typing import Any

from pydantic import BaseModel

from app.games.catalogue import GAMES
from app.games.platform import TableGame
from app.games.schemas import GameCreated


def table(game_id: str, body: BaseModel) -> TableGame[Any]:
    """`body` is a game's create model (`GameEntry.create`)."""
    [entry] = [entry for entry in GAMES.values() if entry.create is type(body)]
    return entry.table(game_id, body)


def created(game: TableGame[Any]) -> GameCreated:
    """The answer to a create request."""
    tokens = {i: s.token for i, s in enumerate(game.seats) if s.client_bot and s.token}
    return GameCreated(id=game.id, host_token=game.host_token, bot_tokens=tokens)
