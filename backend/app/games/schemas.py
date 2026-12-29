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
from app.games.table_schemas import PartySetupModel as PartySetupModel
from app.games.table_schemas import TableSeatView as TableSeatView
from app.games.table_schemas import TableView as TableView
from app.games.table_schemas import TokenRequest as TokenRequest
from app.truco.config import Format, RuleMode
from app.truco.hand import ActionKind, Phase
from app.truco.party.setup import Intensity
from app.truco.scoring import (
    DEFAULT_TARGET,
    MAX_CHAIN_POINTS,
    MAX_TARGET,
    MIN_TARGET,
    FaltaRule,
    PicaPicaRule,
)
from app.truco.signals import BodySpot, Sena


class SeatSetup(BaseModel):
    # client_bot: a bot from the frontend's roster or bot builder, played by the host's
    # browser (strict pica-pica, parejas or redonda)
    kind: Literal["human", "bot", "client_bot"]
    name: str = Field("", max_length=40)
    character: Character | None = None  # default: one free
    bot_preset: str | None = None  # a preset key (GET /api/bots/presets)
    client_bot: str | None = Field(None, max_length=40)  # the roster's name, for client_bot
    marker: Marker | None = None  # a bot's badge. Ignored for humans


TeamName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=24)]


class ChainSetup(BaseModel):
    """Points for one canto chain, e.g. ["envido", "real_envido"]. None: the default."""

    chain: list[str] = Field(min_length=1, max_length=4)
    quiero: int | None = Field(None, ge=0, le=MAX_CHAIN_POINTS)
    no_quiero: int | None = Field(None, ge=0, le=MAX_CHAIN_POINTS)


class ScoringSetup(BaseModel):
    """Partido length, canto points and the table's variants; anything left out plays as the
    reglamento."""

    target: int = Field(DEFAULT_TARGET, ge=MIN_TARGET, le=MAX_TARGET)
    chains: list[ChainSetup] = Field([], max_length=32)
    # A falta envido querido: reglamento (the partido while both are in malas, else what the
    # leader lacks), puntero (always what the leader lacks) or partido (what the winner lacks).
    falta: FaltaRule = FaltaRule.REGLAMENTO
    flor: bool = False  # play with flor, contraflor and contraflor al resto
    # What a team gets when the other goes to the mazo before playing a card or singing.
    early_mazo: Literal[1, 2] = 1
    # A pica-pica mano gives every point of its duelos (suma), or the team ahead over all of them
    # the difference (diferencia). Formats without pica-pica manos ignore it.
    pica_pica: PicaPicaRule = PicaPicaRule.SUMA


class ChainInfo(BaseModel):
    """A canto chain that can be configured, with the reglamento's points."""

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
class ModifierInfo(BaseModel):
    """One modifier of the Modo Fiesta catalogue (names and texts live in the UI)."""

    model_config = READ

    id: str
    scope: Literal["jugador", "equipo", "mesa"]
    kind: Literal["instantaneo", "carga", "etapa", "permanente"]
    grant: Literal["sorteo", "ambos", "mesa"]
    power: int
    rarity: Literal["comun", "rara", "legendaria"]
    partners_only: bool  # only drawn with teammates (2 v 2, 3 v 3)
    passive: bool  # a charge the engine applies by itself
    manos: int  # how many it is in play (a charge, at most: it ends when used)


class GameOptions(BaseModel):
    """How a truco table plays, whoever sits at it."""

    # Only truco is created here; another game has its own create route (escoba: /api/escoba).
    game: Literal["truco"] = "truco"
    mode: RuleMode = RuleMode.STRICT
    # reglamento: 3 v 3, redondas and pica-pica; redonda: 3 v 3, no pica-pica;
    # parejas_pica_pica: 2 v 2, redondas and pica-pica; parejas: 2 v 2, no pica-pica;
    # pica_pica: 1 v 1
    format: Format = Format.REGLAMENTO
    scoring: ScoringSetup | None = None  # default: the reglamento
    # Team 0, team 1. Default: drawn from a list.
    team_names: list[TeamName] | None = Field(None, min_length=2, max_length=2)
    # The wait between manos: normal (3 s, 6 s interactive), fast (half) or instant (none
    # strict; 1.5 s interactive, where reclamos stay open until the next deal (11.7)).
    speed: GameSpeed = "normal"
    party: PartySetupModel | None = None  # Modo Fiesta; none: a normal partido


CardId = Annotated[int, Field(ge=0, le=39)]  # as in app/truco/codes.py
Hand = Annotated[list[CardId], Field(min_length=3, max_length=3)]


class FixedDeals(BaseModel):
    """The cards of a lesson, instead of a shuffled mazo: only one against one, strict, and with a
    single person at the table, so that nobody plays against a deal they don't know is fixed."""

    dealer: Literal[0, 1]  # who deals the first mano
    # Each mano in order: seat 0's cards and seat 1's. After the last one the mazo is shuffled.
    manos: list[tuple[Hand, Hand]] = Field(min_length=1, max_length=40)
    # The mano dealt instead once somebody is one point away from winning.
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
    """What a client-side bot's seat knows of the mano, in the sim's codes
    (`app/truco/codes.py`): its own dealt cards, the score at the deal and every move."""

    model_config = READ

    seat: int
    version: int
    target: int
    to_act: int | None
    finished: bool  # the partido
    # None when there is nothing the sim can hold: between manos, another seat's duelo, or a
    # mano whose cards or rules Modo Fiesta changed (the server plays those moments itself).
    mano: int | None
    # When the mano (or the duelo) started. Where a pica-pica mano scores the difference, lowered
    # if needed so that no duelo reaches the target, with the same lead.
    score: list[int]
    hand: list[int]  # the three cards dealt to this seat
    moves: list[list[int]]  # [seat, code] in order; a duelo's own only
    points: list[int]  # each team's points so far this mano (or duelo)
    said: list[int]  # each seat's tanto said aloud when the envido was querido, else -1
    legal: list[int]  # this seat's legal moves when it is its turn
    players: int = 2  # seats at the table: 2, or 4 / 6 with partners
    seen: list[list[int]] = []  # [seat, seña 0-7, ronda] of each seña this seat noticed
    # The cards dealt to each partner that is a client-side bot too: the same browser plays it, and
    # reads them with that seat's token anyway. A person's are never here.
    mates: dict[int, list[int]] = {}
    # The seats of the duelo in progress in a pica-pica mano, team 0's first (15.2); else empty.
    duel: list[int] = []
    # A fixed falta envido (15.8: 6 in a duelo; what the leader lacks where that is the table's
    # rule); 0: the reglamento's (11.3); -1: what its winner lacks.
    falta: int = 0
    flor: bool = False  # a flor was sung: there is no envido left in this mano
    # After a move sent with `then`: the state of the seat to act now, when its token was there.
    next: "BotState | None" = None


class TrainingMano(BaseModel):
    """One mano of a training record: the dealer, both hands (seat 0's three cards, then
    seat 1's) and every move as [seat, code], in the sim's codes (`app/truco/codes.py`)."""

    model_config = READ

    dealer: int = Field(ge=0, le=1)
    cards: list[Annotated[list[Annotated[int, Field(ge=0, le=39)]], Field(max_length=3)]] = Field(
        min_length=2, max_length=2
    )
    steps: list[tuple[Annotated[int, Field(ge=0, le=1)], Annotated[int, Field(ge=0, le=48)]]] = (
        Field(max_length=40)
    )


class TrainingRecord(BaseModel):
    """A finished strict pica-pica partido, mano by mano in the sim's codes: the bot lab's
    golden games' shape. `GET /api/games/{id}/record` gives it to a seated player; `POST
    /api/training/wins` stores a player's win over a client-side bot."""

    model_config = READ

    game_id: str = Field(min_length=1, max_length=64)
    seat: int = Field(ge=0, le=1)  # the player's seat
    player: str = Field("", max_length=40)  # their name at the table
    bot: str | None = Field(None, max_length=40)  # the other seat's client-side bot, if any
    target: int = Field(ge=MIN_TARGET, le=MAX_TARGET)
    score: list[int] = Field(min_length=2, max_length=2)  # final, by seat
    winner: int = Field(ge=0, le=1)
    manos: list[TrainingMano] = Field(min_length=1, max_length=200)


class BotMove(BaseModel):
    # With partners: nos vamos 49 and the señas 50-57. None: the browser's bot can't tell what
    # to play (a mano its sim can't replay), so the server's bot plays this move for it.
    action: int | None = Field(ge=0, le=57)
    # Tokens of the host's other client-side bots: if one of them plays next, the answer
    # carries its state too (`BotState.next`), so the host doesn't ask for it.
    then: list[Annotated[str, Field(max_length=64)]] = Field(default=[], max_length=5)


class ActionModel(BaseModel):
    model_config = READ

    kind: ActionKind
    card: CardModel | None = None
    number: int | None = None  # declarar: the tanto; usar_poder: a chosen number
    sena: Sena | None = None
    power: str | None = None  # usar_poder: the modifier's id
    target: int | None = None  # usar_poder: the seat it aims at
    suit: str | None = None  # usar_poder: a chosen suit


class ActRequest(TokenRequest):
    action: ActionModel


class SenaRequest(TokenRequest):
    sena: Sena
    spot: BodySpot
    duration_ms: int = Field(ge=100, le=5000)
    target: int | None = Field(None, ge=0, le=5)


class SeatView(TableSeatView):
    """A seat at a truco table."""

    team: int
    number: int  # reserved number 1-2-3 (3.4)
    in_play: bool  # takes part in the current mano or duelo
    active: bool
    cards_left: int
    shown: list[CardModel] = []  # cards shown to the table (mostrar)
    played: list[CardModel] = []  # cards this seat played this mano, in order


class PlayView(BaseModel):
    seat: int
    card: CardModel  # as the viewer sees it (Modo Fiesta: a carta oculta is face down)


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
    tantos: dict[int, int | None] = {}


class FlorResultView(BaseModel):
    """A flor paid: one no rival could answer, or two teams' flores against each other."""

    model_config = READ

    calls: list[str]
    accepted: bool  # compared: a contraflor querida
    team: int
    points: int
    winner_seat: int | None = None  # the best flor's, once compared
    value: int | None = None


class FlorTableView(BaseModel):
    """The flor of the mano, at a table that plays with it (`ScoringSetup.flor`)."""

    model_config = READ

    sung: list[int] = []  # seats
    calls: list[str] = []  # the chain waiting for an answer
    results: list[FlorResultView] = []


class RulesView(BaseModel):
    """The variants this table plays by (`ScoringSetup`)."""

    model_config = READ

    falta: FaltaRule = FaltaRule.REGLAMENTO
    flor: bool = False
    early_mazo: int = 1
    pica_pica: PicaPicaRule = PicaPicaRule.SUMA
    own_points: list[ChainSetup] = []  # the chains with points of their own


class StatView(BaseModel):
    """A fun fact about the partido, for the end screen (see app/games/stats.py)."""

    model_config = READ

    key: str
    seat: int | None = None
    value: float | None = None
    mano: int | None = None
    cards: list[CardModel] = []


class DealtHandView(BaseModel):
    model_config = READ

    value: int  # the sum of truco ranks (Anexo A), or the tanto
    mano: int
    cards: list[CardModel]


class PlayerSummaryView(BaseModel):
    """One player's own numbers in the partido, for their tab of the end screen (see
    app/games/stats.py). Every viewer gets every player's."""

    model_config = READ

    seat: int
    strength: float
    best_hand: DealtHandView
    best_tanto: DealtHandView
    rondas: int
    envidos: int
    truco_cantos: int
    envido_cantos: int
    bluffs: int
    quieros: int
    no_quieros: int
    mazos: int
    good_bluffs: int = 0
    senas: int = 0
    sena_turns: int = 0
    sena_manos: int = 0
    behind: int = 0  # the most points their team was behind by, after any mano
    feats: list[str] = []
    points: int | None = None  # brought in; None in a partido saved before they were counted


class SenaView(BaseModel):
    model_config = READ

    seat: int
    sena: Sena
    spot: BodySpot
    target: int | None = None
    start_ms: int
    duration_ms: int


class SenaSeenView(BaseModel):
    seat: int
    sena: Sena
    ronda: int


class ResultView(BaseModel):
    kind: str
    winner: int | None


class RevealView(BaseModel):
    model_config = READ

    id: str
    team: int | None  # who received it; None: the whole table, or both teams
    at: int  # the combined score it was revealed at
    # Why that team: each team's score at the sorteo and the chance (0 to 1) this one had. Null
    # without a sorteo.
    score: list[int] | None = None
    odds: float | None = None


class InPlayView(BaseModel):
    """The modifier in play: one at a time, for a number of manos (its grant: the last of
    `revealed`)."""

    model_config = READ

    id: str
    kind: Literal["instantaneo", "carga", "etapa", "permanente"]
    team: int | None  # who has it; null: the whole table, or both teams (a charge)
    manos: int  # how many it lasts
    manos_left: int  # counting the one on the table
    passive: bool  # a charge the engine applies or offers by itself


class ActiveModifierView(BaseModel):
    model_config = READ

    id: str
    team: int | None = None
    seat: int | None = None  # a power's effect: who used it
    target: int | None = None  # and at whom


class PeekView(BaseModel):
    seat: int  # whose card
    card: CardModel


class PowerUseView(BaseModel):
    model_config = READ

    power: str
    seat: int | None  # None: a secret power (carta falsa), only its team is told
    team: int
    target: int | None = None


class ReactionView(BaseModel):
    """The mano waits for `seat` to answer a power (`power`: the modifier asking)."""

    seat: int
    power: str


class FlorView(BaseModel):
    model_config = READ

    values: dict[int, int]  # seat -> its flor
    team: int
    points: int
    mega: bool


class ChallengeView(BaseModel):
    model_config = READ

    seat: int
    target: int
    upheld: bool  # the card was falsa
    points: int  # the sanction


class PartyView(BaseModel):
    """Modo Fiesta as the viewer sees it. The deck stays face down until each reveal."""

    model_config = READ

    intensity: Intensity
    slots: int  # modifiers in the run's deck (up to 5)
    revealed: list[RevealView]
    # The combined score of the next reveal (None: none left). Already reached: it waits for the
    # modifier in play to end.
    next_at: int | None
    in_play: InPlayView | None = None
    charges: list[list[str]]  # each team's unused charges (ids)
    effects: list[ActiveModifierView] = []  # left on this mano by the powers used
    uses: list[PowerUseView] = []  # the powers used this mano
    face_up: dict[int, CardModel] = {}  # Boca arriba: each seat's card shown to the table
    peeks: list[PeekView] = []  # private: what the viewer saw with Espía this mano
    reaction: ReactionView | None = None  # a power waits for a player's choice
    flor: FlorView | None = None
    challenges: list[ChallengeView] = []  # ¡Es falsa! this mano
    falsas: list[int] = [0, 0]  # cartas falsas each team has in play this mano (not whose)
    tricked: bool = False  # Carta trucha is on: some faces may be fake


class GameView(TableView[SeatView]):
    """A truco table as one seat (or a spectator) sees it."""

    mode: RuleMode
    format: Format = Format.REGLAMENTO
    team_names: list[str]
    target: int = 30  # points to win the partido
    malas_max: int = 15  # the last point of malas
    hand_number: int
    hand_kind: str | None = None
    dealer: int
    mano: int | None = None
    pie: int | None = None  # the last to play in the mano or duelo
    phase: Phase | None = None  # of the mano (or current duelo) in progress
    duel: list[int] | None = None  # the two seats of the current duelo de pica-pica
    rounds: list[list[PlayView]] = []
    results: list[int | None] = []  # ronda winners (team), None = parda
    pending: list[PendingView] = []
    envido_calls: list[str] = []
    truco_level: int = 0
    truco_accepted: int = 0
    envido: EnvidoView | None = None
    flor: FlorTableView | None = None  # None: played without flor (1.6)
    rules: RulesView = RulesView()
    pies: list[int | None] = [None, None]  # each team's last to play in the mano or duelo
    stats: list[StatView] = []  # once the partido is over
    player_stats: list[PlayerSummaryView] = []  # the same, one per seat
    declarations: dict[int, int | None] = {}
    result: ResultView | None = None
    senas: list[SenaView] = []
    # Interactive: per seat, the player across a human is looking at (null: a bot, or not
    # known yet). Live, like `senas`: steps leave it empty.
    looks: list[int | None] = []
    # Private to the viewer.
    my_cards: list[CardModel] = []
    # The viewer's tanto from the three cards dealt (11.1), as they see them (Modo Fiesta: a
    # carta trucha counts by its face, Tanto mágico adds 3).
    my_tanto: int | None = None
    actions: list[ActionModel] = []
    # Señas made as moves (strict mode's, and a bot's in either) that this seat noticed; the table
    # shows each once the viewer looks at who made it.
    senas_seen: list[SenaSeenView] = []
    party: PartyView | None = None  # Modo Fiesta
    # Moves as steps, to show one at a time: the steps after the request's `since`, or on
    # arrival (no `since`) the current mano's since the viewer's last move, from `base`.
    steps: list["StepView"] = []
    base: "GameView | None" = None


class StepView(BaseModel):
    """One move (an action or a deal) and what it set off, with the table right after it as
    the viewer saw it (without señas, which are live)."""

    model_config = READ

    index: int
    seat: int | None = None  # who moved; None for a deal
    events: list[EventView]
    view: GameView


GameView.model_rebuild()
