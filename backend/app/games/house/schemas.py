"""Steal the house's API models: creating a table, a move and the table as a seat sees it. They
extend the platform's (`app/games/table_schemas.py`)."""

from typing import Literal

from pydantic import BaseModel, Field

from app.games.characters import Character, Marker
from app.games.table_schemas import (
    READ,
    CardModel,
    EventView,
    GameSpeed,
    TableSeatView,
    TableView,
)
from app.house.bots import HouseLevel
from app.house.game import MAX_PLAYERS, MIN_PLAYERS, MoveKind


class HouseSeatSetup(BaseModel):
    kind: Literal["human", "bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    level: HouseLevel = HouseLevel.NORMAL  # a bot's
    marker: Marker | None = None  # a bot's badge


class HouseOptions(BaseModel):
    """How a steal the house table plays, whoever sits at it."""

    game: Literal["house"] = "house"
    target: Literal[1, 2, 3] = 1  # the hands someone has to win
    # The wait after a hand before the next deal: normal, fast (half) or instant.
    speed: GameSpeed = "normal"
    # Assisted: each human seat's view carries a `hint`, the move a hard bot would make.
    assisted: bool = False


class HouseRoomOptions(HouseOptions):
    """What a room is set to: its seats come from who is in it."""

    players: int = Field(2, ge=2, le=4)


class HouseCreate(HouseOptions):
    # one per player
    seats: list[HouseSeatSetup] = Field(min_length=MIN_PLAYERS, max_length=MAX_PLAYERS)


class HouseCardIn(BaseModel):
    number: int = Field(ge=1, le=12)
    suit: Literal["sword", "club", "coin", "cup"]


class HousePlay(BaseModel):
    """Play `card`: `take` takes the table's cards of its number, `steal` the house of
    the seat `target`, `add` puts it on your own house and `discard` leaves it on the
    table. The legal moves are the view's `moves`."""

    kind: MoveKind
    card: HouseCardIn
    target: int | None = Field(None, ge=0, lt=MAX_PLAYERS)  # steal: whose house
    since: int | None = None  # the last step the client has (see HouseView.steps)


class HouseMoveView(BaseModel):
    model_config = READ

    kind: MoveKind
    card: CardModel
    target: int | None = None


class HouseSeatView(TableSeatView):
    cards: int  # how many cards the seat holds
    house: int  # how many cards its house has
    top: CardModel | None = None  # the house's card in sight


class HouseResultView(BaseModel):
    """How the last hand ended."""

    model_config = READ

    cards: list[int]  # the cards of each seat's house
    winner: int | None  # the seat that won it; None: a tie for the most, nobody does


class HouseStepView(BaseModel):
    """One move (a play or a deal) and what it set off, with the table right after it."""

    model_config = READ

    index: int
    seat: int | None = None  # who played; None for a deal
    events: list[EventView]
    view: "HouseView"


class HouseView(TableView[HouseSeatView]):
    """The steal the house table as one seat (or a spectator) sees it. `score` is the hands each
    seat has won. Events: `deal` (`seat` the dealer, `cards` the table's first four),
    `take` (`card` played, `cards` taken), `steal` (the house of `target`, `number`
    cards), `add`, `discard`, `rest` (the last taker got `cards`), `hand_end` (`points`:
    each house's cards, `team`: the seat that won the hand, if any) and `result`
    (`points`: the final score, `team` the winner)."""

    game: str = "house"
    target: int
    hand_number: int  # 0 before the first deal
    dealer: int | None = None
    table: list[CardModel] = []
    my_cards: list[CardModel] = []
    stock: int = 0  # cards left to deal
    last_taker: int | None = None  # who gets what is left on the table at the end
    moves: list[HouseMoveView] = []  # the viewer's legal moves, on their turn
    assisted: bool = False  # the match gives hints
    hint: HouseMoveView | None = None  # assisted: a hard bot's move, on their turn
    last_hand: HouseResultView | None = None
    winner: int | None = None  # the seat that won the match
    finished: bool = False
    # The steps after the request's `since` (on arrival: the hand's since the viewer's last
    # move, played from `base`, the table before them).
    steps: list[HouseStepView] = []
    base: "HouseView | None" = None
