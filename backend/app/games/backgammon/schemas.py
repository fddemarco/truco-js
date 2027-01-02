"""Backgammon's API models: creating a table, a move and the table as a seat sees it. They
extend the platform's (`app/games/table_schemas.py`).

Every point is a number from its player's side: 1 to 6 is their home, 24 the furthest, 25 the
bar and 0 the checkers borne off. The rival's point `p` is one's own `25 - p`."""

from typing import Annotated, Literal

from pydantic import BaseModel, Field

from app.backgammon.board import BAR, SIDES
from app.backgammon.bots import BackgammonLevel
from app.backgammon.game import PLAYERS, Phase, Win
from app.games.characters import Character, Marker
from app.games.table_schemas import READ, EventView, GameSpeed, TableSeatView, TableView

MAX_MOVES = 4  # of a turn: a double's
Target = Literal[1, 3, 5, 7]


class BackgammonSeatSetup(BaseModel):
    kind: Literal["human", "bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    level: BackgammonLevel = BackgammonLevel.NORMAL  # a bot's
    marker: Marker | None = None  # a bot's badge


class BackgammonOptions(BaseModel):
    """How a backgammon table plays, whoever sits at it."""

    game: Literal["backgammon"] = "backgammon"
    target: Target = 3  # the points that win the match
    with_cube: bool = False  # played with the doubling cube
    speed: GameSpeed = "normal"
    # Assisted: each human seat's view carries a `hint`, the move a hard bot would make.
    assisted: bool = False


class BackgammonCreate(BackgammonOptions):
    seats: list[BackgammonSeatSetup] = Field(min_length=PLAYERS, max_length=PLAYERS)


class MoveModel(BaseModel):
    """A checker moved by one die: it goes from `start` to `start - die`, or off the board."""

    model_config = READ

    start: Annotated[int, Field(ge=1, le=BAR)]
    die: Annotated[int, Field(ge=1, le=SIDES)]


class BackgammonPlay(BaseModel):
    """`roll` rolls. `move` plays the whole roll: `moves`, in order, one per die (four with a
    double). With the cube, `double` instead of rolling, and `accept` or `reject` to answer
    it."""

    kind: Literal["roll", "move", "double", "accept", "reject"]
    moves: list[MoveModel] = Field([], max_length=MAX_MOVES)
    since: int | None = None  # the last step the client has (see BackgammonView.steps)


class BackgammonHintView(BaseModel):
    """What a hard bot would do."""

    model_config = READ

    kind: Literal["roll", "move", "double", "accept", "reject"]
    moves: list[MoveModel] = []


class BackgammonSeatView(TableSeatView):
    # Their checkers, by their own numbers: how many are off (0), on each point (1 to 24) and
    # on the bar (25). Empty before the first game.
    checkers: list[int] = []
    pips: int = 0  # how far they still have to go


class MovedView(BaseModel):
    model_config = READ

    start: int
    end: int  # 0: borne off
    hit: bool = False


class BackgammonEventView(EventView):
    dice: list[int] = []
    seed: int | None = None  # of the roll: which way the dice tumble, the same for everyone
    moves: list[MovedView] = []
    value: int | None = None  # what the game is played for, or was worth
    win: Win | None = None


class BackgammonResultView(BaseModel):
    """How the last game ended."""

    model_config = READ

    winner: int
    win: Win
    points: int
    cube: int


class BackgammonStepView(BaseModel):
    """One move (a game starting, a roll, a turn's moves, a pass, the cube) and what it set
    off, with the table right after it."""

    model_config = READ

    index: int
    seat: int | None = None  # who moved; None for the start of a game
    events: list[BackgammonEventView]
    view: "BackgammonView"


class BackgammonView(TableView[BackgammonSeatView]):
    """The backgammon table; everyone sees the same, but for `me` and the hint. `score` is by
    seat. Events: `deal` (`dice`: each seat's first die; `seat` plays them), `roll`
    (`seat`, `dice`, `seed`), `move` (`seat`, `moves`), `pass` (`seat` can't move: the table
    does it), `double`, `accept` and `reject` (`seat`, `value`), `fin` (`seat` won the
    game, by `win`, worth `value`) and `result` (`seat` won the match)."""

    game: Literal["backgammon"] = "backgammon"  # type: ignore[reportIncompatibleVariableOverride]
    events: list[BackgammonEventView] = []  # type: ignore[reportIncompatibleVariableOverride]
    target: int
    with_cube: bool
    single_game: int = 0  # which one is on the table, from 1
    phase: Phase | None = None  # what whoever's turn it is has to do
    dice: list[int] = []  # the ones to play, while someone moves
    cube: int = 1  # what the game is played for
    cube_for: int | None = None  # who may double; None: either of them
    crawford: bool = False  # this game has no doubling
    can_double: bool = False  # whoever's turn it is may double now
    assisted: bool = False  # the match gives hints
    hint: BackgammonHintView | None = None  # assisted: a hard bot's move, on their turn
    last: BackgammonResultView | None = None  # the game that ended before the next starts
    winner: int | None = None  # who won the match
    finished: bool = False
    # The steps after the request's `since` (on arrival: the ones since the viewer's last move,
    # played from `base`, the table before them).
    steps: list[BackgammonStepView] = []
    base: "BackgammonView | None" = None
