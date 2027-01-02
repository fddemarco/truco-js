"""API models for game sessions: setup, per-seat views and actions."""

from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

from app.games.characters import Character, Marker
from app.games.table_schemas import READ as READ
from app.games.table_schemas import CardModel as CardModel
from app.games.table_schemas import EventView as EventView
from app.games.table_schemas import GameKind as GameKind
from app.games.table_schemas import GameSpeed as GameSpeed
from app.games.table_schemas import Joined as Joined
from app.games.table_schemas import JoinRequest as JoinRequest
from app.games.table_schemas import TableSeatView as TableSeatView
from app.games.table_schemas import TableView as TableView
from app.games.table_schemas import TokenRequest as TokenRequest
from app.truco.config import Format, RuleMode
from app.truco.hand import ActionKind, Phase
from app.truco.scoring import (
    DEFAULT_TARGET,
    MAX_CHAIN_POINTS,
    MAX_TARGET,
    MIN_TARGET,
    FaltaRule,
    PicaPicaRule,
)
from app.truco.signals import BodySpot, Signal


class SeatSetup(BaseModel):
    # client_bot: a bot from the frontend's roster or bot builder, played by the host's
    # browser (strict pica-pica, pairs or full table)
    kind: Literal["human", "bot", "client_bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    bot_preset: str | None = None  # a preset key (GET /api/bots/presets)
    client_bot: str | None = Field(None, max_length=40)  # the roster's name, for client_bot
    marker: Marker | None = None  # a bot's badge. Ignored for humans


TeamName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=24)]


class ChainSetup(BaseModel):
    """Points for one call chain, e.g. ["envido", "real_envido"]. None: the default."""

    chain: list[str] = Field(min_length=1, max_length=4)
    quiero: int | None = Field(None, ge=0, le=MAX_CHAIN_POINTS)
    no_quiero: int | None = Field(None, ge=0, le=MAX_CHAIN_POINTS)


class ScoringSetup(BaseModel):
    """Match length, call points and the table's variants; anything left out plays as the
    rulebook."""

    target: int = Field(DEFAULT_TARGET, ge=MIN_TARGET, le=MAX_TARGET)
    chains: list[ChainSetup] = Field([], max_length=32)
    # A falta envido accepted: rulebook (the match while both are in the lower half, else what the
    # leader lacks), leader (always what the leader lacks) or match (what the winner lacks).
    falta: FaltaRule = FaltaRule.RULEBOOK
    flor: bool = False  # play with flor, contraflor and contraflor al resto
    # What a team gets when the other folds before playing a card or singing.
    early_fold: Literal[1, 2] = 1
    # A pica-pica hand gives every point of its duels (sum), or the team ahead over all of them
    # the difference (difference). Formats without pica-pica hands ignore it.
    pica_pica: PicaPicaRule = PicaPicaRule.SUM


class ChainInfo(BaseModel):
    """A call chain that can be configured, with the rulebook's points."""

    model_config = READ

    family: Literal["envido", "truco"]
    chain: list[str]
    quiero: int | None  # None: falta envido (what the leader lacks)
    no_quiero: int


class ScoringInfo(BaseModel):
    model_config = READ

    target: int
    chains: list[ChainInfo]


# How fast the table moves on: the wait before each deal (the clients' animations follow each
# player's own setting).
class GameOptions(BaseModel):
    """How a truco table plays, whoever sits at it."""

    # Only truco is created here; another game has its own create route (escoba: /api/escoba).
    game: Literal["truco"] = "truco"
    mode: RuleMode = RuleMode.STRICT
    # rulebook: 3 v 3, full tables and pica-pica; full table: 3 v 3, no pica-pica;
    # pairs_pica_pica: 2 v 2, full tables and pica-pica; pairs: 2 v 2, no pica-pica;
    # pica_pica: 1 v 1
    format: Format = Format.RULEBOOK
    scoring: ScoringSetup | None = None  # default: the rulebook
    # Team 0, team 1. Default: drawn from a list.
    team_names: list[TeamName] | None = Field(None, min_length=2, max_length=2)
    # The wait between hands: normal (3 s, 6 s interactive), fast (half) or instant (none
    # strict; 1.5 s interactive, where claims stay open until the next deal (11.7)).
    speed: GameSpeed = "normal"


CardId = Annotated[int, Field(ge=0, le=39)]  # as in app/truco/codes.py
Hand = Annotated[list[CardId], Field(min_length=3, max_length=3)]


class FixedDeals(BaseModel):
    """The cards of a lesson, instead of a shuffled deck: only one against one, strict, and with a
    single person at the table, so that nobody plays against a deal they don't know is fixed."""

    dealer: Literal[0, 1]  # who deals the first hand
    # Each hand in order: seat 0's cards and seat 1's. After the last one the deck is shuffled.
    hands: list[tuple[Hand, Hand]] = Field(min_length=1, max_length=40)
    # The hand dealt instead once somebody is one point away from winning.
    match_point: tuple[Hand, Hand] | None = None


class GameCreate(GameOptions):
    seats: list[SeatSetup] = Field(min_length=2, max_length=6)  # as the format needs
    deals: FixedDeals | None = None


class GameCreated(BaseModel):
    id: str
    # Whoever created the game: frees a seat whose player lost their token (seat reset).
    host_token: str
    # Client-side bots' seats -> their tokens, for the host's browser that plays them.
    bot_tokens: dict[int, str] = {}


class BotState(BaseModel):
    """What a client-side bot's seat knows of the hand, in the sim's codes
    (`app/truco/codes.py`): its own dealt cards, the score at the deal and every move."""

    model_config = READ

    seat: int
    version: int
    target: int
    to_act: int | None
    finished: bool  # the match
    # None when there is nothing the sim can hold: between hands, another seat's duel, or a flor
    # to sing or answer (the server plays those moments itself).
    opener: int | None
    # When the hand (or the duel) started. Where a pica-pica hand scores the difference, lowered
    # if needed so that no duel reaches the target, with the same lead.
    score: list[int]
    hand: list[int]  # the three cards dealt to this seat
    moves: list[list[int]]  # [seat, code] in order; a duel's own only
    points: list[int]  # each team's points so far this hand (or duel)
    said: list[int]  # each seat's tally said aloud when the envido was accepted, else -1
    legal: list[int]  # this seat's legal moves when it is its turn
    players: int = 2  # seats at the table: 2, or 4 / 6 with partners
    seen: list[list[int]] = []  # [seat, signal 0-7, round] of each signal this seat noticed
    # The cards dealt to each partner that is a client-side bot too: the same browser plays it, and
    # reads them with that seat's token anyway. A person's are never here.
    mates: dict[int, list[int]] = {}
    # The seats of the duel in progress in a pica-pica hand, team 0's first (15.2); else empty.
    duel: list[int] = []
    # A fixed falta envido (15.8: 6 in a duel; what the leader lacks where that is the table's
    # rule); 0: the rulebook's (11.3); -1: what its winner lacks.
    falta: int = 0
    flor: bool = False  # a flor was sung: there is no envido left in this hand
    # After a move sent with `then`: the state of the seat to act now, when its token was there.
    next: "BotState | None" = None


class TrainingHand(BaseModel):
    """Nothing uses it: a 1 v 1 strict game saved before 2026-12-30 has some in its pickle, and
    wouldn't load without the name."""


class BotMove(BaseModel):
    # With partners: team fold 49 and the signals 50-57. None: the browser's bot can't tell what
    # to play (a hand its sim can't replay), so the server's bot plays this move for it.
    action: int | None = Field(ge=0, le=57)
    # Tokens of the host's other client-side bots: if one of them plays next, the answer
    # carries its state too (`BotState.next`), so the host doesn't ask for it.
    then: list[Annotated[str, Field(max_length=64)]] = Field(default=[], max_length=5)


class ActionModel(BaseModel):
    model_config = READ

    kind: ActionKind
    card: CardModel | None = None
    number: int | None = None  # declare: the tally
    signal: Signal | None = None


class ActRequest(TokenRequest):
    action: ActionModel


class SignalRequest(TokenRequest):
    signal: Signal
    spot: BodySpot
    duration_ms: int = Field(ge=100, le=5000)
    target: int | None = Field(None, ge=0, le=5)


class SeatView(TableSeatView):
    """A seat at a truco table."""

    team: int
    number: int  # reserved number 1-2-3 (3.4)
    in_play: bool  # takes part in the current hand or duel
    active: bool
    cards_left: int
    shown: list[CardModel] = []  # cards shown to the table (show)
    played: list[CardModel] = []  # cards this seat played this hand, in order


class PlayView(BaseModel):
    seat: int
    card: CardModel


class PendingView(BaseModel):
    model_config = READ

    family: Literal["envido", "truco", "flor"]
    chanter: int
    in_turn: bool
    irregular: bool


class EnvidoView(BaseModel):
    model_config = READ

    calls: list[str]
    accepted: bool
    team: int
    points: int
    winner_seat: int | None = None
    tallies: dict[int, int | None] = {}


class FlorResultView(BaseModel):
    """A flor paid: one no rival could answer, or two teams' flores against each other."""

    model_config = READ

    calls: list[str]
    accepted: bool  # compared: a contraflor accepted
    team: int
    points: int
    winner_seat: int | None = None  # the best flor's, once compared
    value: int | None = None


class FlorTableView(BaseModel):
    """The flor of the hand, at a table that plays with it (`ScoringSetup.flor`)."""

    model_config = READ

    sung: list[int] = []  # seats
    calls: list[str] = []  # the chain waiting for an answer
    results: list[FlorResultView] = []


class RulesView(BaseModel):
    """The variants this table plays by (`ScoringSetup`)."""

    model_config = READ

    falta: FaltaRule = FaltaRule.RULEBOOK
    flor: bool = False
    early_fold: int = 1
    pica_pica: PicaPicaRule = PicaPicaRule.SUM
    own_points: list[ChainSetup] = []  # the chains with points of their own


class StatView(BaseModel):
    """A fun fact about the match, for the end screen (see app/games/stats.py)."""

    model_config = READ

    key: str
    seat: int | None = None
    value: float | None = None
    hand_no: int | None = None
    cards: list[CardModel] = []


class DealtHandView(BaseModel):
    model_config = READ

    value: int  # the sum of truco ranks (Annex A), or the tally
    hand_no: int
    cards: list[CardModel]


class PlayerSummaryView(BaseModel):
    """One player's own numbers in the match, for their tab of the end screen (see
    app/games/stats.py). Every viewer gets every player's."""

    model_config = READ

    seat: int
    strength: float
    best_hand: DealtHandView
    best_tally: DealtHandView
    rounds: int
    envidos: int
    truco_calls: int
    envido_calls: int
    bluffs: int
    quieros: int
    no_quieros: int
    decks: int
    good_bluffs: int = 0
    signals: int = 0
    signal_turns: int = 0
    signal_hands: int = 0
    behind: int = 0  # the most points their team was behind by, after any hand
    feats: list[str] = []
    points: int | None = None  # brought in; None in a match saved before they were counted


class SignalView(BaseModel):
    model_config = READ

    seat: int
    signal: Signal
    spot: BodySpot
    target: int | None = None
    start_ms: int
    duration_ms: int


class SignalSeenView(BaseModel):
    seat: int
    signal: Signal
    round: int


class ResultView(BaseModel):
    kind: str
    winner: int | None


class GameView(TableView[SeatView]):
    """A truco table as one seat (or a spectator) sees it."""

    mode: RuleMode
    format: Format = Format.RULEBOOK
    team_names: list[str]
    target: int = 30  # points to win the match
    lower_half_max: int = 15  # the last point of the lower half
    hand_number: int
    hand_kind: str | None = None
    dealer: int
    opener: int | None = None
    last: int | None = None  # the last to play in the hand or duel
    phase: Phase | None = None  # of the hand (or current duel) in progress
    duel: list[int] | None = None  # the two seats of the current duel de pica-pica
    rounds: list[list[PlayView]] = []
    results: list[int | None] = []  # round winners (team), None = tie
    pending: list[PendingView] = []
    envido_calls: list[str] = []
    truco_level: int = 0
    truco_accepted: int = 0
    envido: EnvidoView | None = None
    flor: FlorTableView | None = None  # None: played without flor (1.6)
    rules: RulesView = RulesView()
    last_seats: list[int | None] = [None, None]  # each team's last to play in the hand or duel
    stats: list[StatView] = []  # once the match is over
    player_stats: list[PlayerSummaryView] = []  # the same, one per seat
    declarations: dict[int, int | None] = {}
    result: ResultView | None = None
    signals: list[SignalView] = []
    # Interactive: per seat, the player across a human is looking at (null: a bot, or not
    # known yet). Live, like `signals`: steps leave it empty.
    looks: list[int | None] = []
    # Private to the viewer.
    my_cards: list[CardModel] = []
    # The viewer's tally from the three cards dealt (11.1).
    my_tally: int | None = None
    actions: list[ActionModel] = []
    # Signals made as moves (strict mode's, and a bot's in either) that this seat noticed; the table
    # shows each once the viewer looks at who made it.
    signals_seen: list[SignalSeenView] = []
    # Moves as steps, to show one at a time: the steps after the request's `since`, or on
    # arrival (no `since`) the current hand's since the viewer's last move, from `base`.
    steps: list["StepView"] = []
    base: "GameView | None" = None


class StepView(BaseModel):
    """One move (an action or a deal) and what it set off, with the table right after it as
    the viewer saw it (without signals, which are live)."""

    model_config = READ

    index: int
    seat: int | None = None  # who moved; None for a deal
    events: list[EventView]
    view: GameView


GameView.model_rebuild()
