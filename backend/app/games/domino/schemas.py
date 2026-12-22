"""Dominó's API models: creating a table, a move and the table as a seat sees it. They
extend the platform's (`app/games/table_schemas.py`)."""

from typing import Literal

from pydantic import BaseModel, Field

from app.domino.bots import DominoLevel
from app.domino.game import DominoFormat, Side
from app.games.characters import Character, Marker
from app.games.table_schemas import (
    READ,
    EventView,
    GameKind,
    GameSpeed,
    TableSeatView,
    TableView,
)


class DominoSeatSetup(BaseModel):
    kind: Literal["human", "bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    level: DominoLevel = DominoLevel.NORMAL  # a bot's
    marker: Marker | None = None  # a bot's badge


class DominoOptions(BaseModel):
    """How a dominó table plays, whoever sits at it."""

    game: Literal[GameKind.DOMINO] = GameKind.DOMINO
    # mano_a_mano: 1 v 1; parejas: 2 v 2, partners across; tres, cuatro: everyone alone
    format: DominoFormat = DominoFormat.MANO_A_MANO
    target: Literal[50, 100] = 100  # the points that win the partida
    # The wait after a hand before the next deal: normal, fast (half) or instant.
    speed: GameSpeed = "normal"
    # Assisted: each human seat's view carries a `hint`, the move a dificil bot would make.
    assisted: bool = False


class DominoCreate(DominoOptions):
    seats: list[DominoSeatSetup] = Field(min_length=2, max_length=4)  # one per player


class TileModel(BaseModel):
    """A tile by its two numbers. In the line, `a` is the one on the left."""

    a: int = Field(ge=0, le=6)
    b: int = Field(ge=0, le=6)


class DominoPlay(BaseModel):
    """`jugar`: put `tile` at `side` of the line (default: the right). `robar`: draw one from
    the pozo. The legal moves are the view's `moves`; the table passes by itself."""

    kind: Literal["jugar", "robar"]
    tile: TileModel | None = None
    side: Side | None = None
    since: int | None = None  # the last step the client has (see DominoView.steps)


class DominoMoveView(BaseModel):
    model_config = READ

    kind: Literal["jugar", "robar"]
    tile: TileModel | None = None
    side: Side | None = None


class DominoSeatView(TableSeatView):
    team: int  # parejas: 0 or 1 (partners sit across); everyone alone: the seat
    tiles: int  # how many tiles the seat holds
    # Numbers it showed it doesn't have, by drawing or passing (everyone saw it).
    lacks: list[int] = []


class DominoEventView(EventView):
    tile: TileModel | None = None
    side: Side | None = None


class DominoHandResultView(BaseModel):
    """How the last hand ended."""

    model_config = READ

    out: int | None  # who went out (dominó); None: a cierre
    winner: int | None  # the team that won it; None: a tie, nobody scores
    points: list[int]  # what each team scored
    left: list[list[TileModel]]  # the tiles each seat was left with


class DominoStepView(BaseModel):
    """One move (a deal, a tile, a draw, a pass) and what it set off, with the table right
    after it."""

    model_config = READ

    index: int
    seat: int | None = None  # who moved; None for a deal
    events: list[DominoEventView]
    view: "DominoView"


class DominoView(TableView[DominoSeatView]):
    """The dominó table as one seat (or a spectator) sees it. `score` is by team (each seat's
    own in formats without partners). Events: `reparto` (`seat` opens the hand), `jugar`
    (`tile` put at `side`), `robar`, `pasar`, `domino` (`seat` went out), `cierre`,
    `fin_mano` (`points` per team, `team` the hand's winner, if any) and `resultado`
    (`points`: the final score, `team` the winner)."""

    game: GameKind = GameKind.DOMINO
    events: list[DominoEventView] = []  # type: ignore[reportIncompatibleVariableOverride]
    format: DominoFormat
    target: int
    teams: int
    hand_number: int  # 0 before the first deal
    opener: int | None = None  # who opened the hand
    salida: TileModel | None = None  # before the first tile: the one that has to open
    line: list[TileModel] = []  # from left to right, as they lie
    first: int = 0  # where the salida is in `line`: the line grew from it both ways
    my_tiles: list[TileModel] = []
    pozo: int = 0  # tiles face down
    drawable: int = 0  # how many of them can still be drawn
    moves: list[DominoMoveView] = []  # the viewer's legal moves, on their turn
    assisted: bool = False  # the partida gives hints
    hint: DominoMoveView | None = None  # assisted: a dificil bot's move, on their turn
    last_hand: DominoHandResultView | None = None
    winner: int | None = None  # the team that won the partida
    finished: bool = False
    # The steps after the request's `since` (on arrival: the hand's since the viewer's last
    # move, played from `base`, the table before them).
    steps: list[DominoStepView] = []
    base: "DominoView | None" = None
