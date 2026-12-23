"""Damas' API models: creating a table, a move and the table as a seat sees it. They extend the
platform's (`app/games/table_schemas.py`).

A cell is a number, row by row, as the white player sees the board: 0 is a8, 7 is h8, 56 is a1
and 63 is h1."""

from typing import Annotated, Literal

from pydantic import BaseModel, Field

from app.damas.board import CELLS
from app.damas.bots import DamasLevel
from app.damas.game import PLAYERS, Comer, DamasEnd
from app.games.characters import Character, Marker
from app.games.table_schemas import READ, EventView, GameSpeed, TableSeatView, TableView

Cell = Annotated[int, Field(ge=0, lt=CELLS)]
MAX_PATH = 13  # a chain that takes the twelve


class DamasSeatSetup(BaseModel):
    kind: Literal["human", "bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    level: DamasLevel = DamasLevel.NORMAL  # a bot's
    marker: Marker | None = None  # a bot's badge


class DamasOptions(BaseModel):
    """How a damas table plays, whoever sits at it."""

    game: Literal["damas"] = "damas"
    comer: Comer = Comer.OBLIGATORIO  # taking is compulsory, or who doesn't take is blown off
    speed: GameSpeed = "normal"  # every table has it; nothing waits between hands here
    # Assisted: each human seat's view carries a `hint`, the move a dificil bot would make.
    assisted: bool = False


class DamasCreate(DamasOptions):
    seats: list[DamasSeatSetup] = Field(min_length=PLAYERS, max_length=PLAYERS)


class DamasPlay(BaseModel):
    """`jugar` moves a piece along `path`: where it is and every cell it lands on. `soplar` takes
    off the rival's piece at `cell`, one of the view's `soplables`, before moving."""

    kind: Literal["jugar", "soplar"]
    path: list[Cell] = Field([], max_length=MAX_PATH)
    cell: Cell | None = None
    since: int | None = None  # the last step the client has (see DamasView.steps)


class DamasPieceView(BaseModel):
    """A piece on the board. Its `id` is the same for the whole partida."""

    model_config = READ

    id: int
    seat: int
    cell: int
    dama: bool


class DamasMoveView(BaseModel):
    """A whole move: the cells of a piece's way, from where it is, and what it takes."""

    model_config = READ

    path: list[int]
    taken: list[int] = []


class DamasSeatView(TableSeatView):
    white: bool  # plays with the white pieces, which start
    pieces: int  # left on the board
    damas: int  # how many of them are damas


class DamasEventView(EventView):
    path: list[int] | None = None  # jugar
    taken: list[int] = []  # jugar: the cells of what it took, in order
    crowned: bool = False  # jugar: and the piece became a dama
    cell: int | None = None  # soplar: where the piece taken off was
    end: DamasEnd | None = None  # resultado: why


class DamasStepView(BaseModel):
    """One move (or the start) and what it set off, with the table right after it."""

    model_config = READ

    index: int
    seat: int | None = None  # who moved; None for the start
    events: list[DamasEventView]
    view: "DamasView"


class DamasView(TableView[DamasSeatView]):
    """The damas table. `score` is the pieces each seat has taken. Events: `reparto` (`seat` has
    the white pieces and starts), `jugar` (`seat`, `path`, `taken`, `crowned`), `soplar` (`seat`
    took off the piece at `cell`) and `resultado` (`seat` won, or none: tablas; `end` is why)."""

    game: str = "damas"  # type: ignore[reportIncompatibleVariableOverride]
    events: list[DamasEventView] = []  # type: ignore[reportIncompatibleVariableOverride]
    comer: Comer
    pieces: list[DamasPieceView] = []
    moves: list[DamasMoveView] = []  # what the viewer may do now, on their turn
    soplables: list[int] = []  # the pieces whoever's turn it is may blow off before moving
    turn: int = 0  # moves made
    quiet_left: int = 0  # moves with nothing taken, both players', until it is tablas
    assisted: bool = False  # the partida gives hints
    hint: DamasMoveView | None = None  # assisted: what a dificil bot would do, on your turn
    winners: list[int] = []  # nobody at the end: tablas
    end: DamasEnd | None = None
    finished: bool = False
    # The steps after the request's `since` (on arrival: the ones since the viewer's last move,
    # played from `base`, the table before them).
    steps: list[DamasStepView] = []
    base: "DamasView | None" = None
