"""Ludo's API models: creating a table, a move and the table as a seat sees it. They extend the
platform's (`app/games/table_schemas.py`)."""

from typing import Annotated, Literal

from pydantic import BaseModel, Field

from app.games.characters import Character, Marker
from app.games.table_schemas import READ, EventView, GameSpeed, TableSeatView, TableView
from app.ludo.board import META
from app.ludo.bots import LudoLevel
from app.ludo.game import MAX_PLAYERS, MIN_PLAYERS

MAX_FICHAS = 4
Token = Annotated[int, Field(ge=0, lt=MAX_FICHAS)]
Step = Annotated[int, Field(ge=0, le=META)]


class LudoSeatSetup(BaseModel):
    kind: Literal["human", "bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    level: LudoLevel = LudoLevel.NORMAL  # a bot's
    marker: Marker | None = None  # a bot's badge


class LudoOptions(BaseModel):
    """How a ludo table plays, whoever sits at it."""

    game: Literal["ludo"] = "ludo"
    fichas: Literal[2, 4] = 4  # tokens each: two make a shorter partida (L1.2)
    barreras: bool = True  # two tokens together stop the rivals (L5.1)
    premio: bool = True  # another roll for eating or getting home (L3.6)
    speed: GameSpeed = "normal"  # every table has it; nothing waits between hands here
    # Assisted: each human seat's view carries a `hint`, the token a dificil bot would move.
    assisted: bool = False


class LudoRoomOptions(LudoOptions):
    """The same in a room, where the seats aren't known yet."""

    players: int = Field(2, ge=MIN_PLAYERS, le=MAX_PLAYERS)


class LudoCreate(LudoOptions):
    seats: list[LudoSeatSetup] = Field(min_length=MIN_PLAYERS, max_length=MAX_PLAYERS)


class LudoPlay(BaseModel):
    """`tirar` rolls the die. `mover` moves `token` (0 to 3) what it says. The table makes the
    move by itself when there is only one."""

    kind: Literal["tirar", "mover"]
    token: Token | None = None
    since: int | None = None  # the last step the client has (see LudoView.steps)


class LudoMoveView(BaseModel):
    """A token that can use the die, and where it would go."""

    model_config = READ

    token: Token
    end: Step
    eats: int = 0  # how many rival tokens it would send home


class LudoSeatView(TableSeatView):
    arm: int  # 0 to 3, clockwise: the arm of the board it plays from, and its colour
    # Each token's step: 0 in its casa, 1 on its salida, up to 51 on the track, 52 to 56 on
    # its recta final and 57 on the meta.
    tokens: list[Step]
    home: int  # tokens on the meta


class LudoEventView(EventView):
    die: int | None = None
    seed: int | None = None  # of a roll: which way the die tumbles, the same for everyone
    token: int | None = None
    start: int | None = None  # the steps a token went from and to
    end: int | None = None


class LudoStepView(BaseModel):
    """One move (the start, a roll, a token moved) and what it set off, with the table right
    after it."""

    model_config = READ

    index: int
    seat: int | None = None  # who moved; None for the start
    events: list[LudoEventView]
    view: "LudoView"


class LudoView(TableView[LudoSeatView]):
    """The ludo table; everyone sees the same, but for `me` and the hint. `score` is the tokens
    each seat has on the meta. Events: `reparto` (`seat` starts), `tirar` (`seat`, `die`,
    `seed`), `tres_seises` (`seat` loses the turn), `pasar` (`seat` can't move), `mover`
    (`seat`, `token`, `start`, `end`, `die`), `comer` (`seat` sent `target`'s `token` home from
    its step `start`), `llegar` (`seat`'s `token` is on the meta) and `resultado` (`seat`
    won)."""

    game: Literal["ludo"] = "ludo"  # type: ignore[reportIncompatibleVariableOverride]
    events: list[LudoEventView] = []  # type: ignore[reportIncompatibleVariableOverride]
    fichas: int
    barreras: bool
    premio: bool
    turn: int = 0  # turns finished
    die: int | None = None  # rolled and still to be moved; None: `to_act` has to roll
    sixes: int = 0  # in a row this turn: the third loses it
    moves: list[LudoMoveView] = []  # what `to_act` can do with the die
    assisted: bool = False  # the partida gives hints
    hint: int | None = None  # assisted: the token a dificil bot would move, on their turn
    winner: int | None = None
    ranking: list[int] = []  # once finished: the seats, best first
    finished: bool = False
    # The steps after the request's `since` (on arrival: the ones since the viewer's last move,
    # played from `base`, the table before them).
    steps: list[LudoStepView] = []
    base: "LudoView | None" = None
