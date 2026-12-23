"""Casita robada's API models: creating a table, a move and the table as a seat sees it. They
extend the platform's (`app/games/table_schemas.py`)."""

from typing import Literal

from pydantic import BaseModel, Field

from app.casita.bots import CasitaLevel
from app.casita.game import MAX_PLAYERS, MIN_PLAYERS, MoveKind
from app.games.characters import Character, Marker
from app.games.table_schemas import (
    READ,
    CardModel,
    EventView,
    GameSpeed,
    TableSeatView,
    TableView,
)


class CasitaSeatSetup(BaseModel):
    kind: Literal["human", "bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    level: CasitaLevel = CasitaLevel.NORMAL  # a bot's
    marker: Marker | None = None  # a bot's badge


class CasitaOptions(BaseModel):
    """How a casita robada table plays, whoever sits at it."""

    game: Literal["casita"] = "casita"
    target: Literal[1, 2, 3] = 1  # the hands someone has to win
    # The wait after a hand before the next deal: normal, fast (half) or instant.
    speed: GameSpeed = "normal"
    # Assisted: each human seat's view carries a `hint`, the move a dificil bot would make.
    assisted: bool = False


class CasitaRoomOptions(CasitaOptions):
    """What a room is set to: its seats come from who is in it."""

    players: int = Field(2, ge=2, le=4)


class CasitaCreate(CasitaOptions):
    # one per player
    seats: list[CasitaSeatSetup] = Field(min_length=MIN_PLAYERS, max_length=MAX_PLAYERS)


class CasitaCardIn(BaseModel):
    number: int = Field(ge=1, le=12)
    suit: Literal["espada", "basto", "oro", "copa"]


class CasitaPlay(BaseModel):
    """Play `card`: `levantar` takes the table's cards of its number, `robar` the casita of
    the seat `target`, `agregar` puts it on your own casita and `tirar` leaves it on the
    table. The legal moves are the view's `moves`."""

    kind: MoveKind
    card: CasitaCardIn
    target: int | None = Field(None, ge=0, lt=MAX_PLAYERS)  # robar: whose casita
    since: int | None = None  # the last step the client has (see CasitaView.steps)


class CasitaMoveView(BaseModel):
    model_config = READ

    kind: MoveKind
    card: CardModel
    target: int | None = None


class CasitaSeatView(TableSeatView):
    cards: int  # how many cards the seat holds
    casita: int  # how many cards its casita has
    top: CardModel | None = None  # the casita's card in sight


class CasitaResultView(BaseModel):
    """How the last hand ended."""

    model_config = READ

    cards: list[int]  # the cards of each seat's casita
    winner: int | None  # the seat that won it; None: a tie for the most, nobody does


class CasitaStepView(BaseModel):
    """One move (a play or a deal) and what it set off, with the table right after it."""

    model_config = READ

    index: int
    seat: int | None = None  # who played; None for a deal
    events: list[EventView]
    view: "CasitaView"


class CasitaView(TableView[CasitaSeatView]):
    """The casita robada table as one seat (or a spectator) sees it. `score` is the hands each
    seat has won. Events: `reparto` (`seat` the dealer, `cards` the table's first four),
    `levantar` (`card` played, `cards` taken), `robar` (the casita of `target`, `number`
    cards), `agregar`, `tirar`, `resto` (the last taker got `cards`), `fin_mano` (`points`:
    each casita's cards, `team`: the seat that won the hand, if any) and `resultado`
    (`points`: the final score, `team` the winner)."""

    game: str = "casita"
    target: int
    hand_number: int  # 0 before the first deal
    dealer: int | None = None
    table: list[CardModel] = []
    my_cards: list[CardModel] = []
    stock: int = 0  # cards left to deal
    last_taker: int | None = None  # who gets what is left on the table at the end
    moves: list[CasitaMoveView] = []  # the viewer's legal moves, on their turn
    assisted: bool = False  # the partida gives hints
    hint: CasitaMoveView | None = None  # assisted: a dificil bot's move, on their turn
    last_hand: CasitaResultView | None = None
    winner: int | None = None  # the seat that won the partida
    finished: bool = False
    # The steps after the request's `since` (on arrival: the hand's since the viewer's last
    # move, played from `base`, the table before them).
    steps: list[CasitaStepView] = []
    base: "CasitaView | None" = None
