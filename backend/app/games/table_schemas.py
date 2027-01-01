"""The models every table game shares (the platform's, `app/games/platform.py`): which game,
joining a seat, the shared seat and table views and the events. Each game's schemas extend
them (truco: `app/games/schemas.py`, which also re-exports these, so pickled games that name
them there still load). Imports no game."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.games.characters import Character, Marker

READ = ConfigDict(json_schema_serialization_defaults_required=True)


# The id of the game a table plays: its package's name (app/games/catalogue.py has them all). It
# was an enum of them; games stored then still load, as the strings its members were.
GameKind = str

GameSpeed = Literal["normal", "fast", "instant"]


class JoinRequest(BaseModel):
    seat: int = Field(ge=0, le=5)
    name: str = Field("", max_length=40)
    character: Character | None = None  # kept if no other seat has it


class Joined(BaseModel):
    seat: int
    token: str


class TokenRequest(BaseModel):
    """A move's view options; the seat token goes in the X-Seat-Token header."""

    look: int | None = Field(None, ge=0, le=5)  # the seat the viewer's camera is on
    since: int | None = None  # the last step the client has (see GameView.steps)


class CardModel(BaseModel):
    number: int
    suit: str


class EventView(BaseModel):
    model_config = READ

    seat: int | None = None
    kind: str
    card: CardModel | None = None
    cards: list[CardModel] | None = None  # escoba: the cards a play lifted, or a deal's table
    source: str | None = None  # chinchón and conga robar: mazo or pozo
    number: int | None = None
    points: list[int] | None = None
    upheld: bool | None = None
    # envido canto: what quiero is worth if team 0 / team 1 wins it, then no quiero
    stakes: list[int] | None = None
    # envido result: each seat's envido (strict: real tantos; interactive: declared, None for
    # son buenas or not in it)
    tantos: list[int | None] | None = None
    words: list[str] | None = None  # palabras jugar: the words made, the main one first
    hand_kind: str | None = None  # reparto: redonda or pica_pica
    target: int | None = None  # the seat a move was aimed at
    team: int | None = None
    # flor_resuelta (truco with flor): `team`, `points`, and once compared the best one's `seat` and
    # `number`


class TableSeatView(BaseModel):
    """A seat as every table game shows it: who sits there and whether they are around."""

    model_config = READ

    seat: int
    name: str
    character: Character
    marker: Marker | None = None  # a bot's badge, worn over its picture
    kind: Literal["human", "bot"]
    joined: bool
    online: bool  # a bot, or a human seen in the last few seconds (a view or a move)
    # This player left and the table waits for them: when the game ends without them (epoch
    # ms, server clock). None while they are here.
    forfeit_at: int | None = None


# forfeit: a player gave up; away: a player left and didn't come back; host: the host ended it
EndReason = Literal["forfeit", "away", "host"]


class EndView(BaseModel):
    """A game that ended before its rules ended it."""

    model_config = READ

    reason: EndReason
    seat: int | None = None  # who forfeited or left
    # The seats that win by it; empty when the host ended the game, or when more than one
    # side was left playing.
    winners: list[int] = []


class TableView[S: TableSeatView](BaseModel):
    """What every table game's view has: the game, its version and clock, the seats, the
    score, whose turn it is, the table's next deal and the events. Each game's view adds its
    own fields (truco: `GameView`)."""

    model_config = READ

    id: str
    game: GameKind = "truco"  # which game's table this is
    version: int
    server_ms: int
    started: bool
    seats: list[S]
    score: list[int]  # by team, or by player in games without teams
    to_act: int | None = None
    can_deal: bool = False
    # Between hands: when the table deals by itself (epoch ms, server clock).
    deal_at: int | None = None
    # Before the start: when the game is dropped if its seats aren't all taken (epoch ms,
    # server clock). None once started, and for offline games.
    lobby_until: int | None = None
    ended: EndView | None = None  # set once the game ended before its rules ended it
    events: list[EventView] = []
    me: int | None = None  # the viewer's seat; None for a spectator
    step: int = -1  # the latest step
