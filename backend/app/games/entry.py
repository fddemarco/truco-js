"""What the app needs to know of a game: a `GameEntry`, the `ENTRY` of `app/games/<id>/entry.py`.

Nothing lists the games: `app/games/catalogue.py` finds the entries, and the API, the rooms, the
offline tables and the tests read them there. So a new game adds files of its own and edits none
that another one writes to (docs/adding-a-game.md). It runs in the browser too: no web or
database imports here, nor in an entry."""

from collections.abc import Callable, Sequence
from dataclasses import dataclass
from typing import TYPE_CHECKING, Any

from pydantic import BaseModel

from app.games.platform import GameError, TableGame, as_kind

if TYPE_CHECKING:
    from app.games.room_schemas import RoomBot


@dataclass(frozen=True)
class Sitter:
    """Who takes a place of the game: a person, or a bot as the host chose it."""

    name: str
    character: Any
    bot: "RoomBot | None" = None


def _alone(_: Any) -> bool:
    return False


@dataclass(frozen=True, kw_only=True)
class GameEntry:
    """A game whose seats are the usual ones (`kind`, `name`, `character`, `level`, `marker`).
    One with something else to it overrides the methods (truco, escoba)."""

    id: str  # its package's name, the `game` of its options and views, and its API path
    about: str  # what its section of the API docs says: what it is and what its moves are
    options: type[BaseModel]  # what a room is set to: `game` a Literal of the id
    create: type[BaseModel]  # the options and the `seats`
    seat: type[BaseModel]  # one of those seats
    play: type[BaseModel] | None  # a move
    view: type[BaseModel]  # the table as a seat sees it (another game's, if they share it)
    session: type[Any]  # the TableGame: `play(token, move)` answers its view
    config: Callable[[Any], Any]  # a create body's rules, as the engine takes them
    seats: Callable[[Any], Any]  # a create body's seats, as the session takes them
    places: Callable[[Any], int]  # how many play with these options
    teams: Callable[[Any], bool] = _alone  # two teams, on alternate places; else everyone alone
    party: bool = False  # it has Modo Fiesta
    client_bots: bool = False  # it has bots that play in the browser

    @property
    def path(self) -> str:
        """Its routes: `/api/<path>`, in `app/routers/<path>.py`."""
        return self.id

    def table(self, game_id: str, body: Any) -> TableGame[Any]:
        """The table a create request makes. What can't be played raises `GameError`, or
        `ValueError` from the engine."""
        extra = {"party": body.party.setup() if body.party else None} if self.party else {}
        return self.session(
            game_id,
            self.config(body),
            self.seats(body),
            speed=body.speed,
            assisted=body.assisted,
            **extra,
        )

    def body(self, options: Any, sitters: Sequence[Sitter]) -> BaseModel:
        """The create request of a room that starts. Client-side bots don't play Modo Fiesta:
        there they sit as the server's strongest level."""
        party = self.party and options.party is not None
        seats = []
        for s in sitters:
            seat: dict[str, Any] = {"kind": "human", "name": s.name, "character": s.character}
            if s.bot is not None:
                seat |= {"kind": s.bot.kind, "level": s.bot.level, "marker": s.bot.marker}
                if s.bot.kind == "client_bot":
                    if not self.client_bots:
                        raise GameError(f"{self.id} has no client-side bots")
                    if party:
                        seat |= {"kind": "bot", "level": "dificil"}
                    else:
                        seat["client_bot"] = s.bot.client_bot
            seats.append(self.seat(**seat))
        return self.create(**options.model_dump(exclude={"players"}), seats=seats)

    def move(self, game: TableGame[Any], token: str, move: Any) -> Any:
        """A move at one of its tables (another game's: `NotFound`); the view after it."""
        return as_kind(game, self.session).play(token, move)
