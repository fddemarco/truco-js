"""Game sessions: a `Match` shared by human seats (with tokens) and bots.

A client may hold several seat tokens: one device for every human seat is local multiplayer;
one token per device is online multiplayer. After every move the bots whose turn it is play
right away. Between hands the table deals by itself at `deal_at` (`tick`, called by
app/games/registry.py on every request); nobody cuts (the cut is left out). Whoever created
the game holds the host token, which can free a seat whose player lost their token
(`reset_seat`).

The session knows nothing about storage: app/games/registry.py loads it from the database
for every request and saves it back (`__getstate__` leaves out the lock and the steps, which
are stored one row each).
"""

import random
from collections.abc import Sequence

import structlog

from app.bots.settings import PRESETS, BotSettings
from app.bots.strategy import choose_action
from app.games import platform
from app.games.characters import draw_team_names
from app.games.platform import Forbidden, GameError, TableGame

# Games and steps stored before the platform was split out name these classes here, and
# unpickling looks them up by that name.
from app.games.platform import Seat as Seat
from app.games.platform import Step as Step
from app.games.schemas import (
    BotState,
    EventView,
    FixedDeals,
    GameSpeed,
    GameView,
)
from app.games.stats import BAD_CARD, ENVIDO_CALLS, MatchLog
from app.games.views import (
    MAX_EVENTS,
    build_view,
    card_model,
    steps_for,
)
from app.truco.cards import Card, Suit
from app.truco.codes import (
    SIGNAL_BASE,
    SIGNALS,
    card_id,
    card_of,
    legal_by_code,
    signal_code,
    sim_code,
)
from app.truco.config import GameConfig, RuleMode
from app.truco.envido import PICA_PICA_FALTA_ENVIDO, tally
from app.truco.flor import FlorResult
from app.truco.hand import (
    FLOR_ACTIONS,
    Action,
    ActionKind,
    Contest,
    IllegalAction,
    Phase,
    PicaPicaHand,
)
from app.truco.match import Match, MatchError, MatchResult
from app.truco.rounds import Play, round_winner
from app.truco.scoring import FaltaRule
from app.truco.signals import BodySpot, Signal, SignalEvent
from app.truco.table import seats_across, team_of

log = structlog.get_logger("game")

# How long the table waits before dealing the next hand (ms), by the game's speed: a pause to
# read the result, longer in interactive mode, where claims stay open until the next deal
# (11.7), so even an instant game leaves them a moment there.
DEAL_WAIT_MS: dict[GameSpeed, int] = {"normal": 3000, "fast": 1500, "instant": 0}
INTERACTIVE_DEAL_WAIT_MS: dict[GameSpeed, int] = {"normal": 6000, "fast": 3000, "instant": 1500}
# The most a duel gives one team in the client-side bots' sims: a falta envido (15.8) and a
# vale cuatro.
SIM_DUEL_MAX = PICA_PICA_FALTA_ENVIDO + 4


# The server's bot that plays for a client-side bot when its sim can't (ADR 0010).
FALLBACK = PRESETS[0].settings
# Moves only the interactive rules have, which the server's bot answers for a client-side one.
SERVER_KINDS = {ActionKind.DECLARE, ActionKind.ACCEPT_APOLOGY, ActionKind.CHALLENGE}


def _said(contest: Contest | None, players: int = 2) -> list[int]:
    """Each seat's tally as the table heard it once the envido was accepted (11.5); -1 for
    "son buenas", silence or no envido, as the sim keeps it."""
    said = [-1] * players
    e = contest.envido if contest is not None else None
    if e is not None and e.accepted:
        for seat, tally in e.tallies.items():
            if tally is not None:
                said[seat] = tally
    return said


def _duels(hand: Contest | PicaPicaHand | None) -> list[Contest]:
    if isinstance(hand, PicaPicaHand):
        return list(hand.duels)
    return [hand] if hand is not None else []


class GameSession(TableGame[GameView]):
    """A truco match at the table: a `Match` played by the platform's seats."""

    game = "truco"
    # A lesson's cards (`FixedDeals`). Games saved before it have none.
    deals: FixedDeals | None = None

    def __init__(
        self,
        game_id: str,
        config: GameConfig,
        seats: list[Seat],
        rng: random.Random | None = None,
        team_names: tuple[str, str] | None = None,
        speed: GameSpeed = "normal",
        deals: FixedDeals | None = None,
    ) -> None:
        if len(seats) != config.players:
            raise GameError(f"this match needs {config.players} seats")
        super().__init__(game_id, seats, speed)
        self.config = config
        self.rng = rng or random.Random()
        self.team_names = team_names or draw_team_names(self.rng)
        self.deals = deals
        self.match = Match(deals.dealer if deals else None, rng=self.rng, config=config)
        self.stats_log = MatchLog()
        self._contest: Contest | None = None  # last contest shown, kept between hands
        self._announced: MatchResult | None = None  # the result last put in the log
        # The hand so far in the sim's codes, for client-side bots: (seat, code) for every move.
        self.sim_moves: list[tuple[int, int]] = []

    # --- requests -------------------------------------------------------------------

    def act(
        self, token: str, action: Action, look: int | None = None, since: int | None = None
    ) -> GameView:
        with self.lock:
            seat = self._seen(token, look)
            self._check_running()
            self._apply(seat, action)
            self._run_bots()
            self._touch()
            return self._view(seat, look, since)

    def signal(
        self,
        token: str,
        signal: Signal,
        spot: BodySpot,
        duration_ms: int,
        target: int | None,
        look: int | None = None,
        since: int | None = None,
    ) -> GameView:
        with self.lock:
            seat = self._seen(token, look)
            if self.ended is not None:
                raise GameError("the game is over")
            warnings = list(self.match.warnings)
            hands = len(self.match.history)
            try:
                event = SignalEvent(seat, signal, spot, platform.now_ms(), duration_ms, target)
                self.match.signal(event)
            except (ValueError, MatchError) as e:
                log.warning("game.signal_rejected", game_id=self.id, seat=seat, reason=str(e))
                raise GameError(str(e)) from e
            log.info("game.signal", game_id=self.id, seat=seat, duration_ms=duration_ms)
            self.stats_log.move(seat, "signal")
            for team in (0, 1):
                if self.match.warnings[team] > warnings[team]:
                    self._event(EventView(seat=seat, kind="interference"))
                    log.warning("game.interference", game_id=self.id, seat=seat, team=team)
            self._after_change(hands)
            self.stats_log.score(_duels(self.table_hand()))
            if self._step_events:
                self._commit(seat)
            self._run_bots()
            self._touch()
            return self._view(seat, look, since)

    def bot_state(self, token: str) -> BotState:
        """What a client-side bot's seat knows of the hand, in the sim's codes."""
        with self.lock:
            seat = self._seen(token)
            return self._bot_state(seat)

    def bot_act(self, token: str, wanted: int | None, then: Sequence[str] = ()) -> BotState:
        """A client-side bot moves (a sim code); the host's browser sends it. None: its sim
        can't replay the hand, so the server's bot makes this move for it. If the turn
        passes to a client-side bot whose token is in `then`, its state comes along."""
        with self.lock:
            seat = self._seen(token)
            hand = self.match.hand
            if self.finished or not self.started or hand is None or hand.to_act != seat:
                raise GameError("not this seat's turn")
            if wanted is None:
                if self.seats[seat].client_bot is None:
                    raise Forbidden("not a client-side bot's seat")
                self._bot_move(seat)
            else:
                signal = self._bot_signal(seat, wanted)
                action = legal_by_code(hand.legal_actions(seat), wanted)
                if signal is not None:
                    self._make_bot_signal(seat, signal)
                elif action is not None:
                    self._apply(seat, action)
                else:
                    raise GameError(f"illegal move {wanted}")
            self._run_bots()
            self._touch()
            state = self._bot_state(seat)
            turn = state.to_act
            if turn is not None and turn != seat:
                other = self.seats[turn]
                if other.client_bot is not None and other.token in then:
                    state.next = self._bot_state(turn)
            return state

    def _bot_signal(self, seat: int, wanted: int) -> Signal | None:
        """The interactive signal a client-side bot asks for with a sim code, if it may make it."""
        contest = self._sim_contest(seat)
        if contest is None or self.seats[seat].client_bot is None:
            return None
        return next((s for s in contest.bot_signals(seat) if signal_code(s) == wanted), None)

    def _make_bot_signal(self, seat: int, signal: Signal) -> None:
        """Interactive: a bot's signal is no move of the game, like a person's, so it has no event
        and no step. The sims keep it as their own (`_bot_state`)."""
        contest = self._sim_contest(seat)
        assert contest is not None
        contest.bot_signal(seat, signal)
        self.sim_moves.append((seat, signal_code(signal)))
        self.stats_log.move(seat, "signal")
        log.info("game.bot_signal", game_id=self.id, seat=seat)

    def _bot_state(self, seat: int) -> BotState:
        if self.seats[seat].client_bot is None:
            raise Forbidden("not a client-side bot's seat")
        hand = self.match.hand
        contest = self._sim_contest(seat)
        duel = contest is not None and contest.pica_pica
        to_act = hand.to_act if hand is not None and not self.finished else None
        legal = hand.legal_actions(seat) if hand is not None and to_act == seat else []
        signals = contest.bot_signals(seat) if contest and to_act == seat else []
        return BotState(
            seat=seat,
            version=self.version,
            target=self.config.scoring.target,
            to_act=to_act,
            finished=self.finished,
            opener=contest.opener if contest else None,
            score=self._sim_score(contest),
            hand=[card_id(c) for c in contest.dealt[seat]] if contest else [],
            # Others' signals are private: only what this seat noticed, in `seen`. A duel's sim
            # has none.
            moves=[
                [s, c]
                for s, c in self.sim_moves
                if s in contest.seats and (c < SIGNAL_BASE or (s == seat and not duel))
            ]
            if contest
            else [],
            points=list(contest.points) if contest else [0, 0],
            said=_said(contest, self.config.players),
            players=self.config.players,
            seen=[[x.seat, SIGNALS.index(x.signal), x.round] for x in contest.signals_seen(seat)]
            if contest and not duel
            else [],
            mates={
                s: [card_id(c) for c in contest.dealt[s]]
                for s in contest.seats
                if s != seat and s % 2 == seat % 2 and self.seats[s].client_bot is not None
            }
            if contest and not duel
            else {},
            legal=sorted(
                [
                    c
                    for a in legal
                    if (c := sim_code(a)) is not None and (c < SIGNAL_BASE or not duel)
                ]
                + [signal_code(s) for s in signals]
            ),
            duel=sorted(contest.seats, key=team_of) if contest and duel else [],
            falta=self._sim_falta(contest),
            flor=contest is not None and contest.flor is not None and bool(contest.flor.sung),
        )

    def _sim_score(self, contest: Contest | None) -> list[int]:
        """`BotState.score`. Where a pica-pica hand scores the difference, no duel ends the
        match, but a sim's would: both teams are told a score far enough from the target,
        with the same lead."""
        if contest is None:
            return list(self.match.score)
        scoring = self.config.scoring
        if not contest.pica_pica or not scoring.by_difference:
            return list(contest.scores)
        excess = max(0, max(contest.scores) + SIM_DUEL_MAX - (scoring.target - 1))
        return [max(0, s - excess) for s in contest.scores]

    def _sim_falta(self, contest: Contest | None) -> int:
        """`BotState.falta`: the table's falta envido for the bots' sims."""
        if contest is not None and contest.pica_pica:
            return PICA_PICA_FALTA_ENVIDO
        scoring = self.config.scoring
        if scoring.falta == FaltaRule.MATCH:
            return -1
        if scoring.falta == FaltaRule.LEADER:
            return scoring.target - max(contest.scores if contest else self.match.score)
        return 0

    def _sim_contest(self, seat: int) -> Contest | None:
        """The hand or duel `seat` is playing, if the client-side bots' sims can hold it. Otherwise
        the server plays for them, and their browser is told nothing."""
        hand = self.match.hand
        contest = hand.current if isinstance(hand, PicaPicaHand) else hand
        if contest is None or seat not in contest.seats:
            return None
        if contest.flor_turn is not None:
            return None  # singing a flor or answering one: the sims have none
        return contest

    # --- what's on the table ------------------------------------------------------------

    def table_hand(self) -> Contest | PicaPicaHand | None:
        """The hand in progress, or the last one, kept on the table until the next deal."""
        m = self.match
        if m.hand is not None:
            return m.hand
        return m.last_hand if self._contest is not None else None

    def contest(self) -> Contest | None:
        """The hand (or duel de pica-pica) in progress, or the last one shown."""
        hand = self.match.hand
        if isinstance(hand, PicaPicaHand):
            return hand.current
        return hand if hand is not None else self._contest

    def cards_of(self, seat: int) -> list[Card]:
        hand = self.match.hand
        if isinstance(hand, PicaPicaHand):
            for duel in hand.duels:
                if seat in duel.seats:
                    return list(duel.hands[seat])
            return list(hand.hands[seat])  # their duel hasn't started
        contest = self.contest()
        if contest is None or seat not in contest.seats:
            return []
        return list(contest.hands[seat])

    def played(self, seat: int) -> list[Card]:
        """The cards `seat` played this hand: every duel of a pica-pica hand, kept on the
        table after the hand ends until the next deal."""
        rounds = [round for c in _duels(self.table_hand()) for round in c.rounds]
        return [c for round in rounds for s, c in round if s == seat]

    # --- internals ------------------------------------------------------------------

    def _seen(self, token: str, look: int | None = None) -> int:
        seat = super()._seen(token, look)
        if look is not None and look in seats_across(seat, len(self.seats)):
            self.seats[seat].look = look
        return seat

    # --- the platform's hooks ---------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.ended is not None or self.match.finished

    def _side(self, seat: int) -> int:
        return team_of(seat)

    def describe(self) -> str:
        """The match, the hands and the legal moves, for a bug report."""
        game = self
        m, contest = game.match, game.contest()
        out = [
            f"game {game.id}: {game.config.format} {game.config.mode}, "
            f"{len(game.seats)} seats, target {m.config.scoring.target}",
            f"score {list(m.score)}, hand {len(m.history) + (1 if m.hand else 0)} "
            f"({game.match.hand_kind}), finished: {m.result is not None}",
            f"version {game.version}, deal_at {game.deal_at}, ended: {game.ended}",
        ]
        if contest is not None:
            out.append(
                f"phase {contest.phase}, to_act {contest.to_act}, results {contest.results}, "
                f"rounds {[[(s, str(c)) for s, c in r] for r in contest.rounds]}"
            )
        for i, s in enumerate(game.seats):
            who = s.kind + (f" ({s.client_bot})" if s.client_bot else "")
            hand = ", ".join(map(str, game.cards_of(i)))
            played = ", ".join(map(str, game.played(i)))
            out.append(f"  seat {i} team {i % 2} {s.name} [{who}]: hand [{hand}] played [{played}]")
        if contest is not None and contest.to_act is not None:
            out.append(
                f"legal moves of seat {contest.to_act}: {contest.legal_actions(contest.to_act)}"
            )
        out.append("last events:")
        for e in game.events[-15:]:
            fields = {k: v for k, v in e.model_dump(mode="json").items() if v is not None}
            out.append(f"  {fields}")
        return "\n".join(out)

    def _build_view(self, me: int | None, look: int | None, now: int) -> GameView:
        return build_view(self, me, look, now)

    def _step_view(self, me: int | None, now: int) -> GameView:
        view = build_view(self, me, None, now)
        view.signals = []  # signals are live, not part of a step
        view.looks = []  # and so are looks
        return view

    def _add_steps(self, view: GameView, me: int | None, since: int | None) -> None:
        view.steps, view.base = steps_for(self, me, since)

    def _can_deal(self) -> bool:
        return self.started and self.match.hand is None and not self.finished

    def _deal_wait_ms(self) -> int:
        interactive = self.config.mode == RuleMode.INTERACTIVE
        return (INTERACTIVE_DEAL_WAIT_MS if interactive else DEAL_WAIT_MS)[self.speed]

    def _on_event(self, event: EventView) -> None:
        self.stats_log.move(event.seat, event.kind, event.number)

    def _bot_to_act(self) -> int | None:
        hand = self.match.hand
        if hand is None or self.match.finished:
            return None
        seat = hand.to_act
        if seat is None or self.seats[seat].kind != "bot":
            return None
        if self.seats[seat].client_bot is not None and self._browser_plays(seat):
            return None  # the host's browser plays it
        return seat

    def _browser_plays(self, seat: int) -> bool:
        """Whether a client-side bot's turn is its browser's. The server's bot takes it (ADR
        0010) when the sim can't hold the hand, and for what only the interactive rules ask
        (declaring the envido, a pardon, an objection)."""
        contest = self._sim_contest(seat)
        if contest is None:
            return False
        return not {a.kind for a in contest.legal_actions(seat)} & SERVER_KINDS

    def _event(self, event: EventView) -> None:  # type: ignore[override]
        super()._event(event, keep=MAX_EVENTS * 2)

    def _fixed_cards(self) -> dict[int, list[Card]] | None:
        """The next opener of a lesson's cards; None: from the deck."""
        if self.deals is None:
            return None
        hands, played = self.deals.hands, len(self.match.history)
        dealt = hands[played] if played < len(hands) else None
        if self.deals.match_point and max(self.match.score) >= self.config.scoring.target - 1:
            dealt = self.deals.match_point
        return {s: [card_of(c) for c in dealt[s]] for s in (0, 1)} if dealt else None

    def _deal(self) -> None:
        self.sim_moves = []
        self.match.deal(self._fixed_cards())
        self._contest = None
        self.deal_at = None
        hand = self.match.hand
        people = frozenset(i for i, s in enumerate(self.seats) if s.kind == "human")
        if isinstance(hand, Contest):
            hand.people = people
        elif isinstance(hand, PicaPicaHand):
            hand.seat_people(people)
        if hand is not None:
            self.stats_log.deal(
                len(self.match.history) + 1, {s: list(c) for s, c in hand.hands.items()}
            )
        self._note_turn()
        dealt_number = len(self.match.history) + (1 if hand is not None else 0)
        self._event(
            EventView(kind="deal", number=dealt_number, hand_kind=str(self.match.hand_kind))
        )
        self._commit(None)
        self.previous_deal_step, self.deal_step = self.deal_step, self._next_step - 1
        log.info(
            "game.dealt",
            game_id=self.id,
            hand_number=len(self.match.history) + 1,
            hand_kind=str(self.match.hand_kind),
            dealer=self.match.dealer,
        )
        self._run_bots()

    def _apply(self, seat: int, action: Action) -> None:
        hands = len(self.match.history)
        contests = _duels(self.table_hand())
        had_envido = {id(c) for c in contests if c.envido is not None}
        had_flores = {id(c): len(c.flor.results) for c in contests if c.flor is not None}
        flor_turn = next((c for c in contests if c.flor_turn == seat), None)
        had_results = {id(c): len(c.results) for c in contests}
        score_before = list(self.match.score)
        mine = next((c for c in contests if seat in c.seats and not c.finished), None)
        call = mine.pending_call() if mine is not None and flor_turn is None else None
        try:
            self.match.play(action, seat)
        except (IllegalAction, MatchError) as e:
            log.warning(
                "game.action_rejected",
                game_id=self.id,
                seat=seat,
                kind=str(action.kind),
                reason=str(e),
            )
            raise GameError(str(e)) from e
        log.info(
            "game.action",
            game_id=self.id,
            seat=seat,
            by=self.seats[seat].kind,
            kind=str(action.kind),
            card=str(action.card) if action.card else None,
            number=action.number,
        )
        if flor_turn is None:
            self._record_move(seat, action)
        elif action.kind == ActionKind.FLOR:
            # The sims have no flor: to them, the envido it voids was never sung.
            self.sim_moves = [
                (s, c) for s, c in self.sim_moves if s not in flor_turn.seats or not 40 <= c <= 42
            ]
        card = card_model(action.card) if action.card else None
        event = EventView(seat=seat, kind=str(action.kind), card=card, number=action.number)
        if action.kind == ActionKind.SIGNAL:
            event.card = event.number = None  # a signal is private
            event.kind = "signal"
        if action.kind in FLOR_ACTIONS:
            sung = next((c for c in contests if seat in c.seats and c.flor_stakes()), None)
            if sung is not None:
                stakes = sung.flor_stakes()
                assert stakes is not None
                event.stakes = [*stakes[0], stakes[1]]
        if str(action.kind) in ENVIDO_CALLS:
            # What the call is worth, so everyone knows before it is answered.
            sung = next((c for c in contests if seat in c.seats and c.envido_stakes()), None)
            if sung is not None:
                stakes = sung.envido_stakes()
                assert stakes is not None
                event.stakes = [*stakes[0], stakes[1]]
        if action.kind == ActionKind.CLAIM:
            claimed = next((c for c in contests if c.claims and c.claims[-1][0] == seat), None)
            event.upheld = claimed.claims[-1][1] if claimed else None
            log.info(
                "game.claim",
                game_id=self.id,
                seat=seat,
                upheld=event.upheld,
                score_before=score_before,
                score_after=list(self.match.score),
            )
        self._event(event)
        if (
            action.kind == ActionKind.NO_QUIERO
            and mine is not None
            and call is not None
            and call.family == "truco"
            and mine.truco_level > 1
        ):
            self._raise_refused(mine, call.chanter)
        for c in contests:
            for i in range(had_results[id(c)], len(c.results)):
                # A round closed (7): its winning card's seat, or no seat for a tie.
                winner, top = round_winner(c.rounds[i], team_of)
                seat_won = top if winner is not None else None
                self._event(EventView(seat=seat_won, kind="round", number=i + 1))
                self._note_anchos(c.rounds[i])
        for c in contests:
            if c.envido is not None and id(c) not in had_envido:
                self._envido_resolved(c)
            if c.flor is not None:
                for flor in c.flor.results[had_flores[id(c)] :]:
                    self._flor_resolved(flor)
        self._after_change(hands)
        self.stats_log.score(_duels(self.table_hand()))
        self._note_turn()
        self._commit(seat)

    def _note_turn(self) -> None:
        """For the stats: whose turn to play it is, where a player has partners to make signals to
        (not in a duel)."""
        hand = self.match.hand
        if (
            isinstance(hand, Contest)
            and self.config.partners
            and hand.phase is Phase.PLAYING
            and hand.to_act == hand.turn
        ):
            self.stats_log.turn(hand.turn)

    def _raise_refused(self, contest: Contest, chanter: int) -> None:
        """For the stats: a retruco or a vale cuatro of `chanter` got a no quiero."""
        if max(c.rank for c in contest.dealt[chanter]) <= BAD_CARD:
            self.stats_log.move(chanter, "bluff_won")
        # In the last round, with a cuatro as the only card left: the worst one there is.
        if len(contest.results) == 2 and [c.number for c in contest.hands[chanter]] == [4]:
            self.stats_log.move(chanter, "master_of_deceit")

    def _note_anchos(self, round: Sequence[Play]) -> None:
        """For the stats: an ancho of swords that beat a rival's ancho of clubs (Annex A)."""
        who = {card: s for s, card in round if card.number == 1}
        sword, club = who.get(Card(1, Suit.SWORD)), who.get(Card(1, Suit.CLUB))
        if sword is not None and club is not None and team_of(sword) != team_of(club):
            self.stats_log.move(sword, "duel_of_anchos")

    def _flor_resolved(self, flor: FlorResult) -> None:
        points = [0, 0]
        points[flor.team] = flor.points
        log.info(
            "game.flor_resolved",
            game_id=self.id,
            calls=[str(c) for c in flor.calls],
            accepted=flor.accepted,
            team=flor.team,
            points=flor.points,
        )
        self._event(
            EventView(
                seat=flor.winner_seat,
                kind="flor_resolved",
                team=flor.team,
                points=points,
                number=flor.value,
            )
        )

    def _record_move(self, seat: int, action: Action) -> None:
        """Keeps the move in the sim's codes, for the client-side bots. Signals are kept with
        their seat; a bot's state shows only its own (`_bot_state`)."""
        if action.kind in (ActionKind.ACCEPT_APOLOGY, ActionKind.CHALLENGE):
            # The last call was withdrawn (10.3, 12.3): the hand goes on as if never sung.
            calls = [i for i, (_, c) in enumerate(self.sim_moves) if 40 <= c <= 45]
            if calls:
                del self.sim_moves[calls[-1]]
            return
        # Cover (8.1) is a deck to the sims: the player leaves the hand either way.
        cover = action.kind == ActionKind.COVER
        move = sim_code(Action(ActionKind.DECK) if cover else action)
        if move is None:
            return
        self.sim_moves.append((seat, move))

    def _envido_resolved(self, contest: Contest) -> None:
        e = contest.envido
        assert e is not None
        points = [0, 0]
        points[e.team] = e.points
        # Every player's envido, for the log: strict, the real tallies; interactive, what each
        # declared (None: son buenas).
        tallies: list[int | None] = [None] * len(self.seats)
        for s, n in e.tallies.items():
            tallies[s] = n
        won = e.tallies.get(e.winner_seat) if e.winner_seat is not None else None
        if (
            won == 33
            and e.winner_seat == contest.opener
            and tally(contest.dealt[contest.opener]) == 33
        ):
            self.stats_log.move(e.winner_seat, "perfect_envido")  # accepted: only then it is said
        log.info(
            "game.envido_resolved",
            game_id=self.id,
            calls=[str(x) for x in e.calls],
            accepted=e.accepted,
            team=e.team,
            points=e.points,
            winner_seat=e.winner_seat,
        )
        self._event(
            EventView(
                seat=e.winner_seat,
                kind="envido_resolved",
                points=points,
                number=won,
                tallies=tallies if e.accepted else None,
            )
        )

    def _after_change(self, hands: int) -> None:
        """`hands`: how many had ended before the move."""
        m = self.match
        if len(m.history) > hands:
            last = m.history[-1]
            self._event(EventView(kind="hand_end", points=list(last.points)))
            log.info(
                "game.hand_finished", game_id=self.id, points=list(last.points), score=list(m.score)
            )
        if m.hand is None and self._contest is None and m.last_hand is not None:
            self._contest = _duels(m.last_hand)[-1]
        if m.result == self._announced:
            return
        if m.result is None:
            # A claim moved the last hand's points and nobody reaches the target now.
            log.info("game.result_cleared", game_id=self.id, score=list(m.score))
            self._announced = None
            return
        self._announced = m.result
        self._event(EventView(kind="result", seat=None, points=list(m.score)))
        log.info(
            "game.finished",
            game_id=self.id,
            result=m.result.kind,
            winner=m.result.winner,
            score=list(m.score),
        )

    def _bot_move(self, seat: int) -> bool:
        """The server's bot plays for `seat`. One that fails is logged and plays its first legal
        move instead, so the human whose move was already applied isn't blamed for it and the
        game doesn't stall."""
        hand = self.match.hand
        assert hand is not None
        settings = self.seats[seat].bot
        settings = settings if isinstance(settings, BotSettings) else FALLBACK
        try:
            self._apply(seat, choose_action(hand, settings, self.rng, seat))
            return True
        except Exception:
            legal: Sequence[Action] = hand.legal_actions(seat)
            log.exception(
                "game.bot_failed",
                game_id=self.id,
                seat=seat,
                phase=str(hand.phase),
                legal=[str(a.kind) for a in legal],
            )
        fallback = next((a for a in legal if a.kind == ActionKind.PLAY), None)
        fallback = fallback or (legal[0] if legal else None)
        if fallback is None:
            return False
        try:
            self._apply(seat, fallback)
            return True
        except Exception:
            log.exception("game.bot_stuck", game_id=self.id, seat=seat)
            return False
