"""Playing a full table hand or a pica-pica hand (caps. 7, 8, 10–13, 15).

`Contest` plays one full table hand (6 players, or 4 two against two) or one duel de pica-pica
(2 players).
`PicaPicaHand` chains the duels of a pica-pica hand (three, or two in 2 v 2).

Both expose the same step API, meant for the UI and for RL self-play:
`actions_for(seat)`, `apply(action, seat)`, `to_act` (the seat the game is waiting for),
`finished` and `points`. `legal_actions()` and `apply(action)` default to `to_act`.

The `GameConfig.mode` decides what players may do:
- Strict: only `to_act` acts. Only the player in turn sings, envido is resolved automatically
  and truthfully, and signals are a free probabilistic action (`ActionKind.SIGNAL`).
- Interactive: several players may act at once. Calls out of turn and their lapsing
  (13.4–13.6), irregular calls and objections (12.3, 12.4), pardon by agreement (10.3, 12.5),
  envido declarations with bluffing (11.4–11.6), claims judged by the engine (11.7, 11.8,
  15.9), cover (8.1), showing cards (9.7), future-duel concessions (15.5) and timed signals
  with interference (15.6).
"""

import copy
import random
from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass, field
from enum import StrEnum
from typing import Literal

from app.truco.cards import Card
from app.truco.config import GameConfig
from app.truco.envido import (
    VALID_DECLARATIONS,
    EnvidoCall,
    can_call,
    provable_tallies,
    said_in_order,
    tally,
)
from app.truco.flor import FLOR_POINTS, FlorCall, FlorResult, FlorState, flor_value
from app.truco.rounds import Play, hand_winner, round_winner
from app.truco.signals import Signal, SignalEvent, SignalSeen
from app.truco.table import duel_order, other, side, team_of
from app.truco.truco import LADDER, TrucoCall, next_call


class ActionKind(StrEnum):
    PLAY = "play"
    ENVIDO = "envido"
    REAL_ENVIDO = "real_envido"
    FALTA_ENVIDO = "falta_envido"
    TRUCO = "truco"
    RETRUCO = "retruco"
    VALE_CUATRO = "vale_cuatro"
    QUIERO = "quiero"
    NO_QUIERO = "no_quiero"
    DECK = "fold"
    TEAM_FOLD = "team_fold"
    SIGNAL = "signal"  # strict mode
    DECLARE = "declare"  # interactive mode from here on
    SON_BUENAS = "son_buenas"
    CLAIM = "claim"
    CHALLENGE = "challenge"
    APOLOGY = "apologize"
    ACCEPT_APOLOGY = "accept_apology"
    COVER = "cover"
    SHOW = "show"
    FLOR = "flor"  # tables that play with flor (app/truco/flor.py)
    CONTRAFLOR = "contraflor"
    CONTRAFLOR_AL_RESTO = "contraflor_al_resto"


ENVIDO_ACTIONS = {
    ActionKind.ENVIDO: EnvidoCall.ENVIDO,
    ActionKind.REAL_ENVIDO: EnvidoCall.REAL_ENVIDO,
    ActionKind.FALTA_ENVIDO: EnvidoCall.FALTA_ENVIDO,
}
TRUCO_ACTIONS = {
    ActionKind.TRUCO: TrucoCall.TRUCO,
    ActionKind.RETRUCO: TrucoCall.RETRUCO,
    ActionKind.VALE_CUATRO: TrucoCall.VALE_CUATRO,
}
FLOR_ACTIONS = {
    ActionKind.FLOR: FlorCall.FLOR,
    ActionKind.CONTRAFLOR: FlorCall.CONTRAFLOR,
    ActionKind.CONTRAFLOR_AL_RESTO: FlorCall.AL_RESTO,
}
_ACTION_FOR = {call: kind for kind, call in (ENVIDO_ACTIONS | TRUCO_ACTIONS).items()}
# Actions that effectively start a duel de pica-pica (15.9).
STARTING_KINDS = {
    ActionKind.PLAY,
    ActionKind.COVER,
    ActionKind.DECK,
    *ENVIDO_ACTIONS,
    *TRUCO_ACTIONS,
    *FLOR_ACTIONS,
}
# Actions that don't close the window to pardon the last call.
_KEEP_PARDON = {ActionKind.APOLOGY, ActionKind.ACCEPT_APOLOGY, ActionKind.SIGNAL, ActionKind.SHOW}


@dataclass(frozen=True)
class Action:
    kind: ActionKind
    card: Card | None = None
    number: int | None = None  # DECLARE
    signal: Signal | None = None  # SIGNAL

    @classmethod
    def play(cls, card: Card) -> "Action":
        return cls(ActionKind.PLAY, card)

    @classmethod
    def declare(cls, number: int) -> "Action":
        return cls(ActionKind.DECLARE, number=number)

    @classmethod
    def signalling(cls, signal: Signal) -> "Action":
        return cls(ActionKind.SIGNAL, signal=signal)


class Phase(StrEnum):
    """The phase of a contest; see `docs/state-machine.md`."""

    PLAYING = "playing"  # the player in turn plays or sings
    ANSWERING = "answering"  # a call sung in turn blocks play until answered (13.2)
    DECLARING = "declaring"  # interactive envido declarations (11.4)
    FINISHED = "finished"  # nobody acts, except interactive claims


class IllegalAction(ValueError):
    pass


@dataclass
class Pending:
    """A call waiting for an answer."""

    family: Literal["envido", "truco"]
    chanter: int
    in_turn: bool = True  # sung by the player in turn: blocks play until answered (13.2)
    irregular: bool = False  # retruco/vale cuatro out of sequence or without the right (12.3)
    envido_before: list[EnvidoCall] = field(default_factory=list)
    # level, accepted, holder, calls sung
    truco_before: tuple[int, int, int | None, tuple[TrucoCall, ...]] = (0, 0, None, ())


@dataclass
class EnvidoResult:
    calls: list[EnvidoCall]
    accepted: bool
    team: int
    points: int
    # seat -> what the table heard (None = son buenas; teammates of the best don't appear).
    # Strict: said in turn from the real tallies (11.5). Interactive: what was declared.
    tallies: dict[int, int | None] = field(default_factory=dict)
    winner_seat: int | None = None
    chanter: int | None = None  # who sang the call that got a no quiero


@dataclass
class Declaration:
    """Interactive envido declarations, from the opener (11.4–11.6).

    The first declares. A player whose team holds the best number stays silent; the others
    declare or say "son buenas" when their turn comes. A player who stayed silent speaks once
    the turn comes round again with their team behind. Each player speaks at most once.
    """

    order: list[int]
    declared: dict[int, int | None] = field(default_factory=dict)
    best: int | None = None  # seat with the winning number so far
    current: int | None = None  # who declares now; None once nobody else has to

    def __post_init__(self) -> None:
        self.current = self.order[0]

    @property
    def best_number(self) -> int:
        return -1 if self.best is None else self.declared[self.best] or 0

    def beats(self, seat: int, number: int) -> bool:
        """`number` said by `seat` beats the best so far; a tie goes to whoever is closer to
        hand (11.6)."""
        if self.best is None:
            return True
        if number != self.best_number:
            return number > self.best_number
        return self.order.index(seat) < self.order.index(self.best)

    def say(self, seat: int, number: int | None) -> None:
        self.declared[seat] = number
        if number is not None and self.beats(seat, number):
            self.best = seat
        self.current = self._next(seat)

    def _next(self, after: int) -> int | None:
        i = self.order.index(after)
        rest = self.order[i + 1 :] + self.order[: i + 1]
        return next(
            (
                s
                for s in rest
                if s not in self.declared
                and (self.best is None or team_of(s) != team_of(self.best))
            ),
            None,
        )


@dataclass
class _Undo:
    """State before the last call, for a pardon by agreement (10.3, 12.5)."""

    team: int
    state: tuple
    proposed: bool = False


class Contest:
    """One full table hand or one duel de pica-pica."""

    _signals: dict[int, int] | None = None  # games pickled before the count read none
    # Seats played by people: a partner's signal never escapes them (their table shows it once they
    # look at who made it), and in interactive mode they see each other's with their own eyes.
    people: frozenset[int] = frozenset()
    flor: FlorState | None = None  # None: the table plays without flor (1.6)
    truco_taken_by: int | None = None  # who sang the truco, retruco... that got a no quiero

    def __init__(
        self,
        seats: Sequence[int],
        hands: Mapping[int, Sequence[Card]],
        *,
        pica_pica: bool,
        scores: tuple[int, int] = (0, 0),
        config: GameConfig | None = None,
        rng: random.Random | None = None,
    ) -> None:
        self.seats = list(seats)  # play order; seats[0] leads
        self.pica_pica = pica_pica
        self.scores = scores  # match score when this contest started
        self.config = config or GameConfig()
        self.rng = rng or random.Random()
        self.dealt = {s: tuple(hands[s]) for s in self.seats}
        self.hands = {s: list(hands[s]) for s in self.seats}
        self.active = set(self.seats)
        self.rounds: list[list[Play]] = [[]]
        self.results: list[int | None] = []  # round winners, None = tie
        self.turn = self.seats[0]
        self.pending: list[Pending] = []
        self.envido_calls: list[EnvidoCall] = []
        self.envido: EnvidoResult | None = None
        self.truco_level = 0  # truco calls made
        self.truco_accepted = 0  # truco calls accepted
        self.truco_holder: int | None = None  # team allowed to raise (12.1)
        self.truco_calls: list[TrucoCall] = []  # the chain sung, for its points (scoring)
        self.points = [0, 0]
        self.winner: int | None = None  # team that won the truco part of the hand
        self.phase = Phase.PLAYING
        self.match_point = False  # a team reached 30 during this contest
        self.started = False  # first effective action made (15.9)
        # Interactive mode.
        self.in_deck: set[int] = set()  # cards put into the deck: the envido can't be proven (8.3)
        self.tapados: set[int] = set()
        self.shown: set[int] = set()
        self.declaration: Declaration | None = None  # set while DECLARING
        self.claims_open = False
        self.claims: list[tuple[int, bool]] = []  # (seat, upheld)
        self.forfeited_to: int | None = None  # every point of this contest goes to this team
        self.interference_by: int | None = None
        self.signal_events: list[SignalEvent] = []
        self._undo: _Undo | None = None
        # Signals noticed by chance: every one in strict mode, and a bot's side of the interactive.
        self._seen: dict[int, list[SignalSeen]] = {}
        self._signals = {}  # signals made as moves by each seat since the last one of the game
        if self.config.scoring.flor:
            self.flor = FlorState()

    @property
    def opener(self) -> int:
        return self.seats[0]

    @property
    def finished(self) -> bool:
        return self.phase is Phase.FINISHED

    @property
    def to_act(self) -> int | None:
        flor = self.flor_turn
        if flor is not None:
            return flor
        match self.phase:
            case Phase.PLAYING:
                return self.turn
            case Phase.ANSWERING:
                answerable = self._answerable()
                assert answerable is not None
                return self._answer(answerable.chanter)
            case Phase.DECLARING:
                assert self.declaration is not None
                return self.declaration.current
            case Phase.FINISHED:
                return None

    @property
    def flor_turn(self) -> int | None:
        """At a table with flor, the seat that must sing theirs or answer a rival's before
        anything else goes on (`app/truco/flor.py`)."""
        f = self.flor
        if f is None or self.phase not in (Phase.PLAYING, Phase.ANSWERING):
            return None
        if f.chanter is not None:
            return self._flor_rival(f.chanter)
        if f.settled or self.results:
            return None
        call = self._answerable()
        if call is None:
            return self.turn if self._owes_flor(self.turn) else None
        # An envido or a truco was sung: every flor goes first, the chanter's side's too.
        order = [*self._after(call.chanter), call.chanter]
        return next((s for s in order if self._owes_flor(s)), None)

    def live_scores(self) -> tuple[int, int]:
        return (self.scores[0] + self.points[0], self.scores[1] + self.points[1])

    def pending_call(self) -> Pending | None:
        """The call that must be answered now, if any."""
        return self._answerable()

    def signals_seen(self, seat: int) -> list[SignalSeen]:
        """The signals `seat` noticed by chance. In interactive mode, the ones a bot made or saw:
        between people they are timed and seen live (`signal_events`)."""
        return list(self._seen.get(seat, []))

    def legal_actions(self, seat: int | None = None) -> list[Action]:
        seat = self.to_act if seat is None else seat
        return [] if seat is None else self.actions_for(seat)

    def actions_for(self, seat: int) -> list[Action]:
        """The legal moves of `seat`: a function of the phase (see `docs/state-machine.md`)."""
        if seat not in self.seats:
            return []
        flor = self.flor_turn
        if flor is not None:
            return self._flor_moves() if seat == flor else []  # both modes: nobody else acts
        if not self.config.interactive and seat != self.to_act:
            # Strict: only the player the game waits for acts; with `signals_off_turn`, the
            # other active players may make signals meanwhile (the rulebook sets no turn for
            # them, 14.4).
            if (
                self.config.signals_off_turn
                and seat in self.active
                and self.phase in (Phase.PLAYING, Phase.ANSWERING)
                and self._can_signal(seat)
            ):
                return [Action.signalling(s) for s in Signal]
            return []
        moves = [Action(ActionKind.CLAIM)] if self._claim_open(seat) else []
        match self.phase:
            case Phase.PLAYING if seat in self.active:
                moves += self._moves_playing(seat)
            case Phase.ANSWERING if seat in self.active:
                moves += self._moves_answering(seat)
            case Phase.DECLARING:
                moves += self._moves_declaring(seat)
        return list(dict.fromkeys(moves))

    def apply(self, action: Action, seat: int | None = None) -> None:
        seat = self.to_act if seat is None else seat
        if seat is None or action not in self.actions_for(seat):
            raise IllegalAction(f"{action} is not legal for seat {seat} now")
        kind = action.kind
        team = team_of(seat)
        if kind in STARTING_KINDS:
            self.started = True
        if kind != ActionKind.SIGNAL:
            self._signals = {}
        if kind in ENVIDO_ACTIONS or kind in TRUCO_ACTIONS:
            self._undo = _Undo(team, self._snapshot())
        elif kind not in _KEEP_PARDON:
            self._undo = None

        if kind == ActionKind.PLAY:
            assert action.card is not None
            self.hands[seat].remove(action.card)
            self.rounds[-1].append((seat, action.card))
            self._lapse_out_of_turn()
            self._advance()
        elif kind in ENVIDO_ACTIONS:
            self._sing_envido(ENVIDO_ACTIONS[kind], seat)
        elif kind in TRUCO_ACTIONS:
            self._sing_truco(LADDER.index(TRUCO_ACTIONS[kind]) + 1, seat)
        elif kind in FLOR_ACTIONS:
            self._sing_flor(FLOR_ACTIONS[kind], seat)
        elif kind in (ActionKind.QUIERO, ActionKind.NO_QUIERO) and self._flor_pending():
            self._settle_flor(accepted=kind == ActionKind.QUIERO)
        elif kind == ActionKind.QUIERO:
            pending = self._take_answerable()
            if pending.family == "envido":
                self._accept_envido()
            else:
                self.truco_accepted = self.truco_level
                self.truco_holder = team
        elif kind == ActionKind.NO_QUIERO:
            pending = self._take_answerable()
            if pending.family == "envido":
                self._resolve_envido(accepted=False, chanter=pending.chanter)
            else:
                self.truco_taken_by = pending.chanter
                self._finish(team_of(pending.chanter), rejected=True)
        elif kind in (ActionKind.DECK, ActionKind.COVER):
            self._leave(seat, into_deck=kind == ActionKind.DECK)
        elif kind == ActionKind.TEAM_FOLD:
            for s in self.seats:
                if team_of(s) == team and s in self.active:
                    self.active.discard(s)
                    self.in_deck.add(s)
            self._fold(team)
        elif kind == ActionKind.SIGNAL:
            assert action.signal is not None
            self._signal(seat, action.signal)
        elif kind in (ActionKind.DECLARE, ActionKind.SON_BUENAS):
            self._declare(seat, action.number)
        elif kind == ActionKind.CLAIM:
            self._claim(seat)
        elif kind == ActionKind.CHALLENGE:
            pending = self._take_answerable()
            self._restore_truco(pending.truco_before)
        elif kind == ActionKind.APOLOGY:
            assert self._undo is not None
            self._undo.proposed = True
        elif kind == ActionKind.ACCEPT_APOLOGY:
            assert self._undo is not None
            self._restore(self._undo.state)
            self._undo = None
        elif kind == ActionKind.SHOW:
            self.shown.add(seat)

        self._settle_calls()
        # The player in turn left the hand: once nothing blocks, the next one plays.
        if self.phase is Phase.PLAYING and self.turn not in self.active:
            self._advance()

    # --- used by PicaPicaHand and Match -------------------------------------------------

    def award_all_to(self, team: int) -> None:
        """Every point at stake in this contest, now and later, goes to `team` (11.7, 15.6)."""
        total = sum(self.points)
        self.points = [0, 0]
        self.forfeited_to = team
        self._award(team, total)

    def annul(self) -> None:
        """The contest counts 0–0 and is not replayed (15.6)."""
        self.points = [0, 0]
        self._enter(Phase.FINISHED)

    def concede(self, seat: int) -> None:
        """`seat` already put their cards into the deck before this duel started (15.5)."""
        self._leave(seat, into_deck=True)

    def close_claims(self) -> None:
        self.claims_open = False

    def record_signal(self, event: SignalEvent) -> None:
        """Interactive mode: a signal made by a participant of this contest."""
        if not self.config.interactive:
            raise IllegalAction("timed signals are only played in interactive mode")
        if event.seat not in self.active:
            raise IllegalAction("only active players can make signals (8.1)")
        if event.target is not None and (
            event.target not in self.seats
            or event.target == event.seat
            or team_of(event.target) != team_of(event.seat)
        ):
            raise IllegalAction("a signal can only be aimed at a teammate at the table")
        self.signal_events.append(event)
        # People watch it happen; a bot has no eyes, so it notices by chance, as in strict mode.
        self._notice(event.seat, event.signal, [s for s in self.seats if s not in self.people])

    def bot_signals(self, seat: int) -> list[Signal]:
        """Interactive mode: the signals a bot may make now, on its turn of a full table hand and as
        many as in strict mode (`signals_per_turn`)."""
        if (
            not self.config.interactive
            or not self.config.partners
            or self.pica_pica
            or seat != self.to_act
            or seat not in self.active
            or self.phase not in (Phase.PLAYING, Phase.ANSWERING)
            or (self._signals or {}).get(seat, 0) >= self.config.signals_per_turn
        ):
            return []
        return list(Signal)

    def bot_signal(self, seat: int, signal: Signal) -> None:
        """Interactive mode: a bot's signal, noticed by chance as a strict one. It isn't timed: a
        person who noticed it sees it when they look at the bot."""
        if signal not in self.bot_signals(seat):
            raise IllegalAction(f"seat {seat} can't make a signal now")
        self._signal(seat, signal)

    def interference(self, team: int) -> None:
        """A player outside this duel interfered (15.6)."""
        if self.interference_by is None:
            self.interference_by = team
            self.award_all_to(other(team))
        elif self.interference_by != team:
            self.annul()

    # --- moves of each phase ------------------------------------------------------------

    def _moves_playing(self, seat: int) -> list[Action]:
        moves: list[Action] = []
        if self.config.interactive:
            moves += self._answers(seat)  # calls out of turn still waiting (13.4)
            moves += self._pardon(seat)
        if seat == self.turn:
            moves += [Action.play(card) for card in self.hands[seat]]
        if self._envido_open():
            moves += self._envido_actions()
        if self.config.interactive:
            if not self._has_pending("truco"):
                moves += self._truco_calls()
        elif self.truco_level == 0 or self.truco_holder == team_of(seat):
            moves += self._truco_raise()  # only the team holding the right raises (12.1)
        return moves + self._anytime(seat)

    def _moves_answering(self, seat: int) -> list[Action]:
        moves = self._answers(seat)
        if self.config.interactive:
            moves += self._pardon(seat)
        if self._envido_open():
            moves += self._envido_actions()  # before a pending truco: envido first (13.6)
        return moves + self._anytime(seat)

    def _moves_declaring(self, seat: int) -> list[Action]:
        d = self.declaration
        assert d is not None
        if seat != d.current:
            return []
        moves = [Action.declare(n) for n in VALID_DECLARATIONS]
        if d.best is not None:
            moves.append(Action(ActionKind.SON_BUENAS))
        return moves

    def _answers(self, seat: int) -> list[Action]:
        """Answers to the call waiting now; any active rival may answer (10.1)."""
        pending = self._answerable()
        if pending is None or team_of(pending.chanter) == team_of(seat):
            return []
        moves = [Action(ActionKind.QUIERO), Action(ActionKind.NO_QUIERO)]
        if pending.family == "envido":
            return moves + self._envido_actions()
        moves += self._truco_calls() if self.config.interactive else self._truco_raise()
        if pending.irregular:
            moves.append(Action(ActionKind.CHALLENGE))  # 12.3
        return moves

    def _pardon(self, seat: int) -> list[Action]:
        """Interactive: the last call can be withdrawn by agreement (10.3, 12.5)."""
        undo, team = self._undo, team_of(seat)
        if undo is None:
            return []
        if undo.team == team and not undo.proposed:
            return [Action(ActionKind.APOLOGY)]
        if undo.team != team and undo.proposed:
            return [Action(ActionKind.ACCEPT_APOLOGY)]
        return []

    def _anytime(self, seat: int) -> list[Action]:
        """Moves an active player has while playing or answering."""
        moves = [Action(ActionKind.DECK)]
        if self.config.interactive:
            moves.append(Action(ActionKind.COVER))
        if not self.pica_pica and self.config.partners:
            moves.append(Action(ActionKind.TEAM_FOLD))
        if self.config.interactive and seat not in self.shown:
            moves.append(Action(ActionKind.SHOW))
        if self._can_signal(seat):
            moves += [Action.signalling(s) for s in Signal]  # strict: up to signals_per_turn a turn
        return moves

    def _can_signal(self, seat: int) -> bool:
        """Strict: signals are free moves, `signals_per_turn` per seat between two moves of the
        game (14.4)."""
        made = (self._signals or {}).get(seat, 0)
        return (
            not self.config.interactive
            and self.config.partners
            and made < self.config.signals_per_turn
        )

    # --- transitions ------------------------------------------------------------------

    def _enter(self, phase: Phase) -> None:
        self.phase = phase
        if phase is not Phase.DECLARING:
            self.declaration = None
        if phase is Phase.FINISHED:
            self.pending.clear()  # e.g. 30 reached: pending calls have no effect (11.10)

    def _settle_calls(self) -> None:
        """While playing or answering: a call sung in turn blocks play until answered (13.2)."""
        if self.phase in (Phase.PLAYING, Phase.ANSWERING):
            blocking = any(p.in_turn for p in self.pending)
            self._enter(Phase.ANSWERING if blocking else Phase.PLAYING)

    # --- strict mode ------------------------------------------------------------------

    def _signal(self, seat: int, signal: Signal) -> None:
        """A signal made as a move: counted for the turn, and noticed by chance."""
        self._signals = {**(self._signals or {}), seat: (self._signals or {}).get(seat, 0) + 1}
        self._notice(seat, signal, self.seats)

    def _notice(self, seat: int, signal: Signal, observers: Iterable[int]) -> None:
        """Each teammate across the table notices the signal with probability p (a person always
        does), each rival across it with probability q, and whoever notices it misreads it as one
        of the other signals with probability e (a transmission error; no draw when e is 0). In a
        duel the rival is the only observer."""
        round, n = len(self.results), self.config.players
        for observer in observers:
            if observer == seat:
                continue
            if not self.pica_pica and side(observer, n) == side(seat, n):
                continue  # only faces across the table can be seen (14.4)
            same_team = team_of(observer) == team_of(seat)
            if same_team:
                chance = 1.0 if observer in self.people else self.config.signal_notice_p
            else:
                chance = self.config.signal_leak_q
            if self.rng.random() < chance:
                read = signal
                error = self.config.signal_error_e
                if error > 0 and self.rng.random() < error:
                    others = [s for s in Signal if s != signal]
                    read = others[self.rng.randrange(len(others))]
                self._seen.setdefault(observer, []).append(SignalSeen(seat, read, round))

    # --- interactive mode ---------------------------------------------------------------

    def _truco_calls(self) -> list[Action]:
        """Interactive: any higher level may be sung; skipping one is irregular (12.3)."""
        return [Action(_ACTION_FOR[c]) for c in LADDER[self.truco_level :]]

    def _accept_envido(self) -> None:
        if not self.config.interactive:
            self._resolve_envido(accepted=True, chanter=-1)
            return
        self.declaration = Declaration([s for s in self.seats if s in self.active])
        self._enter(Phase.DECLARING)

    def _declare(self, seat: int, number: int | None) -> None:
        """First number said counts (11.4); a tie goes to whoever is closer to the opener (11.6)."""
        d = self.declaration
        assert d is not None
        d.say(seat, number)
        if d.current is not None:
            return
        assert d.best is not None
        self._enter(Phase.PLAYING)  # settled into ANSWERING if a truco still waits
        team = team_of(d.best)
        points = self._envido_value(accepted=True, team=team)
        self.envido = EnvidoResult(list(self.envido_calls), True, team, points, d.declared, d.best)
        self.claims_open = True
        self._award(team, points)

    def _claim_open(self, seat: int) -> bool:
        return (
            self.claims_open
            and self.forfeited_to is None
            and team_of(seat) not in {team_of(s) for s, _ in self.claims}
        )

    def _claim(self, seat: int) -> None:
        """The engine as referee checks the envido declarations against the cards (11.7, 11.8)."""
        e = self.envido
        assert e is not None and e.winner_seat is not None
        team = team_of(seat)
        if team != e.team:
            declared = e.tallies[e.winner_seat]
            # The winner must show cards making exactly that number; not if they are in the deck.
            upheld = e.winner_seat in self.in_deck or declared not in self._provable(e.winner_seat)
        else:
            # A loser's false number only counts if their cards ended up exposed.
            upheld = any(
                team_of(s) != team
                and n is not None
                and self._fully_exposed(s)
                and n not in self._provable(s)
                for s, n in e.tallies.items()
            )
        self.claims.append((seat, upheld))
        if upheld:
            self.award_all_to(team)

    def _provable(self, seat: int) -> set[int]:
        """The numbers `seat`'s cards can show (11.7)."""
        return provable_tallies(self.dealt[seat])

    def _fully_exposed(self, seat: int) -> bool:
        played = sum(1 for round in self.rounds for s, _ in round if s == seat)
        return seat in self.shown or played == len(self.dealt[seat])

    def _lapse_out_of_turn(self) -> None:
        """Playing a card makes unanswered calls out of turn lapse (13.5)."""
        for pending in [p for p in self.pending if not p.in_turn]:
            self.pending.remove(pending)
            if pending.family == "envido":
                self.envido_calls = list(pending.envido_before)
            else:
                self._restore_truco(pending.truco_before)

    def _snapshot(self) -> tuple:
        return copy.deepcopy(
            (
                self.pending,
                self.envido_calls,
                self.truco_level,
                self.truco_accepted,
                self.truco_holder,
                self.truco_calls,
            )
        )

    def _restore(self, state: tuple) -> None:
        (
            self.pending,
            self.envido_calls,
            self.truco_level,
            self.truco_accepted,
            self.truco_holder,
            self.truco_calls,
        ) = copy.deepcopy(state)

    def _restore_truco(self, before: tuple[int, int, int | None, tuple[TrucoCall, ...]]) -> None:
        self.truco_level, self.truco_accepted, self.truco_holder, calls = before
        self.truco_calls = list(calls)

    def _truco_state(self) -> tuple[int, int, int | None, tuple[TrucoCall, ...]]:
        return (self.truco_level, self.truco_accepted, self.truco_holder, tuple(self.truco_calls))

    # --- shared -----------------------------------------------------------------------

    def _after(self, seat: int) -> list[int]:
        i = self.seats.index(seat)
        n = len(self.seats)
        return [self.seats[(i + k) % n] for k in range(1, n)]

    def _answer(self, chanter: int) -> int:
        return next(
            s for s in self._after(chanter) if s in self.active and team_of(s) != team_of(chanter)
        )

    def _answerable(self) -> Pending | None:
        """The call to answer now: a pending envido goes first (11.11, 13.6)."""
        envido = [p for p in self.pending if p.family == "envido"]
        return envido[-1] if envido else (self.pending[-1] if self.pending else None)

    def _has_pending(self, family: str) -> bool:
        return any(p.family == family for p in self.pending)

    def _take_answerable(self) -> Pending:
        pending = self._answerable()
        assert pending is not None
        self.pending.remove(pending)
        return pending

    def _envido_open(self) -> bool:
        """Envido can be sung during the first round, before any truco is accepted (11.2), and
        not after a flor, which voids it."""
        if self.flor is not None and self.flor.sung:
            return False
        return not self.envido_calls and not self.results and self.truco_accepted == 0

    def _envido_actions(self) -> list[Action]:
        return [Action(_ACTION_FOR[c]) for c in EnvidoCall if can_call(self.envido_calls, c)]

    def _truco_raise(self) -> list[Action]:
        call = next_call(self.truco_level)
        return [Action(_ACTION_FOR[call])] if call else []

    def _sings_in_turn(self, seat: int) -> bool:
        """Strict: every call is in turn. Interactive: sung by the player in turn (13.1)."""
        return not self.config.interactive or seat == self.turn

    def _sing_envido(self, call: EnvidoCall, seat: int) -> None:
        existing = next((p for p in self.pending if p.family == "envido"), None)
        if existing:
            existing.chanter = seat  # a raise answers the previous call
            # Raised by the player in turn: a call en turn, it blocks play (13.2).
            existing.in_turn = existing.in_turn or self._sings_in_turn(seat)
        else:
            self.pending.append(
                Pending(
                    "envido", seat, self._sings_in_turn(seat), envido_before=list(self.envido_calls)
                )
            )
        self.envido_calls.append(call)

    def _sing_truco(self, level: int, seat: int) -> None:
        team = team_of(seat)
        existing = next((p for p in self.pending if p.family == "truco"), None)
        if existing and team_of(existing.chanter) != team:
            # Raising as an answer accepts the previous level.
            previous = self.truco_level
            self.truco_accepted = previous
            self.truco_holder = team
            existing.chanter = seat
            existing.in_turn = existing.in_turn or self._sings_in_turn(seat)  # 13.2
            existing.irregular = level != previous + 1
            existing.truco_before = (previous, previous, team, tuple(self.truco_calls))
        else:
            without_right = self.truco_level > 0 and self.truco_holder != team
            self.pending.append(
                Pending(
                    "truco",
                    seat,
                    self._sings_in_turn(seat),
                    irregular=level != self.truco_level + 1 or without_right,
                    truco_before=self._truco_state(),
                )
            )
        self.truco_level = level
        self.truco_calls.append(LADDER[level - 1])

    def envido_stakes(self) -> tuple[tuple[int, int], int, int] | None:
        """While an envido call waits for an answer: what quiero is worth if each team wins
        it, what no quiero gives the chanter's team, and that team (Annex B.2/B.3, 11.9)."""
        pending = next((p for p in self.pending if p.family == "envido"), None)
        if pending is None or not self.envido_calls:
            return None
        team = team_of(pending.chanter)
        quiero = (
            self._envido_value(accepted=True, team=0),
            self._envido_value(accepted=True, team=1),
        )
        return quiero, self._envido_value(accepted=False, team=team), team

    def _envido_value(self, *, accepted: bool, team: int) -> int:
        return self.config.scoring.envido_points(
            self.envido_calls,
            accepted,
            pica_pica=self.pica_pica,
            scores=self.live_scores(),
            winner=team,
        )

    def _resolve_envido(self, *, accepted: bool, chanter: int) -> None:
        if accepted:
            contenders = [s for s in self.seats if s in self.active]
            real = {s: tally(self.dealt[s]) for s in contenders}
            # Declared from the opener (11.4–11.6): only what the table would hear, so a tally
            # kept quiet is never revealed (11.5). The winner is the real best tally's team.
            tallies: dict[int, int | None]
            tallies, winner = said_in_order(contenders, real)
            winner_seat: int | None = winner
            team = team_of(winner)
        else:
            tallies, winner_seat, team = {}, None, team_of(chanter)
        points = self._envido_value(accepted=accepted, team=team)
        self.envido = EnvidoResult(
            list(self.envido_calls),
            accepted,
            team,
            points,
            tallies,
            winner_seat,
            None if accepted else chanter,
        )
        self._award(team, points)

    # --- flor -------------------------------------------------------------------------

    def _owes_flor(self, seat: int) -> bool:
        """`seat` holds a flor it hasn't sung, and hasn't played yet."""
        assert self.flor is not None
        return (
            seat in self.active
            and seat not in self.flor.sung
            and all(s != seat for s, _ in self.rounds[0])
            and flor_value(self.dealt[seat]) is not None
        )

    def _flores(self) -> dict[int, int]:
        """The flores of the players still in the hand, from the opener on."""
        values = {s: flor_value(self.dealt[s]) for s in self.seats if s in self.active}
        return {s: v for s, v in values.items() if v is not None}

    def _flor_rival(self, chanter: int) -> int | None:
        """The first rival after `chanter` with a flor, who answers theirs."""
        flores = self._flores()
        return next(
            (s for s in self._after(chanter) if s in flores and team_of(s) != team_of(chanter)),
            None,
        )

    def _flor_pending(self) -> bool:
        return self.flor is not None and self.flor.chanter is not None

    def _flor_moves(self) -> list[Action]:
        assert self.flor is not None
        if self.flor.chanter is None:
            return [Action(ActionKind.FLOR)]  # singing it is not a choice
        no_quiero = Action(ActionKind.NO_QUIERO)
        al_resto = Action(ActionKind.CONTRAFLOR_AL_RESTO)
        match self.flor.calls[-1]:
            case FlorCall.FLOR:
                return [no_quiero, Action(ActionKind.CONTRAFLOR), al_resto]
            case FlorCall.CONTRAFLOR:
                return [Action(ActionKind.QUIERO), no_quiero, al_resto]
            case FlorCall.AL_RESTO:
                return [Action(ActionKind.QUIERO), no_quiero]

    def _sing_flor(self, call: FlorCall, seat: int) -> None:
        f = self.flor
        assert f is not None
        f.calls.append(call)
        f.chanter = seat
        if call != FlorCall.FLOR:
            return
        f.sung.append(seat)
        # The envido of this hand is void, even one already sung.
        self.pending = [p for p in self.pending if p.family != "envido"]
        self.envido_calls = []
        if self._flor_rival(seat) is None:
            self._pay_flor(FlorResult(f.calls, False, team_of(seat), FLOR_POINTS, chanter=seat))

    def _settle_flor(self, *, accepted: bool) -> None:
        """The answer to a rival's flor: the best one wins, or the chanters take the refusal."""
        f = self.flor
        assert f is not None and f.chanter is not None
        f.settled = True
        flores = self._flores()
        winner = value = None
        team = team_of(f.chanter)
        if accepted:
            winner = max(flores, key=lambda s: flores[s])  # a tie: the first from the opener (11.6)
            value, team = flores[winner], team_of(winner)
        points = self._flor_value(accepted=accepted, team=team)
        chanter = None if accepted else f.chanter
        self._pay_flor(FlorResult(f.calls, accepted, team, points, winner, value, chanter))

    def _pay_flor(self, result: FlorResult) -> None:
        assert self.flor is not None
        self.flor.results.append(result)
        self.flor.calls = []
        self.flor.chanter = None
        self._award(result.team, result.points)

    def _flor_value(self, *, accepted: bool, team: int) -> int:
        assert self.flor is not None
        return self.config.scoring.flor_points(
            self.flor.calls,
            accepted,
            pica_pica=self.pica_pica,
            scores=self.live_scores(),
            winner=team,
            flores=len(self._flores()),
        )

    def flor_stakes(self) -> tuple[tuple[int, int], int] | None:
        """While a contraflor waits for an answer: what quiero is worth if each team wins it, and
        what no quiero gives the chanter's team."""
        f = self.flor
        if f is None or f.chanter is None or f.calls[-1] == FlorCall.FLOR:
            return None
        quiero = (
            self._flor_value(accepted=True, team=0),
            self._flor_value(accepted=True, team=1),
        )
        return quiero, self._flor_value(accepted=False, team=team_of(f.chanter))

    def _leave(self, seat: int, *, into_deck: bool) -> None:
        """Folding or cover: one player leaving is not the team's answer in full table (8.5)."""
        self.active.discard(seat)
        (self.in_deck if into_deck else self.tapados).add(seat)
        team = team_of(seat)
        if not any(team_of(s) == team for s in self.active):
            self._fold(team)

    def _advance(self) -> None:
        played = {s for s, _ in self.rounds[-1]}
        for s in self._after(self.turn):
            if s in self.active and s not in played:
                self.turn = s
                return
        self._close_round()

    def _close_round(self) -> None:
        winner, starter = round_winner(self.rounds[-1], team_of)
        self.results.append(winner)
        decided = hand_winner(self.results, team_of(self.opener))
        if decided is not None:
            self._finish(decided)
            return
        # After a tie the hand starts (7.6); an inactive starter passes to their right (7.4).
        nxt = self.opener if winner is None else starter
        if nxt not in self.active:
            nxt = next(s for s in self._after(nxt) if s in self.active)
        self.turn = nxt
        self.rounds.append([])

    def _fold(self, team: int) -> None:
        """A whole team left the hand: pending calls count as rejected (8.5, 15.7)."""
        early = self._left_early(team)
        self.truco_taken_by = next(
            (p.chanter for p in self.pending if p.family == "truco" and team_of(p.chanter) != team),
            None,
        )
        while self.pending and not self.finished:
            pending = self.pending.pop()
            if pending.family == "envido" and team_of(pending.chanter) != team:
                self._resolve_envido(accepted=False, chanter=pending.chanter)
        if not self.finished:
            # Their own truco, with nobody to take it back from, is no call refused.
            self._finish(other(team), rejected=self.truco_taken_by is not None, early=early)

    def _left_early(self, team: int) -> bool:
        """`team` leaves before playing a card, with nothing sung in the hand: a table may count
        it double (`Scoring.early_fold`)."""
        return (
            not self.truco_calls
            and not self.envido_calls
            and not (self.flor is not None and self.flor.sung)
            and all(team_of(s) != team for round in self.rounds for s, _ in round)
        )

    def _finish(self, team: int, *, rejected: bool = False, early: bool = False) -> None:
        """`rejected`: the last truco call was not accepted (scored as its chain's no quiero)."""
        self.winner = team
        self._enter(Phase.FINISHED)
        scoring = self.config.scoring
        accepted = [c for c in self.truco_calls if LADDER.index(c) < self.truco_accepted]
        if rejected and self.truco_calls:
            points = scoring.truco_no_quiero(self.truco_calls)
        else:
            points = scoring.truco_quiero(accepted)
        if early:
            points = max(points, scoring.early_fold)
        self._award(team, points)

    def _award(self, team: int, points: int) -> None:
        if self.forfeited_to is not None:
            team = self.forfeited_to
        self.points[team] += points
        if self.pica_pica and self.config.scoring.by_difference:
            return  # only the whole pica-pica hand scores
        if self.live_scores()[team] >= self.config.scoring.target:
            # The match ends right away; pending calls have no effect (11.10).
            self.match_point = True
            self._enter(Phase.FINISHED)


class PicaPicaHand:
    """Successive duels: 1 vs 1, 2 vs 2, 3 vs 3, with no new deal in between (15.2–15.4).

    Two against two plays two: 1 vs 1 and 2 vs 2.
    """

    people: frozenset[int] = frozenset()  # as in `Contest`, for each duel

    def __init__(
        self,
        hands: Mapping[int, Sequence[Card]],
        opener: int,
        scores: tuple[int, int] = (0, 0),
        config: GameConfig | None = None,
        rng: random.Random | None = None,
    ) -> None:
        self.hands = hands
        self.scores = scores
        self.config = config or GameConfig()
        self.rng = rng or random.Random()
        self.pairs = duel_order(opener, self.config.players)
        self.duels: list[Contest] = []
        self.conceded: set[int] = set()  # future-duel players who joined the deck (15.5)
        self.finished = False
        self.match_point = False
        self._start_next()

    @property
    def current(self) -> Contest:
        return self.duels[-1]

    @property
    def points(self) -> list[int]:
        """What the hand gives each team so far, as the table scores it (`PicaPicaRule`)."""
        return list(self._given(self.duels))

    def _given(self, duels: Sequence[Contest]) -> tuple[int, int]:
        won = (sum(d.points[0] for d in duels), sum(d.points[1] for d in duels))
        return self.config.scoring.pica_pica_points(won)

    @property
    def phase(self) -> Phase:
        return Phase.FINISHED if self.finished else self.current.phase

    @property
    def to_act(self) -> int | None:
        return None if self.finished else self.current.to_act

    def live_scores(self) -> tuple[int, int]:
        points = self.points
        return (self.scores[0] + points[0], self.scores[1] + points[1])

    def _target_reached(self) -> bool:
        """A team reached the target in the middle of the hand (15.1), which can't happen when
        only the difference counts."""
        scoring = self.config.scoring
        return not scoring.by_difference and max(self.live_scores()) >= scoring.target

    def legal_actions(self, seat: int | None = None) -> list[Action]:
        seat = self.to_act if seat is None else seat
        return [] if seat is None else self.actions_for(seat)

    def actions_for(self, seat: int) -> list[Action]:
        if self.finished:
            return []
        duel = self._duel_index(seat)
        now = len(self.duels) - 1
        if duel == now:
            return self.current.actions_for(seat)
        if duel < now:
            return self.duels[duel].actions_for(seat)  # claims until the next one starts (15.9)
        if duel > now and self.config.interactive and seat not in self.conceded:
            return [Action(ActionKind.DECK)]
        return []

    def apply(self, action: Action, seat: int | None = None) -> None:
        if self.finished:
            raise IllegalAction("the pica-pica hand is over")
        seat = self.to_act if seat is None else seat
        if seat is None or action not in self.actions_for(seat):
            raise IllegalAction(f"{action} is not legal for seat {seat} now")
        duel = self._duel_index(seat)
        now = len(self.duels) - 1
        if duel == now:
            self.current.apply(action, seat)
        elif duel < now:
            claimed = self.duels[duel]
            claimed.apply(action, seat)
            if claimed.claims and claimed.claims[-1][1]:
                self._after_claim()  # upheld: the points moved
        else:
            self.conceded.add(seat)
        self._settle()

    def record_signal(self, event: SignalEvent) -> int | None:
        """Interactive signals. Returns the team that interfered, if any (15.6, C.3)."""
        if event.seat in self.current.seats:
            self.current.record_signal(event)
            return None
        team = team_of(event.seat)
        self.current.interference(team)
        self._settle()
        return team

    def close_claims(self) -> None:
        for duel in self.duels:
            duel.close_claims()

    def _duel_index(self, seat: int) -> int:
        return next(i for i, pair in enumerate(self.pairs) if seat in pair)

    def _settle(self) -> None:
        if self.current.started:
            # Claims close once the next duel starts (15.9); a duel settled by concessions
            # never starts, so close every earlier one, not just the last.
            for duel in self.duels[:-1]:
                duel.close_claims()
        if self.current.finished:
            self._after_duel()

    def _after_duel(self) -> None:
        if self.current.match_point or self._target_reached():
            # A team reached 30: the remaining duels are not played (15.1).
            self.finished = self.match_point = True
        elif len(self.duels) == len(self.pairs):
            self.finished = True
        else:
            self._start_next()

    def _after_claim(self) -> None:
        if self._target_reached():
            self.finished = self.match_point = True
        elif not self.current.started:
            # The next duel hasn't started, but somebody may have meddled in it (15.6).
            before = self._given(self.duels[:-1])
            self.current.scores = (self.scores[0] + before[0], self.scores[1] + before[1])

    def seat_people(self, people: frozenset[int]) -> None:
        """Which seats are played by people, for the duel on the table and the ones to come."""
        self.people = people
        self.current.people = people

    def _start_next(self) -> None:
        pair = self.pairs[len(self.duels)]
        duel = Contest(
            pair,
            {s: self.hands[s] for s in pair},
            pica_pica=True,
            scores=self.live_scores(),
            config=self.config,
            rng=self.rng,
        )
        duel.people = self.people
        self.duels.append(duel)
        conceded = [s for s in pair if s in self.conceded]
        if len(conceded) == 2:
            duel.annul()
        elif conceded:
            duel.concede(conceded[0])
        if duel.finished:
            self._after_duel()
