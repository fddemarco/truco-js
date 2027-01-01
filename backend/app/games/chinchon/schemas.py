"""Chinchón's API models: creating a table, a move and the table as a seat sees it. They
extend the platform's (`app/games/table_schemas.py`). A comodín is a card with suit
`comodin` and number 1 or 2 (which of the two)."""

from typing import Literal

from pydantic import BaseModel, Field

from app.chinchon.bots import ChinchonLevel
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

CardSuit = Literal["espada", "basto", "oro", "copa", "comodin"]


class ChinchonSeatSetup(BaseModel):
    # client_bot: a bot of the frontend's roster, played by the host's browser
    kind: Literal["human", "bot", "client_bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    level: ChinchonLevel = ChinchonLevel.NORMAL  # a bot's
    marker: Marker | None = None  # a bot's badge
    client_bot: str | None = Field(None, max_length=40)  # the roster's name, for client_bot


class ChinchonOptions(BaseModel):
    """How a chinchón table plays, whoever sits at it."""

    game: Literal["chinchon"] = "chinchon"
    # 50: the 48-card deck and two comodines; 48 without them; 40 without 8s and 9s
    deck: Literal[40, 48, 50] = 50
    limit: Literal[100, 101] = 100  # a player passing it is out
    menos_diez: bool = True  # cutting with every card in a juego counts -10
    reenganche: bool = False  # a player out may come back once, with the highest score
    # The wait after a hand's count before the next deal: normal, fast (half) or instant.
    speed: GameSpeed = "normal"
    # Assisted: each human seat's view carries a `hint`, the move a dificil bot would make.
    assisted: bool = False
    # Modo Fiesta (docs/party-mode.md §11): server bots only.
    party: PartySetupModel | None = None


class ChinchonRoomOptions(ChinchonOptions):
    """What a room is set to: its seats come from who is in it."""

    players: int = Field(2, ge=2, le=4)


class ChinchonCreate(ChinchonOptions):
    seats: list[ChinchonSeatSetup] = Field(min_length=2, max_length=4)  # one per player


class ChinchonCardIn(BaseModel):
    number: int = Field(ge=1, le=12)
    suit: CardSuit


class ChinchonPlay(BaseModel):
    """`robar` from the `source` (`mazo` or `pozo`), `tirar` a `card` to the pozo, or
    `cortar` putting `card` face down. The legal moves are the view's `moves`."""

    kind: Literal["robar", "tirar", "cortar"]
    source: Literal["mazo", "pozo"] | None = None
    card: ChinchonCardIn | None = None
    since: int | None = None  # the last step the client has (see ChinchonView.steps)


class ChinchonMoveView(BaseModel):
    model_config = READ

    kind: Literal["robar", "tirar", "cortar"]
    source: Literal["mazo", "pozo"] | None = None
    card: CardModel | None = None
    # cortar: the points left in hand after it (the count before menos diez) and whether
    # it is a chinchón
    points: int | None = None
    chinchon: bool = False


class ChinchonSeatView(TableSeatView):
    cards: int  # how many cards the seat holds
    score: int
    out: bool  # passed the limit (C8.1)
    rejoined: bool  # came back with the reenganche (C8.2)


class ArrangementView(BaseModel):
    """A hand split into juegos and the cards left (the ones that count)."""

    model_config = READ

    melds: list[list[CardModel]]
    loose: list[CardModel]
    points: int


class SeatHandView(BaseModel):
    """How one seat laid down at the end of a hand (C6.3) and its count (C7)."""

    model_config = READ

    seat: int
    melds: list[list[CardModel]]
    laid_off: list[CardModel]  # cards laid off on the others' juegos
    loose: list[CardModel]
    points: int  # what the hand added to the score (menos diez: -10)


class HandResultView(BaseModel):
    """The last finished hand: who cut, whether it was a chinchón, everyone's hand."""

    model_config = READ

    cutter: int | None  # None: the mazo ran out (C7.4)
    chinchon: bool
    seats: list[SeatHandView]


class ChinchonPlayerStats(BaseModel):
    """What one seat did in the whole partida, for the end's summary and the achievements."""

    model_config = READ

    seat: int
    cuts: int = 0
    menos_diez: int = 0
    chinchones: int = 0  # at conga, congas
    points: int = 0  # what its loose cards cost it, all together


class ChinchonStepView(BaseModel):
    """One move (a draw, a throw, a cut or a deal) and what it set off, with the table right
    after it."""

    model_config = READ

    index: int
    seat: int | None = None  # who moved; None for a deal
    events: list[EventView]
    view: "ChinchonView"


class ChinchonView(TableView[ChinchonSeatView]):
    """A chinchón or conga table (`game` says which) as one seat (or a spectator) sees it.
    `score` is by seat. At conga `chinchon` is a conga: seven cards in one escalera, with no
    comodín. Events:
    `reparto` (`seat` the dealer, `card` the first of the pozo), `robar` (`seat`, `source`
    mazo or pozo, `card` only for the pozo's), `tirar` (`card` to the pozo), `rearmar` (the
    pozo became the mazo), `cortar` (`seat`), `chinchon` (right after the cut that was
    one), `fin_mano` (`points` per seat, 0 for a seat out), `eliminado` (`seat` passed
    the limit), `reenganche` (`seat` is back, `number` its score) and `resultado` (`seat`
    the winner, `points` the final score)."""

    game: str = "chinchon"
    deck: int
    limit: int
    menos_diez: bool
    reenganche: bool
    hand_number: int  # 0 before the first deal
    dealer: int | None = None
    phase: Literal["robar", "tirar", "terminada"] | None = None
    stock: int = 0  # cards in the mazo
    pozo: CardModel | None = None  # the pozo's top card
    pozo_size: int = 0
    pozo_cards: list[CardModel] = []  # the whole pozo, its top last (thrown face up)
    # The cards each seat took from the pozo this hand and still holds (all saw them taken).
    known: list[list[CardModel]] = []
    party: TablePartyView | None = None  # Modo Fiesta
    rebuilt: bool = False  # the pozo already became the mazo this hand
    my_cards: list[CardModel] = []
    arrangement: ArrangementView | None = None  # the viewer's hand in juegos
    drawn: CardModel | None = None  # the card the viewer just drew, while they throw
    moves: list[ChinchonMoveView] = []  # the viewer's legal moves, on their turn
    # conga: why the viewer, with 5 or fewer loose, may not cut now: it is the first round
    # (K6.2), they hold both comodines (K6.3) or they would end over the limit (K6.4)
    cut_blocked: Literal["vuelta", "comodines", "limite"] | None = None
    assisted: bool = False  # the partida gives hints
    hint: ChinchonMoveView | None = None  # assisted: a dificil bot's move, on their turn
    last_hand: HandResultView | None = None
    # Once it is over: what each seat did. Empty in a partida saved before it was counted.
    player_stats: list[ChinchonPlayerStats] = []
    winner: int | None = None  # the seat that won the partida
    finished: bool = False
    # The steps after the request's `since` (on arrival: the hand's since the viewer's last
    # move, played from `base`, the table before them).
    steps: list[ChinchonStepView] = []
    base: "ChinchonView | None" = None
