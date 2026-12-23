"""Chancho va's API models: creating a table, a move and the table as a seat sees it. They
extend the platform's (`app/games/table_schemas.py`)."""

from typing import Literal

from pydantic import BaseModel, Field

from app.chancho.bots import ChanchoLevel
from app.games.characters import Character, Marker
from app.games.table_schemas import (
    READ,
    CardModel,
    EventView,
    GameSpeed,
    TableSeatView,
    TableView,
)


class ChanchoSeatSetup(BaseModel):
    kind: Literal["human", "bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    level: ChanchoLevel = ChanchoLevel.NORMAL  # a bot's
    marker: Marker | None = None  # a bot's badge


class ChanchoOptions(BaseModel):
    """How a chancho va table plays, whoever sits at it."""

    game: Literal["chancho"] = "chancho"
    # Eliminación: who completes CHANCHO is out and the rest play on until one is left.
    eliminacion: bool = False
    # The wait after a round before the next deal: normal, fast (half) or instant.
    speed: GameSpeed = "normal"
    # Assisted: each human seat's view carries a `hint`, what a dificil bot would do.
    assisted: bool = False


class ChanchoRoomOptions(ChanchoOptions):
    """What a room is set to: its seats come from who is in it."""

    players: int = Field(4, ge=3, le=6)


class ChanchoCreate(ChanchoOptions):
    seats: list[ChanchoSeatSetup] = Field(min_length=3, max_length=6)  # one per player


class ChanchoCardIn(BaseModel):
    number: int = Field(ge=1, le=12)
    suit: Literal["espada", "basto", "oro", "copa"]


class ChanchoPlay(BaseModel):
    """`pasar`: choose `card` to pass to the left (it can change until everyone chose).
    `chancho`: put the hand on the table; after someone else did, `reaction_ms` is how long
    you took since your table showed their hand (the server's clock counts otherwise)."""

    kind: Literal["pasar", "chancho"]
    card: ChanchoCardIn | None = None
    reaction_ms: int | None = Field(None, ge=0, le=60_000)
    since: int | None = None  # the last step the client has (see ChanchoView.steps)


class ChanchoSeatView(TableSeatView):
    cards: int  # how many cards the seat holds
    letters: int  # of CHANCHO
    out: bool = False  # eliminación: completed the word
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
    """How the last round ended: the hands in the order they went down, or a mano en falso,
    and who got a letter."""

    model_config = READ

    first: int | None = None  # who had four of a kind
    number: int | None = None  # of which number
    falsa: int | None = None  # a hand down without four (V7)
    order: list[PlantView] = []
    letters: list[int] = []  # the seats that got a letter


class ChanchoHintView(BaseModel):
    model_config = READ

    card: CardModel | None = None  # the card a dificil bot would pass
    chancho: bool = False  # put the hand down now


class ChanchoStepView(BaseModel):
    """One move (a deal, a pass, a hand down, the round's end) and what it set off, with the
    table right after it."""

    model_config = READ

    index: int
    seat: int | None = None
    events: list[EventView]
    view: "ChanchoView"


class ChanchoView(TableView[ChanchoSeatView]):
    """The chancho va table as one seat (or a spectator) sees it. `score` is every seat's
    letters. Events: `reparto` (`seat` the dealer), `pase` (`number`: the round's passes),
    `chancho` (`seat` put the hand down with the four `number`s), `mano` (`seat` followed,
    `number` ms after the first), `falsa` (`seat` put it down without four), `letra` (`seat`
    got one, `number` its letters now), `eliminado` and `resultado` (`seat`: the chancho, or
    with eliminación the winner; `points`: every seat's letters)."""

    game: str = "chancho"
    word: str  # CHANCHO
    eliminacion: bool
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
    hint: ChanchoHintView | None = None
    chanchos: list[int] = []  # who completed the word
    winner: int | None = None  # eliminación: the one left
    finished: bool = False
    steps: list[ChanchoStepView] = []
    base: "ChanchoView | None" = None
