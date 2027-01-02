"""Pig's API models: creating a table, a move and the table as a seat sees it. They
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
from app.pig.bots import PigLevel


class PigSeatSetup(BaseModel):
    kind: Literal["human", "bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    level: PigLevel = PigLevel.NORMAL  # a bot's
    marker: Marker | None = None  # a bot's badge


class PigOptions(BaseModel):
    """How a pig table plays, whoever sits at it."""

    game: Literal["pig"] = "pig"
    # Elimination: who completes PIG is out and the rest play on until one is left.
    elimination: bool = False
    # The wait after a round before the next deal: normal, fast (half) or instant.
    speed: GameSpeed = "normal"
    # Assisted: each human seat's view carries a `hint`, what a hard bot would do.
    assisted: bool = False


class PigRoomOptions(PigOptions):
    """What a room is set to: its seats come from who is in it."""

    players: int = Field(4, ge=3, le=6)


class PigCreate(PigOptions):
    seats: list[PigSeatSetup] = Field(min_length=3, max_length=6)  # one per player


class PigCardIn(BaseModel):
    number: int = Field(ge=1, le=12)
    suit: Literal["sword", "club", "coin", "cup"]


class PigPlay(BaseModel):
    """`pass`: choose `card` to pass to the left (it can change until everyone chose).
    `pig`: put the hand on the table; after someone else did, `reaction_ms` is how long
    you took since your table showed their hand (the server's clock counts otherwise)."""

    kind: Literal["pass", "pig"]
    card: PigCardIn | None = None
    reaction_ms: int | None = Field(None, ge=0, le=60_000)
    since: int | None = None  # the last step the client has (see PigView.steps)


class PigSeatView(TableSeatView):
    cards: int  # how many cards the seat holds
    letters: int  # of PIG
    out: bool = False  # elimination: completed the word
    chose: bool = False  # picked the card for this pass
    planted: bool = False  # its hand is on the table


class RaceView(BaseModel):
    """A hand is on the table: everyone else puts theirs down before `deadline` (V6)."""

    model_config = READ

    first: int  # who put it down first
    at: int  # when (epoch ms, server clock)
    deadline: int  # who isn't down by then gets a letter (V6.3)


class PlantView(BaseModel):
    model_config = READ

    seat: int
    ms: int  # after the first hand


class RoundResultView(BaseModel):
    """How the last round ended: the hands in the order they went down, or a hand en false,
    and who got a letter."""

    model_config = READ

    first: int | None = None  # who had four of a kind
    number: int | None = None  # of which number
    false_call: int | None = None  # a hand down without four (V7)
    order: list[PlantView] = []
    letters: list[int] = []  # the seats that got a letter


class PigHintView(BaseModel):
    model_config = READ

    card: CardModel | None = None  # the card a hard bot would pass
    pig: bool = False  # put the hand down now


class PigStepView(BaseModel):
    """One move (a deal, a pass, a hand down, the round's end) and what it set off, with the
    table right after it."""

    model_config = READ

    index: int
    seat: int | None = None
    events: list[EventView]
    view: "PigView"


class PigView(TableView[PigSeatView]):
    """The pig table as one seat (or a spectator) sees it. `score` is every seat's
    letters. Events: `deal` (`seat` the dealer), `pass` (`number`: the round's passes),
    `pig` (`seat` put the hand down with the four `number`s), `hand` (`seat` followed,
    `number` ms after the first), `false_call` (`seat` put it down without four), `letter` (`seat`
    got one, `number` its letters now), `eliminated` and `result` (`seat`: the pig, or
    with elimination the winner; `points`: every seat's letters)."""

    game: str = "pig"
    word: str  # PIG
    elimination: bool
    numbers: list[int]  # the numbers in play (one per seat still in)
    hand_number: int  # rounds dealt (0 before the first)
    dealer: int | None = None
    my_cards: list[CardModel] = []
    my_choice: CardModel | None = None  # the card the viewer chose to pass
    passing: bool = False  # cards go round: nobody put the hand down yet
    passes: int = 0  # passes this round
    race: RaceView | None = None
    last_round: RoundResultView | None = None
    assisted: bool = False
    hint: PigHintView | None = None
    pigs: list[int] = []  # who completed the word
    winner: int | None = None  # elimination: the one left
    finished: bool = False
    steps: list[PigStepView] = []
    base: "PigView | None" = None
