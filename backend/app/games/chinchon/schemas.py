"""Chinchón's API models: creating a table, a move and the table as a seat sees it. They
extend the platform's (`app/games/table_schemas.py`). A joker is a card with suit
`joker` and number 1 or 2 (which of the two)."""

from typing import Literal

from pydantic import BaseModel, Field

from app.chinchon.bots import ChinchonLevel
from app.games.characters import Character, Marker
from app.games.table_schemas import (
    READ,
    CardModel,
    EventView,
    GameSpeed,
    TableSeatView,
    TableView,
)

CardSuit = Literal["sword", "club", "coin", "cup", "joker"]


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
    # 50: the 48-card deck and two jokers; 48 without them; 40 without 8s and 9s
    deck: Literal[40, 48, 50] = 50
    limit: Literal[100, 101] = 100  # a player passing it is out
    minus_ten: bool = True  # cutting with every card in a meld counts -10
    rejoin: bool = False  # a player out may come back once, with the highest score
    # The wait after a hand's count before the next deal: normal, fast (half) or instant.
    speed: GameSpeed = "normal"
    # Assisted: each human seat's view carries a `hint`, the move a hard bot would make.
    assisted: bool = False


class ChinchonRoomOptions(ChinchonOptions):
    """What a room is set to: its seats come from who is in it."""

    players: int = Field(2, ge=2, le=4)


class ChinchonCreate(ChinchonOptions):
    seats: list[ChinchonSeatSetup] = Field(min_length=2, max_length=4)  # one per player


class ChinchonCardIn(BaseModel):
    number: int = Field(ge=1, le=12)
    suit: CardSuit


class ChinchonPlay(BaseModel):
    """`draw` from the `source` (`stock` or `pile`), `discard` a `card` to the pile, or
    `cut` putting `card` face down. The legal moves are the view's `moves`."""

    kind: Literal["draw", "discard", "cut"]
    source: Literal["stock", "pile"] | None = None
    card: ChinchonCardIn | None = None
    since: int | None = None  # the last step the client has (see ChinchonView.steps)


class ChinchonMoveView(BaseModel):
    model_config = READ

    kind: Literal["draw", "discard", "cut"]
    source: Literal["stock", "pile"] | None = None
    card: CardModel | None = None
    # cut: the points left in hand after it (the count before minus ten) and whether
    # it is a chinchón
    points: int | None = None
    chinchon: bool = False


class ChinchonSeatView(TableSeatView):
    cards: int  # how many cards the seat holds
    score: int
    out: bool  # passed the limit (C8.1)
    rejoined: bool  # came back with the rejoin (C8.2)


class ArrangementView(BaseModel):
    """A hand split into melds and the cards left (the ones that count)."""

    model_config = READ

    melds: list[list[CardModel]]
    loose: list[CardModel]
    points: int


class SeatHandView(BaseModel):
    """How one seat laid down at the end of a hand (C6.3) and its count (C7)."""

    model_config = READ

    seat: int
    melds: list[list[CardModel]]
    laid_off: list[CardModel]  # cards laid off on the others' melds
    loose: list[CardModel]
    points: int  # what the hand added to the score (minus ten: -10)


class HandResultView(BaseModel):
    """The last finished hand: who cut, whether it was a chinchón, everyone's hand."""

    model_config = READ

    cutter: int | None  # None: the stock ran out (C7.4)
    chinchon: bool
    seats: list[SeatHandView]


class ChinchonPlayerStats(BaseModel):
    """What one seat did in the whole match, for the end's summary and the achievements."""

    model_config = READ

    seat: int
    cuts: int = 0
    minus_ten: int = 0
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
    `score` is by seat. At conga `chinchon` is a conga: seven cards in one run, with no
    joker. Events:
    `deal` (`seat` the dealer, `card` the first of the pile), `draw` (`seat`, `source`
    stock or pile, `card` only for the pile's), `discard` (`card` to the pile), `rearrange` (the
    pile became the stock), `cut` (`seat`), `chinchon` (right after the cut that was
    one), `hand_end` (`points` per seat, 0 for a seat out), `eliminated` (`seat` passed
    the limit), `rejoin` (`seat` is back, `number` its score) and `result` (`seat`
    the winner, `points` the final score)."""

    game: str = "chinchon"
    deck: int
    limit: int
    minus_ten: bool
    rejoin: bool
    hand_number: int  # 0 before the first deal
    dealer: int | None = None
    phase: Literal["draw", "discard", "over"] | None = None
    stock: int = 0  # cards in the stock
    pile: CardModel | None = None  # the pile's top card
    pile_size: int = 0
    pile_cards: list[CardModel] = []  # the whole pile, its top last (thrown face up)
    # The cards each seat took from the pile this hand and still holds (all saw them taken).
    known: list[list[CardModel]] = []
    rebuilt: bool = False  # the pile already became the stock this hand
    my_cards: list[CardModel] = []
    arrangement: ArrangementView | None = None  # the viewer's hand in melds
    drawn: CardModel | None = None  # the card the viewer just drew, while they throw
    moves: list[ChinchonMoveView] = []  # the viewer's legal moves, on their turn
    # conga: why the viewer, with 5 or fewer loose, may not cut now: it is the first round
    # (K6.2), they hold both jokers (K6.3) or they would end over the limit (K6.4)
    cut_blocked: Literal["first_round", "jokers", "limit"] | None = None
    assisted: bool = False  # the match gives hints
    hint: ChinchonMoveView | None = None  # assisted: a hard bot's move, on their turn
    last_hand: HandResultView | None = None
    # Once it is over: what each seat did. Empty in a match saved before it was counted.
    player_stats: list[ChinchonPlayerStats] = []
    winner: int | None = None  # the seat that won the match
    finished: bool = False
    # The steps after the request's `since` (on arrival: the hand's since the viewer's last
    # move, played from `base`, the table before them).
    steps: list[ChinchonStepView] = []
    base: "ChinchonView | None" = None
