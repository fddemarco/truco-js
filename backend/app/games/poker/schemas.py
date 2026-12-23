"""Poker's API models: creating a table, a move and the table as a seat sees it. They extend
the platform's (`app/games/table_schemas.py`)."""

from typing import Literal

from pydantic import BaseModel, Field

from app.games.characters import Character, Marker
from app.games.table_schemas import (
    READ,
    CardModel,
    EventView,
    GameSpeed,
    TableSeatView,
    TableView,
)
from app.poker.bots import PokerLevel
from app.poker.game import MAX_PLAYERS, MIN_PLAYERS, Street
from app.poker.hands import HandKind


class PokerSeatSetup(BaseModel):
    kind: Literal["human", "bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    level: PokerLevel = PokerLevel.NORMAL  # a bot's
    marker: Marker | None = None  # a bot's badge


class PokerOptions(BaseModel):
    """How a poker table plays, whoever sits at it. The chips are only this game's: nobody
    buys them or keeps them (docs/adr/0019)."""

    game: Literal["poker"] = "poker"
    stack: Literal[1000, 2000, 4000] = 1000  # the chips everyone starts with
    pace: Literal[4, 8, 12] = 8  # the blinds go up every this many hands
    # The wait after a hand before the next deal: normal, fast (half) or instant.
    speed: GameSpeed = "normal"
    # Assisted: each human seat's view carries a `hint`, the move a dificil bot would make.
    assisted: bool = False


class PokerRoomOptions(PokerOptions):
    """What a room is set to: its seats come from who is in it."""

    players: int = Field(4, ge=2, le=6)


class PokerCreate(PokerOptions):
    seats: list[PokerSeatSetup] = Field(min_length=MIN_PLAYERS, max_length=MAX_PLAYERS)


class PokerPlay(BaseModel):
    """`irse` folds, `pasar` checks, `igualar` calls and `apostar` bets or raises to `to`: the
    chips in front of the seat afterwards. The view's `options` says what is legal."""

    kind: Literal["irse", "pasar", "igualar", "apostar"]
    to: int | None = Field(None, ge=0, le=1_000_000)
    since: int | None = None  # the last step the client has (see PokerView.steps)


class PokerOptionsView(BaseModel):
    """What the viewer may do now."""

    model_config = READ

    call: int  # chips to stay in; 0: they can check, and folding makes no sense
    min_to: int | None = None  # the smallest bet or raise; None: they can't
    max_to: int | None = None  # all-in


class PokerHintView(BaseModel):
    model_config = READ

    kind: Literal["irse", "pasar", "igualar", "apostar"]
    to: int | None = None
    chance: int  # the part of the pot it expects to win, in %


class MadeHandView(BaseModel):
    """What a player's cards make with the board."""

    model_config = READ

    kind: HandKind
    cards: list[CardModel]  # the best five, the ones it is named after first


class PotView(BaseModel):
    model_config = READ

    amount: int
    seats: list[int]  # who can win it


class PokerSeatView(TableSeatView):
    chips: int  # behind, not bet yet
    bet: int = 0  # in front, this street
    dealt: bool = False  # got cards in this hand
    folded: bool = False
    all_in: bool = False
    # The last thing it did on this street: a move, `subir` for a raise, or `ciega`.
    did: str | None = None
    cards: list[CardModel] = []  # once shown to everyone
    made: MadeHandView | None = None  # with them
    won: int = 0  # taken from the pot, once the hand is over
    place: int | None = None  # where it finished; None: still playing


class PokerEventView(EventView):
    amount: int = 0  # the chips that moved
    to: int = 0  # apostar, subir: the bet it makes
    all_in: bool = False
    street: Street | None = None


class PokerStepView(BaseModel):
    """One move (a deal, a player's, the next cards, the showdown) and what it set off, with
    the table right after it."""

    model_config = READ

    index: int
    seat: int | None = None  # who moved; None for the table
    events: list[PokerEventView]
    view: "PokerView"


class PokerView(TableView[PokerSeatView]):
    """The poker table as one seat (or a spectator) sees it: nobody else's cards until they are
    shown. `score` is the chips behind, by seat. Events: `reparto` (`seat` has the button),
    `ciega`, `irse`, `pasar`, `igualar`, `apostar` and `subir` (`amount`, `to`, `all_in`),
    `devolver` (what nobody matched), `calle` (`cards`, `street`), `mostrar` (`cards`), `pozo`
    (`seat` takes `amount`), `afuera` (`seat` is out, `number` its place) and `resultado`
    (`seat` won the partida)."""

    game: str = "poker"
    events: list[PokerEventView] = []  # type: ignore[reportIncompatibleVariableOverride]
    stack: int  # the chips everyone started with
    pace: int  # hands per level of blinds
    hand_number: int = 0
    small: int  # the blinds
    big: int
    next_blinds: list[int]  # the next level's
    level_hands: int  # hands left of this level, this one included
    button: int | None = None
    small_seat: int | None = None
    big_seat: int | None = None
    street: Street | None = None  # None: between hands
    board: list[CardModel] = []
    pot: int = 0  # everything in the middle, the bets in front too
    # What the finished streets left, by who can win it: more than one with someone all-in.
    pots: list[PotView] = []
    hand_over: bool = False
    showdown: bool = False  # it ended comparing cards
    my_cards: list[CardModel] = []
    my_hand: MadeHandView | None = None
    options: PokerOptionsView | None = None  # on the viewer's turn
    assisted: bool = False  # the partida gives hints
    hint: PokerHintView | None = None  # assisted: a dificil bot's move, on their turn
    winner: int | None = None  # of the partida
    finished: bool = False
    # The steps after the request's `since` (on arrival: this hand's since the viewer's last
    # move, played from `base`, the table before them).
    steps: list[PokerStepView] = []
    base: "PokerView | None" = None
