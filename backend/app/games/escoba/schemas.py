"""Escoba's API models: creating a table, a move and the table as a seat sees it. They
extend the platform's (`app/games/table_schemas.py`)."""

from typing import Literal

from pydantic import BaseModel, Field

from app.escoba.bots import EscobaLevel
from app.escoba.game import EscobaFormat
from app.games.characters import Character, Marker
from app.games.table_schemas import (
    READ,
    CardModel,
    EventView,
    GameSpeed,
    PartySetupModel,
    TablePartyView,
    TableSeatView,
    TableView,
)


class EscobaSeatSetup(BaseModel):
    # client_bot: a bot of the frontend's roster, played by the host's browser
    kind: Literal["human", "bot", "client_bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    level: EscobaLevel = EscobaLevel.NORMAL  # a bot's
    marker: Marker | None = None  # a bot's badge
    client_bot: str | None = Field(None, max_length=40)  # the roster's name, for client_bot


class EscobaOptions(BaseModel):
    """How an escoba table plays, whoever sits at it."""

    game: Literal["escoba"] = "escoba"
    # parejas: 2 v 2, partners across; mano_a_mano: 1 v 1; tres, cuatro: everyone alone
    format: EscobaFormat = EscobaFormat.PAREJAS
    target: Literal[15, 21, 30] = 30  # the points that win the partida
    # The wait after a hand's count before the next deal: normal, fast (half) or instant.
    speed: GameSpeed = "normal"
    # Assisted: each human seat's view carries a `hint`, the move a dificil bot would make.
    assisted: bool = False
    # Modo Fiesta (docs/party-mode.md §11): server bots only.
    party: PartySetupModel | None = None


class EscobaCreate(EscobaOptions):
    seats: list[EscobaSeatSetup] = Field(min_length=2, max_length=4)  # one per player


class EscobaCardIn(BaseModel):
    number: int = Field(ge=1, le=12)
    suit: Literal["espada", "basto", "oro", "copa"]


class EscobaPlay(BaseModel):
    """Play `card`, lifting the table cards in `take` (empty: it stays on the table). The
    legal moves are the view's `moves`."""

    card: EscobaCardIn
    take: list[EscobaCardIn] = Field([], max_length=10)
    since: int | None = None  # the last step the client has (see EscobaView.steps)


class EscobaMoveView(BaseModel):
    model_config = READ

    card: CardModel
    take: list[CardModel]  # empty: the card stays on the table
    escoba: bool  # it clears the table


class EscobaSeatView(TableSeatView):
    team: int  # parejas: 0 or 1 (partners sit across); everyone alone: the seat
    cards: int  # how many cards the seat holds


class TeamCountView(BaseModel):
    """One team's count of a hand (E8): the points and what earned them."""

    model_config = READ

    team: int
    cards: int  # how many cards it lifted
    oros: int  # how many oros
    siete_de_oro: bool
    setenta: int | None  # its setenta (None without a card of every suit)
    escobas: int
    # The points: the most cards, the most oros, the siete de oro, the setenta, the escobas.
    points_cartas: int
    points_oros: int
    points_siete: int
    points_setenta: int
    total: int


class EscobaPlayerStats(BaseModel):
    """What one seat did in the whole partida, for the end's summary and the achievements."""

    model_config = READ

    seat: int
    cards: int = 0  # lifted, with its own (and what it was left with at the end, E7.2)
    escobas: int = 0
    best_escobas: int = 0  # the most in one hand
    sietes: int = 0  # sietes de oro lifted


class EscobaStepView(BaseModel):
    """One move (a play or a deal) and what it set off, with the table right after it."""

    model_config = READ

    index: int
    seat: int | None = None  # who played; None for a deal
    events: list[EventView]
    view: "EscobaView"


class EscobaView(TableView[EscobaSeatView]):
    """The escoba table as one seat (or a spectator) sees it. `score` is by team (each seat's
    own in formats without partners). Events: `reparto` (`seat` the dealer, `cards` the
    table's first four), `muestra` (the dealer lifted the table, `cards`), `jugar` (`card`
    played, `cards` lifted), `escoba` (`seat` cleared the table), `resto` (the last taker
    got `cards`), `fin_mano` (`points` per team) and `resultado` (`points`: the final score,
    `team` the winner)."""

    game: str = "escoba"
    format: EscobaFormat
    target: int
    teams: int
    hand_number: int  # 0 before the first deal
    dealer: int | None = None
    table: list[CardModel] = []
    my_cards: list[CardModel] = []
    stock: int = 0  # cards left to deal
    piles: list[int] = []  # cards each team lifted this hand
    escobas: list[int] = []  # each team's escobas this hand
    # The cards each team lifted this hand (lifted face up: everyone saw them), for bots.
    lifted: list[list[CardModel]] = []
    last_taker: int | None = None  # the seat that lifted last this hand (E7.2)
    party: TablePartyView | None = None  # Modo Fiesta
    # Modo Fiesta's A la vista: every seat's hand, shown to the whole table
    open_hands: list[list[CardModel]] = []
    moves: list[EscobaMoveView] = []  # the viewer's legal moves, on their turn
    assisted: bool = False  # the partida gives hints
    hint: EscobaMoveView | None = None  # assisted: a dificil bot's move, on their turn
    last_count: list[TeamCountView] | None = None  # the last finished hand's count
    # Once it is over: what each seat did, and the hands where each team took the four points
    # that are counted (E8.1 to E8.4). Empty in a partida saved before they were counted.
    player_stats: list[EscobaPlayerStats] = []
    full_hands: list[int] = []
    winner: int | None = None  # the team that won the partida
    finished: bool = False
    # The steps after the request's `since` (on arrival: the hand's since the viewer's last
    # move, played from `base`, the table before them).
    steps: list[EscobaStepView] = []
    base: "EscobaView | None" = None
