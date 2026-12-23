"""Generala's API models: creating a table, a move and the table as a seat sees it. They extend
the platform's (`app/games/table_schemas.py`)."""

from typing import Annotated, Literal

from pydantic import BaseModel, Field

from app.games.characters import Character, Marker
from app.games.table_schemas import (
    READ,
    EventView,
    GameSpeed,
    TableSeatView,
    TableView,
)
from app.generala.bots import GeneralaLevel
from app.generala.game import MAX_PLAYERS, MIN_PLAYERS
from app.generala.sheet import DICE, Box

DieIndex = Annotated[int, Field(ge=0, lt=DICE)]


class GeneralaSeatSetup(BaseModel):
    kind: Literal["human", "bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    level: GeneralaLevel = GeneralaLevel.NORMAL  # a bot's
    marker: Marker | None = None  # a bot's badge


class GeneralaOptions(BaseModel):
    """How a generala table plays, whoever sits at it."""

    game: Literal["generala"] = "generala"
    doble: bool = True  # with a box for the doble generala
    speed: GameSpeed = "normal"  # every table has it; nothing waits between hands here
    # Assisted: each human seat's view carries a `hint`, the move a dificil bot would make.
    assisted: bool = False


class GeneralaRoomOptions(GeneralaOptions):
    """What a room is set to: its seats come from who is in it."""

    players: int = Field(2, ge=2, le=6)


class GeneralaCreate(GeneralaOptions):
    seats: list[GeneralaSeatSetup] = Field(min_length=MIN_PLAYERS, max_length=MAX_PLAYERS)


class GeneralaPlay(BaseModel):
    """`tirar` rolls the dice, except the ones at the indexes in `keep` (none on the turn's
    first roll). `anotar` writes them in `box` and ends the turn."""

    kind: Literal["tirar", "anotar"]
    keep: list[DieIndex] = Field([], max_length=DICE)
    box: Box | None = None
    since: int | None = None  # the last step the client has (see GeneralaView.steps)


class GeneralaHintView(BaseModel):
    """What a dificil bot would do: write `box`, or else roll keeping `keep`."""

    model_config = READ

    box: Box | None = None
    keep: list[int] = []


class GeneralaSeatView(TableSeatView):
    sheet: dict[Box, int]  # the boxes written and their points (0: crossed out)
    total: int


class GeneralaEventView(EventView):
    dice: list[int] = []  # how the five lie after a roll
    kept: list[int] = []  # the indexes of the ones that weren't rolled
    seed: int | None = None  # of the roll: which way the dice tumble, the same for everyone
    box: Box | None = None


class GeneralaStepView(BaseModel):
    """One move (the start, a roll, a box written) and what it set off, with the table right
    after it."""

    model_config = READ

    index: int
    seat: int | None = None  # who moved; None for the start
    events: list[GeneralaEventView]
    view: "GeneralaView"


class GeneralaView(TableView[GeneralaSeatView]):
    """The generala table; everyone sees the same, but for `me` and the hint. `score` is by
    seat. Events: `reparto` (`seat` starts), `tirar` (`seat`, `dice`, `kept`, `seed`), `anotar`
    (`seat`, `box`, `dice`, `points`: one number), `servida` (`seat` rolled a generala at once
    and wins) and `resultado` (`points`: the final score)."""

    game: str = "generala"
    events: list[GeneralaEventView] = []  # type: ignore[reportIncompatibleVariableOverride]
    doble: bool
    boxes: list[Box]  # of every sheet, in order
    turn: int = 0  # turns finished
    dice: list[int] = []  # on the table; empty before the turn's first roll
    kept: list[int] = []  # the indexes of the ones set aside for the last roll
    rolls: int = 0  # taken this turn
    rolls_left: int = 0
    # What the dice are worth in each open box of whoever's turn it is.
    worth: dict[Box, int] = {}
    assisted: bool = False  # the partida gives hints
    hint: GeneralaHintView | None = None  # assisted: a dificil bot's move, on their turn
    servida: int | None = None  # who won with a generala servida
    winners: list[int] = []  # who won the partida: several on a tie
    finished: bool = False
    # The steps after the request's `since` (on arrival: the ones since the viewer's last move,
    # played from `base`, the table before them).
    steps: list[GeneralaStepView] = []
    base: "GeneralaView | None" = None
