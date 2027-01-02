"""Checkers' API models: creating a table, a move and the table as a seat sees it. They extend the
platform's (`app/games/table_schemas.py`).

A cell is a number, row by row, as the white player sees the board: 0 is a8, 7 is h8, 56 is a1
and 63 is h1."""

from typing import Annotated, Literal

from pydantic import BaseModel, Field

from app.checkers.board import CELLS
from app.checkers.bots import CheckersLevel
from app.checkers.game import PLAYERS, Capture, CheckersEnd
from app.games.characters import Character, Marker
from app.games.table_schemas import READ, EventView, GameSpeed, TableSeatView, TableView

Cell = Annotated[int, Field(ge=0, lt=CELLS)]
MAX_PATH = 13  # a chain that takes the twelve


class CheckersSeatSetup(BaseModel):
    kind: Literal["human", "bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    level: CheckersLevel = CheckersLevel.NORMAL  # a bot's
    marker: Marker | None = None  # a bot's badge


class CheckersOptions(BaseModel):
    """How a checkers table plays, whoever sits at it."""

    game: Literal["checkers"] = "checkers"
    capture: Capture = Capture.MANDATORY  # taking is compulsory, or who doesn't take is huffed
    speed: GameSpeed = "normal"  # every table has it; nothing waits between hands here
    # Assisted: each human seat's view carries a `hint`, the move a hard bot would make.
    assisted: bool = False


class CheckersCreate(CheckersOptions):
    seats: list[CheckersSeatSetup] = Field(min_length=PLAYERS, max_length=PLAYERS)


class CheckersPlay(BaseModel):
    """`play` moves a piece along `path`: where it is and every cell it lands on. `huff` takes
    off the rival's piece at `cell`, one of the view's `huffable`, before moving."""

    kind: Literal["play", "huff"]
    path: list[Cell] = Field([], max_length=MAX_PATH)
    cell: Cell | None = None
    since: int | None = None  # the last step the client has (see CheckersView.steps)


class CheckersPieceView(BaseModel):
    """A piece on the board. Its `id` is the same for the whole match."""

    model_config = READ

    id: int
    seat: int
    cell: int
    king: bool


class CheckersMoveView(BaseModel):
    """A whole move: the cells of a piece's way, from where it is, and what it takes."""

    model_config = READ

    path: list[int]
    taken: list[int] = []


class CheckersSeatView(TableSeatView):
    white: bool  # plays with the white pieces, which start
    pieces: int  # left on the board
    checkers: int  # how many of them are checkers


class CheckersEventView(EventView):
    path: list[int] | None = None  # play
    taken: list[int] = []  # play: the cells of what it took, in order
    crowned: bool = False  # play: and the piece became a king
    cell: int | None = None  # huff: where the piece taken off was
    end: CheckersEnd | None = None  # result: why


class CheckersStepView(BaseModel):
    """One move (or the start) and what it set off, with the table right after it."""

    model_config = READ

    index: int
    seat: int | None = None  # who moved; None for the start
    events: list[CheckersEventView]
    view: "CheckersView"


class CheckersView(TableView[CheckersSeatView]):
    """The checkers table. `score` is the pieces each seat has taken. Events: `deal` (`seat` has
    the white pieces and starts), `play` (`seat`, `path`, `taken`, `crowned`), `huff` (`seat`
    took off the piece at `cell`) and `result` (`seat` won, or none: draw; `end` is why)."""

    game: str = "checkers"  # type: ignore[reportIncompatibleVariableOverride]
    events: list[CheckersEventView] = []  # type: ignore[reportIncompatibleVariableOverride]
    capture: Capture
    pieces: list[CheckersPieceView] = []
    moves: list[CheckersMoveView] = []  # what the viewer may do now, on their turn
    huffable: list[int] = []  # the pieces whoever's turn it is may huff before moving
    turn: int = 0  # moves made
    quiet_left: int = 0  # moves with nothing taken, both players', until it is draw
    assisted: bool = False  # the match gives hints
    hint: CheckersMoveView | None = None  # assisted: what a hard bot would do, on your turn
    winners: list[int] = []  # nobody at the end: draw
    end: CheckersEnd | None = None
    finished: bool = False
    # The steps after the request's `since` (on arrival: the ones since the viewer's last move,
    # played from `base`, the table before them).
    steps: list[CheckersStepView] = []
    base: "CheckersView | None" = None
