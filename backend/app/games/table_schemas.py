"""The models every table game shares (the platform's, `app/games/platform.py`): which game,
joining a seat, the shared seat and table views and the events. Each game's schemas extend
them (truco: `app/games/schemas.py`, which also re-exports these, so pickled games that name
them there still load). Imports no game."""

from enum import StrEnum
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.games.characters import Character, Marker

READ = ConfigDict(json_schema_serialization_defaults_required=True)


class GameKind(StrEnum):
    """The game a table plays. The games hub lists the ones to come (chancho va)."""

    TRUCO = "truco"
    ESCOBA = "escoba"  # escoba de 15
    CHINCHON = "chinchon"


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
    # Modo Fiesta, what the viewer should notice about this card: "oculta" (face down: number 0,
    # suit ""), "falsa" (your carta falsa: `shown_as` is the face the table sees),
    # "desenmascarada", or the power that touched your card ("robo", "cambio", "comodin",
    # "barajar", "pase", "pasala", "ancho", "espia": a rival saw it).
    effect: str | None = None
    shown_as: "CardModel | None" = None


class EventView(BaseModel):
    model_config = READ

    seat: int | None = None
    kind: str
    card: CardModel | None = None
    cards: list[CardModel] | None = None  # escoba: the cards a play lifted, or a deal's table
    source: str | None = None  # chinchón robar: mazo or pozo
    number: int | None = None
    points: list[int] | None = None
    upheld: bool | None = None
    # envido canto: what quiero is worth if team 0 / team 1 wins it, then no quiero
    stakes: list[int] | None = None
    # envido result: each seat's envido (strict: real tantos; interactive: declared, None for
    # son buenas or not in it)
    tantos: list[int | None] | None = None
    hand_kind: str | None = None  # reparto: redonda or pica_pica
    # Modo Fiesta: modificador (a reveal: `points` is the score after it), usar_poder (who, which
    # and at whom; what it moved is private) and carta_trucha (a fake card played: `card` is real)
    power: str | None = None
    target: int | None = None
    team: int | None = None  # modificador: the team that received it (None: the table or both)
    # also flor (`team`, `points`, `number`: the best flor), desafio (`seat` challenged `target`,
    # `upheld`, `points`: the sanction) and carta_oculta (a face-down card turned up: `card`)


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


class TableView[S: TableSeatView](BaseModel):
    """What every table game's view has: the game, its version and clock, the seats, the
    score, whose turn it is, the table's next deal and the events. Each game's view adds its
    own fields (truco: `GameView`)."""

    model_config = READ

    id: str
    game: GameKind = GameKind.TRUCO  # which game's table this is
    version: int
    server_ms: int
    started: bool
    seats: list[S]
    score: list[int]  # by team, or by player in games without teams
    to_act: int | None = None
    can_deal: bool = False
    # Between hands: when the table deals by itself (epoch ms, server clock).
    deal_at: int | None = None
    events: list[EventView] = []
    me: int | None = None  # the viewer's seat; None for a spectator
    step: int = -1  # the latest step
