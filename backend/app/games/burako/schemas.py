"""Burako's API models: creating a table, a move and the table as a seat sees it. They extend
the platform's (`app/games/table_schemas.py`). A tile is a card whose suit is its colour; a
joker has suit `joker` and number 0."""

from typing import Literal

from pydantic import BaseModel, Field

from app.burako.bots import BurakoLevel
from app.burako.game import BurakoFormat, Phase
from app.games.characters import Character, Marker
from app.games.table_schemas import (
    READ,
    CardModel,
    EventView,
    GameSpeed,
    TableSeatView,
    TableView,
)

TileColor = Literal["black", "blue", "red", "yellow", "joker"]


class BurakoSeatSetup(BaseModel):
    kind: Literal["human", "bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    level: BurakoLevel = BurakoLevel.NORMAL  # a bot's
    marker: Marker | None = None  # a bot's badge


class BurakoOptions(BaseModel):
    """How a burako table plays, whoever sits at it."""

    game: Literal["burako"] = "burako"
    # pairs: 2 v 2, partners across; heads_up: 1 v 1
    format: BurakoFormat = BurakoFormat.PAIRS
    target: Literal[1500, 2000, 3000] = 3000  # the points that win the match
    # The wait after a hand before the next deal: normal, fast or instant.
    speed: GameSpeed = "normal"
    # Assisted: each human seat's view carries a `hint`, the move a hard bot would make.
    assisted: bool = False


class BurakoCreate(BurakoOptions):
    seats: list[BurakoSeatSetup] = Field(min_length=2, max_length=4)  # one per player


class BurakoTileBody(BaseModel):
    number: int = Field(ge=0, le=13)  # 0: a joker
    suit: TileColor


class BurakoLayBody(BaseModel):
    """Tiles of the hand that go down together: a new meld, or more for the side's meld
    `meld` (its place in the side's `melds`)."""

    tiles: list[BurakoTileBody] = Field(max_length=60)
    meld: int | None = Field(None, ge=0, le=60)


class BurakoPlay(BaseModel):
    """- `draw`: draw from the stock
    - `take`: take the whole pile
    - `swap`: the hand's first tile goes to the pile for another (the view's `can_swap`)
    - `lay`: put `lays` down
    - `discard`: throw `tile`, which ends the turn"""

    kind: Literal["draw", "take", "swap", "lay", "discard"]
    lays: list[BurakoLayBody] = Field([], max_length=30)
    tile: BurakoTileBody | None = None
    since: int | None = None  # the last step the client has (see BurakoView.steps)


class BurakoLayView(BaseModel):
    model_config = READ

    tiles: list[CardModel]
    meld: int | None = None


class BurakoMoveView(BaseModel):
    """A move, as `BurakoPlay` takes it."""

    model_config = READ

    kind: str
    lays: list[BurakoLayView] = []
    tile: CardModel | None = None


class BurakoMeldView(BaseModel):
    """A meld on the table, its tiles in the order they lie."""

    model_config = READ

    kind: Literal["run", "group"]
    tiles: list[CardModel]
    wild: int | None = None  # the place in `tiles` of the one that stands for another
    # run: its first number (its last may be 14, a 1 after the 13); group: the number
    number: int
    canasta: bool  # seven tiles or more
    pure: bool  # no joker


class BurakoSideView(BaseModel):
    """A team's part of the table (each seat's own in heads up)."""

    model_config = READ

    melds: list[BurakoMeldView]  # in the order they were laid: a lay names one by its place
    canastas: int
    pot: bool  # it took its pot


class BurakoSeatView(TableSeatView):
    team: int  # 0 or 1; in pairs partners sit across
    tiles: int  # how many tiles the seat holds


class BurakoEventView(EventView):
    meld: int | None = None  # lay and canasta: which of the side's melds
    pure: bool | None = None  # canasta: without jokers
    direct: bool | None = None  # pot: in the same turn


class BurakoCountView(BaseModel):
    """What a team scored in a hand."""

    model_config = READ

    tiles: int  # put down
    canastas: int  # their prizes
    close: int
    pot: int  # below 0 if the team never took it
    left: int  # the tiles still in hand, taken away
    points: int


class BurakoHandResultView(BaseModel):
    """How the last hand ended."""

    model_config = READ

    closer: int | None  # the seat that closed; None: the stock ran out
    void: bool  # nobody had a canasta: nobody scores and it is played again
    counts: list[BurakoCountView]  # by team
    left: list[list[CardModel]]  # the tiles each seat was left with


class BurakoStepView(BaseModel):
    """One move and what it set off, with the table right after it."""

    model_config = READ

    index: int
    seat: int | None = None  # who moved; None for a deal
    events: list[BurakoEventView]
    view: "BurakoView"


class BurakoView(TableView[BurakoSeatView]):
    """The burako table as one seat (or a spectator) sees it. `score` is by team. Events:
    `deal` (`seat` starts), `draw` (from the stock), `take` (the pile: `cards`),
    `swap` (the first tile: `card`), `lay` (`cards` to the side's meld `meld`),
    `canasta` (that meld became one, `pure` or not), `discard` (`card`), `pot` (`direct`:
    in the same turn), `close`, `no_deck` (the hand ended without a close), `hand_end`
    (`points` per team) and `result` (`points`: the final score, `team` the winner)."""

    game: str = "burako"
    events: list[BurakoEventView] = []  # type: ignore[reportIncompatibleVariableOverride]
    format: BurakoFormat
    target: int
    hand_number: int  # 0 before the first deal
    starter: int | None = None  # who played first in the hand
    phase: Phase | None = None  # None before the first deal
    stock: int = 0  # tiles face down
    pile: list[CardModel] = []  # everyone sees all of it; the last is on top
    sides: list[BurakoSideView] = []  # by team
    my_tiles: list[CardModel] = []  # by colour, then number; the jokers last
    drawn: list[CardModel] = []  # what the viewer just took, on their turn
    # On the viewer's turn: whether they may change the hand's first tile for another, and the
    # tile they can't throw (the only one of the pile they just took).
    can_swap: bool = False
    barred: CardModel | None = None
    assisted: bool = False  # the match gives hints
    hint: BurakoMoveView | None = None  # assisted: a hard bot's move, on their turn
    last_hand: BurakoHandResultView | None = None
    winner: int | None = None  # the team that won the match
    finished: bool = False
    # The steps after the request's `since` (on arrival: the hand's since the viewer's last
    # move, played from `base`, the table before them).
    steps: list[BurakoStepView] = []
    base: "BurakoView | None" = None
