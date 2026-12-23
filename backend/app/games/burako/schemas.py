"""Burako's API models: creating a table, a move and the table as a seat sees it. They extend
the platform's (`app/games/table_schemas.py`). A tile is a card whose suit is its colour; a
comodín has suit `comodin` and number 0."""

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

TileColor = Literal["negro", "azul", "rojo", "amarillo", "comodin"]


class BurakoSeatSetup(BaseModel):
    kind: Literal["human", "bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    level: BurakoLevel = BurakoLevel.NORMAL  # a bot's
    marker: Marker | None = None  # a bot's badge


class BurakoOptions(BaseModel):
    """How a burako table plays, whoever sits at it."""

    game: Literal["burako"] = "burako"
    # parejas: 2 v 2, partners across; mano_a_mano: 1 v 1
    format: BurakoFormat = BurakoFormat.PAREJAS
    target: Literal[1500, 2000, 3000] = 3000  # the points that win the partida
    # The wait after a hand before the next deal: normal, fast or instant.
    speed: GameSpeed = "normal"
    # Assisted: each human seat's view carries a `hint`, the move a dificil bot would make.
    assisted: bool = False


class BurakoCreate(BurakoOptions):
    seats: list[BurakoSeatSetup] = Field(min_length=2, max_length=4)  # one per player


class BurakoTileBody(BaseModel):
    number: int = Field(ge=0, le=13)  # 0: a comodín
    suit: TileColor


class BurakoLayBody(BaseModel):
    """Tiles of the hand that go down together: a new juego, or more for the side's juego
    `meld` (its place in the side's `melds`)."""

    tiles: list[BurakoTileBody] = Field(max_length=60)
    meld: int | None = Field(None, ge=0, le=60)


class BurakoPlay(BaseModel):
    """- `robar`: draw from the mazo
    - `levantar`: take the whole pozo
    - `cambiar`: the hand's first tile goes to the pozo for another (the view's `can_swap`)
    - `bajar`: put `lays` down
    - `tirar`: throw `tile`, which ends the turn"""

    kind: Literal["robar", "levantar", "cambiar", "bajar", "tirar"]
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
    """A juego on the table, its tiles in the order they lie."""

    model_config = READ

    kind: Literal["escalera", "pierna"]
    tiles: list[CardModel]
    wild: int | None = None  # the place in `tiles` of the one that stands for another
    # escalera: its first number (its last may be 14, a 1 after the 13); pierna: the number
    number: int
    canasta: bool  # seven tiles or more
    pure: bool  # no comodín


class BurakoSideView(BaseModel):
    """A team's part of the table (each seat's own in mano a mano)."""

    model_config = READ

    melds: list[BurakoMeldView]  # in the order they were laid: a lay names one by its place
    canastas: int
    muerto: bool  # it took its muerto


class BurakoSeatView(TableSeatView):
    team: int  # 0 or 1; in parejas partners sit across
    tiles: int  # how many tiles the seat holds


class BurakoEventView(EventView):
    meld: int | None = None  # bajar and canasta: which of the side's juegos
    pure: bool | None = None  # canasta: without comodines
    direct: bool | None = None  # muerto: in the same turn


class BurakoCountView(BaseModel):
    """What a team scored in a hand."""

    model_config = READ

    tiles: int  # put down
    canastas: int  # their prizes
    close: int
    muerto: int  # below 0 if the team never took it
    left: int  # the tiles still in hand, taken away
    points: int


class BurakoHandResultView(BaseModel):
    """How the last hand ended."""

    model_config = READ

    closer: int | None  # the seat that closed; None: the mazo ran out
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
    `reparto` (`seat` starts), `robar` (from the mazo), `levantar` (the pozo: `cards`),
    `cambiar` (the first tile: `card`), `bajar` (`cards` to the side's juego `meld`),
    `canasta` (that juego became one, `pure` or not), `tirar` (`card`), `muerto` (`direct`:
    in the same turn), `cerrar`, `sin_mazo` (the hand ended without a close), `fin_mano`
    (`points` per team) and `resultado` (`points`: the final score, `team` the winner)."""

    game: str = "burako"
    events: list[BurakoEventView] = []  # type: ignore[reportIncompatibleVariableOverride]
    format: BurakoFormat
    target: int
    hand_number: int  # 0 before the first deal
    starter: int | None = None  # who played first in the hand
    phase: Phase | None = None  # None before the first deal
    mazo: int = 0  # tiles face down
    pozo: list[CardModel] = []  # everyone sees all of it; the last is on top
    sides: list[BurakoSideView] = []  # by team
    my_tiles: list[CardModel] = []  # by colour, then number; the comodines last
    drawn: list[CardModel] = []  # what the viewer just took, on their turn
    # On the viewer's turn: whether they may change the hand's first tile for another, and the
    # tile they can't throw (the only one of the pozo they just took).
    can_swap: bool = False
    barred: CardModel | None = None
    assisted: bool = False  # the partida gives hints
    hint: BurakoMoveView | None = None  # assisted: a dificil bot's move, on their turn
    last_hand: BurakoHandResultView | None = None
    winner: int | None = None  # the team that won the partida
    finished: bool = False
    # The steps after the request's `since` (on arrival: the hand's since the viewer's last
    # move, played from `base`, the table before them).
    steps: list[BurakoStepView] = []
    base: "BurakoView | None" = None
