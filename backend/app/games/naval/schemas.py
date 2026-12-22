"""Batalla naval's API models: creating a table, a move and the table as a seat sees it. They
extend the platform's (`app/games/table_schemas.py`).

A cell is a number, row by row: 0 is A1, 9 is A10, 10 is B1 and 99 is J10."""

from typing import Annotated, Literal

from pydantic import BaseModel, Field

from app.games.characters import Character, Marker
from app.games.table_schemas import (
    READ,
    EventView,
    GameKind,
    GameSpeed,
    TableSeatView,
    TableView,
)
from app.naval.board import CELLS, Fleet, ShipKind
from app.naval.bots import NavalLevel
from app.naval.game import PLAYERS, Result, Tiros

Cell = Annotated[int, Field(ge=0, lt=CELLS)]
MAX_SHIPS = 10


class NavalSeatSetup(BaseModel):
    kind: Literal["human", "bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    level: NavalLevel = NavalLevel.NORMAL  # a bot's
    marker: Marker | None = None  # a bot's badge


class NavalOptions(BaseModel):
    """How a batalla naval table plays, whoever sits at it."""

    game: Literal[GameKind.NAVAL] = GameKind.NAVAL
    tiros: Tiros = Tiros.REPITE  # a turn's shots: one, again after a hit, or a volley
    fleet: Fleet = Fleet.CLASICA
    touching: bool = False  # the ships of a fleet may touch each other
    speed: GameSpeed = "normal"  # every table has it; nothing waits between hands here
    # Assisted: each human seat's view carries a `hint`, where a dificil bot would shoot.
    assisted: bool = False


class NavalCreate(NavalOptions):
    seats: list[NavalSeatSetup] = Field(min_length=PLAYERS, max_length=PLAYERS)


class ShipModel(BaseModel):
    """A ship on the board: its first cell (the top or left one) and whether it goes down."""

    model_config = READ

    kind: ShipKind
    cell: Cell
    down: bool = False


class NavalPlay(BaseModel):
    """`colocar` places the whole fleet (`ships`), once. `tirar` fires at `cells` of the rival's
    waters, as many as the view's `volley`."""

    kind: Literal["colocar", "tirar"]
    ships: list[ShipModel] = Field([], max_length=MAX_SHIPS)
    cells: list[Cell] = Field([], max_length=MAX_SHIPS)
    since: int | None = None  # the last step the client has (see NavalView.steps)


class NavalSeatView(TableSeatView):
    """A player and what everyone can see of their waters."""

    ready: bool  # their ships are placed
    # Where their ships are: only for themselves, and for everyone once the partida is over.
    ships: list[ShipModel] | None = None
    sunk: list[ShipModel] = []
    hits: list[int] = []  # the rival's shots that hit, by cell
    water: list[int] = []  # and the ones that didn't
    clear: list[int] = []  # not shot at, but known to be water: around a ship sunk


class ShotView(BaseModel):
    model_config = READ

    cell: int
    result: Result
    ship: ShipModel | None = None  # the one it sank


class NavalEventView(EventView):
    shots: list[ShotView] = []


class NavalStepView(BaseModel):
    """One move (the start, a fleet placed, a volley) and what it set off, with the table right
    after it."""

    model_config = READ

    index: int
    seat: int | None = None  # who moved; None for the start
    events: list[NavalEventView]
    view: "NavalView"


class NavalView(TableView[NavalSeatView]):
    """The batalla naval table as a seat sees it: never where the rival's ships afloat are, nor
    anyone's for a spectator. `score` is the ships each seat sank. While the ships are placed
    (`placing`), `to_act` is the viewer until theirs are, since both place at the same time.
    Events: `reparto` (it starts), `colocar` (`seat` is ready), `empieza` (`seat` shoots first),
    `tirar` (`seat`, `shots`) and `resultado` (`seat` won)."""

    game: GameKind = GameKind.NAVAL
    events: list[NavalEventView] = []  # type: ignore[reportIncompatibleVariableOverride]
    tiros: Tiros
    fleet: Fleet
    fleet_ships: list[ShipKind]  # the ships of each fleet, the longest first
    touching: bool
    placing: bool = False
    turn: int = 0  # volleys fired
    volley: int = 0  # how many shots whoever's turn it is fires at once
    assisted: bool = False  # the partida gives hints
    hint: list[int] = []  # assisted: where a dificil bot would shoot, on your turn
    winners: list[int] = []
    finished: bool = False
    # The steps after the request's `since` (on arrival: the ones since the viewer's last move,
    # played from `base`, the table before them).
    steps: list[NavalStepView] = []
    base: "NavalView | None" = None
