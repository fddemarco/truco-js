"""Registers truco (`app/games/entry.py`). It was here before there were others, so its table is
`app/games/session.py`, its models `app/games/schemas.py`, and its routes are the shared ones of
`/api/games`: it has no `play`, but `act` and the señas."""

from collections.abc import Sequence
from typing import Any

from app.games import setup
from app.games.entry import GameEntry, Sitter
from app.games.schemas import GameCreate, GameOptions, GameView, SeatSetup
from app.games.session import GameSession
from app.truco.config import PLAYERS


class TrucoEntry(GameEntry):
    @property
    def path(self) -> str:
        return "games"

    def table(self, game_id: str, body: GameCreate) -> GameSession:
        return GameSession(
            game_id,
            setup.config(body),
            setup.seats(body),
            team_names=setup.team_names(body),
            speed=body.speed,
            deals=setup.deals(body),
        )

    def body(self, options: GameOptions, sitters: Sequence[Sitter]) -> GameCreate:
        seats = [
            SeatSetup(
                kind=s.bot.kind if s.bot else "human",
                name=s.name,
                character=s.character,
                bot_preset=s.bot.bot_preset if s.bot else None,
                client_bot=s.bot.client_bot if s.bot else None,
                marker=s.bot.marker if s.bot else None,
            )
            for s in sitters
        ]
        return GameCreate(**options.model_dump(), seats=seats)

    def move(self, game: Any, token: str, move: Any) -> Any:
        raise NotImplementedError("truco's moves are `act`")


ENTRY = TrucoEntry(
    id="truco",
    about="",  # the shared `games` section says it
    options=GameOptions,
    create=GameCreate,
    seat=SeatSetup,
    play=None,
    view=GameView,
    session=GameSession,
    config=setup.config,
    seats=setup.seats,
    places=lambda o: PLAYERS.get(o.format, 6),
    teams=lambda o: True,
    party=True,
    client_bots=True,
)
