"""Canasta's API models: creating a table, a move and the table as a seat sees it. They
extend the platform's (`app/games/table_schemas.py`). A joker is a card of suit `joker`,
number 1 (the red one) or 2 (the black one)."""

from typing import Literal

from pydantic import BaseModel, Field

from app.canasta.bots import CanastaLevel
from app.canasta.game import CanastaFormat, Phase
from app.games.characters import Character, Marker
from app.games.table_schemas import (
    READ,
    CardModel,
    EventView,
    GameKind,
    GameSpeed,
    TableSeatView,
    TableView,
)

EnglishSuitName = Literal["spade", "heart", "diamond", "club", "joker"]


class CanastaSeatSetup(BaseModel):
    kind: Literal["human", "bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    level: CanastaLevel = CanastaLevel.NORMAL  # a bot's
    marker: Marker | None = None  # a bot's badge


class CanastaOptions(BaseModel):
    """How a canasta table plays, whoever sits at it."""

    game: Literal[GameKind.CANASTA] = GameKind.CANASTA
    # parejas: 2 v 2, partners across; mano_a_mano: 1 v 1; tres: three, everyone alone
    format: CanastaFormat = CanastaFormat.PAREJAS
    target: Literal[1500, 3000, 5000] = 5000  # the points that win the partida
    # The wait after a hand before the next deal: normal, fast or instant.
    speed: GameSpeed = "normal"
    # Assisted: each human seat's view carries a `hint`, the move a dificil bot would make.
    assisted: bool = False


class CanastaCreate(CanastaOptions):
    seats: list[CanastaSeatSetup] = Field(min_length=2, max_length=4)  # one per player


class CardBody(BaseModel):
    number: int = Field(ge=1, le=13)
    suit: EnglishSuitName


class LayBody(BaseModel):
    """Cards of the hand that go to the side's juego of `number`: a new one, or more for it."""

    number: int = Field(ge=1, le=13)
    cards: list[CardBody] = Field(max_length=60)


class CanastaPlay(BaseModel):
    """- `robar`: draw from the mazo
    - `levantar`: take the pozo; the first of `lays` is what joins its top card (no cards: it
      joins a juego of the side by itself), the others go down with it
    - `terminar`: with no mazo left, end the hand instead of taking the pozo
    - `bajar`: put `lays` down
    - `tirar`: throw `card`, which ends the turn
    - `cortar`: put the whole hand down, as the view's `way_out` says
    - `preguntar`: ask the partner whether to cut; `responder`: answer it (`yes`)"""

    kind: Literal[
        "robar", "levantar", "terminar", "bajar", "tirar", "cortar", "preguntar", "responder"
    ]
    lays: list[LayBody] = Field([], max_length=12)
    card: CardBody | None = None
    yes: bool = False
    since: int | None = None  # the last step the client has (see CanastaView.steps)


class LayView(BaseModel):
    model_config = READ

    number: int
    cards: list[CardModel]


class WayOutView(BaseModel):
    """How the viewer would cut now: what goes down and the card thrown, if one is."""

    model_config = READ

    lays: list[LayView]
    discard: CardModel | None = None


class CanastaMoveView(BaseModel):
    """A move, as `CanastaPlay` takes it."""

    model_config = READ

    kind: str
    lays: list[LayView] = []
    card: CardModel | None = None
    yes: bool = False


class MeldView(BaseModel):
    """A juego on the table; the natural cards first."""

    model_config = READ

    number: int
    cards: list[CardModel]
    canasta: bool  # seven cards or more
    clean: bool  # no comodines


class CanastaSideView(BaseModel):
    """A team's part of the table (each seat's own in formats without partners)."""

    model_config = READ

    melds: list[MeldView]  # by number, the ace last
    red_threes: list[CardModel]
    minimum: int  # the points its first juegos need this hand
    opened: bool
    canastas: int


class CanastaSeatView(TableSeatView):
    team: int  # parejas: 0 or 1 (partners sit across); everyone alone: the seat
    cards: int  # how many cards the seat holds


class CanastaEventView(EventView):
    clean: bool | None = None  # canasta: without comodines
    yes: bool | None = None  # responder
    hidden: bool | None = None  # cortar: en oculta


class CanastaCountView(BaseModel):
    """What a team scored in a hand."""

    model_config = READ

    cards: int  # put down
    canastas: int  # their prizes
    red_threes: int  # below 0 if the team never opened
    cut: int
    left: int  # the cards still in hand, taken away
    points: int


class CanastaHandResultView(BaseModel):
    """How the last hand ended."""

    model_config = READ

    cutter: int | None  # the seat that cut; None: the mazo ran out
    hidden: bool  # en oculta
    counts: list[CanastaCountView]  # by team
    left: list[list[CardModel]]  # the cards each seat was left with


class CanastaStepView(BaseModel):
    """One move and what it set off, with the table right after it."""

    model_config = READ

    index: int
    seat: int | None = None  # who moved; None for a deal
    events: list[CanastaEventView]
    view: "CanastaView"


class CanastaView(TableView[CanastaSeatView]):
    """The canasta table as one seat (or a spectator) sees it. `score` is by team (each
    seat's own in formats without partners). Events: `reparto` (`seat` starts), `tres_rojo`
    (`cards` put on the table), `robar` (`number` cards from the mazo), `levantar` (the pozo:
    `number` cards, `card` on top), `bajar` (`cards` to the juego of `number`), `canasta`
    (that juego became one, `clean` or not), `tirar` (`card`), `preguntar`, `responder`
    (`yes`), `cortar` (`hidden`: en oculta), `sin_mazo` (the hand ended without a cut),
    `fin_mano` (`points` per team) and `resultado` (`points`: the final score, `team` the
    winner)."""

    game: GameKind = GameKind.CANASTA
    events: list[CanastaEventView] = []  # type: ignore[reportIncompatibleVariableOverride]
    format: CanastaFormat
    target: int
    teams: int
    canastas_to_cut: int  # how many a side needs
    hand_number: int  # 0 before the first deal
    starter: int | None = None  # who played first in the hand
    phase: Phase | None = None  # None before the first deal
    mazo: int = 0  # cards face down
    pozo: int = 0  # cards in the discard pile
    pozo_top: CardModel | None = None
    # A comodín or a red three in it: it takes two natural cards, for everyone.
    frozen: bool = False
    sides: list[CanastaSideView] = []  # by team
    my_cards: list[CardModel] = []  # sorted: black threes, 4 to ace, twos, jokers
    drawn: list[CardModel] = []  # what the viewer just took, on their turn
    # On the viewer's turn: the ways to take the pozo (what goes down from the hand, first
    # what joins the top card), how they'd cut, and whether they may ask their partner.
    takes: list[list[LayView]] = []
    way_out: WayOutView | None = None
    can_ask: bool = False
    answer: bool | None = None  # what the partner said this turn (False: no cutting)
    assisted: bool = False  # the partida gives hints
    hint: CanastaMoveView | None = None  # assisted: a dificil bot's move, on their turn
    last_hand: CanastaHandResultView | None = None
    winner: int | None = None  # the team that won the partida
    finished: bool = False
    # The steps after the request's `since` (on arrival: the hand's since the viewer's last
    # move, played from `base`, the table before them).
    steps: list[CanastaStepView] = []
    base: "CanastaView | None" = None
