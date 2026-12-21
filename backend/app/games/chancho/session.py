"""A chancho va partida at the table: `app.chancho`'s `Partida` played by the platform's seats.

Everything happens at once at a chancho va table, but the API only moves when a request comes
(it is stateless): the session keeps the race's clock in epoch ms. A server bot that gets
four of a kind is given a moment to put its hand down, and every bot a moment to follow
(`pending`); the first request after that moment (a poll, `tick`) puts it down. A person who
follows says how long they took since their table showed the first hand (`reaction_ms`),
so polling and the network don't count against them (V6.3). Rules cited as (V4.2) are in
`docs/reglamento-chancho-va.md`.
"""

import random

import structlog

import app.games.platform as platform
from app.cards import Suit
from app.chancho.bots import ChanchoLevel, choose, follow_delay, plant_delay
from app.chancho.cards import Card, numbers_for
from app.chancho.game import RACE_MS, WORD, ChanchoError, Config, Event, Partida, Round
from app.games.chancho.schemas import (
    ChanchoCardIn,
    ChanchoCreate,
    ChanchoHintView,
    ChanchoPlay,
    ChanchoSeatView,
    ChanchoStepView,
    ChanchoView,
    PlantView,
    RaceView,
    RoundResultView,
)
from app.games.characters import CHARACTER_NAMES, assign_characters
from app.games.platform import GameError, Seat, Step, TableGame
from app.games.table_schemas import CardModel, EventView, GameKind, GameSpeed

log = structlog.get_logger("game")

# The wait after a round before the next deal (ms), by speed: time to see who was last.
DEAL_WAIT_MS: dict[GameSpeed, int] = {"normal": 4000, "fast": 2000, "instant": 0}
MAX_EVENTS = 40  # the table's event log
MIN_REACTION_MS = 150  # nobody follows faster than this
MAX_BOT_PASSES = 300  # passes in a row without a person (eliminación can leave only bots)


def seats(body: ChanchoCreate) -> list[Seat]:
    """The table's seats from a create request: characters without repeats, names
    defaulted."""
    characters = assign_characters([s.character for s in body.seats])
    out = []
    for i, (s, character) in enumerate(zip(body.seats, characters, strict=True)):
        if s.kind == "bot":
            name = s.name.strip() or CHARACTER_NAMES[character]
            out.append(Seat("bot", name, character, s.level, marker=s.marker))
        else:
            out.append(Seat("human", s.name.strip() or f"Jugador {i + 1}", character))
    return out


def config(body: ChanchoCreate) -> Config:
    return Config(len(body.seats), eliminacion=body.eliminacion)


def card_model(card: Card) -> CardModel:
    return CardModel(number=card.number, suit=str(card.suit))


def to_card(card: ChanchoCardIn) -> Card:
    try:
        return Card(card.number, Suit(card.suit))
    except ValueError as e:
        raise GameError(f"no such card: {card.number} de {card.suit}") from e


class ChanchoSession(TableGame[ChanchoView]):
    """A chancho va partida at the table."""

    game = GameKind.CHANCHO

    def __init__(
        self,
        game_id: str,
        config: Config,
        seats: list[Seat],
        rng: random.Random | None = None,
        speed: GameSpeed = "normal",
        assisted: bool = False,
    ) -> None:
        if len(seats) != config.players:
            raise GameError(f"this partida needs {config.players} seats")
        if any(s.kind == "bot" and not isinstance(s.bot, ChanchoLevel) for s in seats):
            raise GameError("every chancho va bot needs its level")
        super().__init__(game_id, seats, speed)
        self.config = config
        self.rng = rng or random.Random()
        self.partida = Partida(config, self.rng)
        self.assisted = assisted
        self.pending: dict[int, int] = {}  # bot seat -> when it puts its hand down
        self._shown = 0  # the round's events already in the table's log
        self._last_round: RoundResultView | None = None

    # --- requests -------------------------------------------------------------------

    def play(self, token: str, body: ChanchoPlay) -> ChanchoView:
        """The token's seat chooses its card to pass, or puts its hand on the table."""
        with self.lock:
            seat = self._seen(token)
            self._check_running()
            rnd = self._round()
            if seat not in rnd.seats:
                raise GameError("you are out of the partida")
            now = platform.now_ms()
            try:
                if body.kind == "pasar":
                    if body.card is None:
                        raise GameError("pasar needs the card")
                    passes = rnd.passes
                    rnd.choose(seat, to_card(body.card))
                    if rnd.passes > passes:
                        self._after_pass(now)
                else:
                    self._plant(seat, self._when(rnd, now, body.reaction_ms))
            except ChanchoError as e:
                raise GameError(str(e)) from e
            self._advance(now)
            self._touch()
            return self._view(seat, None, body.since)

    def tick(self, now: int) -> bool:
        """The race's clock (bots' hands, the deadline), then the deal if it is due."""
        with self.lock:
            if self.ended is not None:
                return False
            moved = self._advance(now)
            if moved:
                self._touch()
            return super().tick(now) or moved

    # --- the platform's hooks ---------------------------------------------------------

    def wake_at(self) -> int | None:
        """The bots' hands are moments of the table too."""
        if self.ended is not None:
            return None
        times = [super().wake_at(), *self.pending.values()]
        return min((t for t in times if t is not None), default=None)

    @property
    def finished(self) -> bool:
        return self.ended is not None or self.partida.finished

    def _playing(self, seat: int) -> bool:
        return not self.partida.out[seat]

    def describe(self) -> str:
        p = self.partida
        out = [super().describe(), f"letters {p.letters}, out {p.out}, dealer {p.dealer}"]
        rnd = p.round
        if rnd is not None:
            for s in rnd.seats:
                out.append(f"  seat {s} holds {[str(c) for c in rnd.hands[s]]}")
            out.append(
                f"passes {rnd.passes}, chosen {sorted(rnd.choices)}, first {rnd.first} at "
                f"{rnd.first_at}, planted {rnd.planted}, pending {self.pending}"
            )
        return "\n".join(out)

    def _can_deal(self) -> bool:
        rnd = self.partida.round
        return self.started and (rnd is None or rnd.finished) and not self.finished

    def _deal_wait_ms(self) -> int:
        return 0 if self.partida.round is None else DEAL_WAIT_MS[self.speed]

    def _deal(self) -> None:
        self.deal_at = None
        self.pending = {}
        self.partida.deal()
        self._shown = 0
        self._log_events()
        self._commit(None)
        self.previous_deal_step, self.deal_step = self.deal_step, self._next_step - 1
        log.info("game.dealt", game_id=self.id, round=len(self.partida.history) + 1)
        self._bots_choose(platform.now_ms())

    def _schedule(self) -> None:
        """During a race the table's next moment is its end (the deadline, or the last hand
        once all are down): clients ask then. Bots' own moments stay hidden."""
        rnd = self.partida.round
        end = rnd.over_at() if rnd is not None else None
        if end is not None:
            self.deal_at = end
        else:
            super()._schedule()

    def _bot_to_act(self) -> int | None:
        return None  # bots move by the clock (`_advance`), not in turns

    def _bot_move(self, seat: int) -> bool:
        return False

    def _add_steps(self, view: ChanchoView, me: int | None, since: int | None) -> None:
        rnd = self.partida.round
        steps, view.base = self._steps_since(me, since, rnd is not None and not rnd.finished)
        view.steps = [_step_view(s, me) for s in steps]

    def _build_view(self, me: int | None, look: int | None, now: int) -> ChanchoView:
        p = self.partida
        rnd = p.round
        bots = {i for i, s in enumerate(self.seats) if s.kind == "bot"}
        view = ChanchoView(
            id=self.id,
            version=self.version,
            server_ms=now,
            started=self.started,
            seats=[
                ChanchoSeatView(
                    seat=i,
                    name=s.name,
                    character=s.character,
                    marker=s.marker,
                    kind=s.kind,
                    joined=s.joined,
                    online=s.online(now),
                    cards=len(rnd.hands[i]) if rnd is not None else 0,
                    letters=p.letters[i],
                    out=p.out[i],
                    # A bot holding four waits to put its hand down: it shows as chosen.
                    chose=rnd is not None
                    and rnd.passing
                    and (i in rnd.choices or (i in bots and i in rnd.seats)),
                    planted=rnd is not None and i in rnd.planted,
                )
                for i, s in enumerate(self.seats)
            ],
            score=list(p.letters),
            to_act=self._to_act(rnd),
            can_deal=self._can_deal(),
            deal_at=self.deal_at,
            events=list(self.events),
            me=me,
            word=WORD,
            eliminacion=self.config.eliminacion,
            numbers=list(numbers_for(len(p.seats_in))),
            hand_number=len(p.history) + int(rnd is not None and not rnd.finished),
            dealer=p.dealer if rnd is not None else None,
            last_round=self._last_round,
            assisted=self.assisted,
            chanchos=list(p.chanchos),
            winner=p.winner,
            finished=self.finished,
        )
        if rnd is not None:
            view.passing = rnd.passing
            view.passes = rnd.passes
            if rnd.first is not None and rnd.first_at is not None and not rnd.finished:
                view.race = RaceView(
                    first=rnd.first, at=rnd.first_at, deadline=rnd.first_at + RACE_MS
                )
            if me is not None and me in rnd.seats:
                view.my_cards = [card_model(c) for c in rnd.hands[me]]
                mine = rnd.choices.get(me)
                view.my_choice = card_model(mine) if mine is not None else None
                if (
                    self.assisted
                    and self.seats[me].kind == "human"
                    and not (rnd.finished or self.finished)
                ):
                    view.hint = self._hint(rnd, me)
        return view

    # --- internals ------------------------------------------------------------------

    assisted = False

    def _round(self) -> Round:
        rnd = self.partida.round
        if not self.started or rnd is None or rnd.finished:
            raise GameError("no round is being played")
        return rnd

    def _to_act(self, rnd: Round | None) -> int | None:
        """The first person still to choose a card (a device with several people follows
        it behind a curtain), or the first still to put the hand down in a race."""
        if rnd is None or rnd.finished:
            return None
        humans = [s for s in rnd.seats if self.seats[s].kind == "human"]
        if rnd.passing:
            return next((s for s in humans if s not in rnd.choices), None)
        return next((s for s in humans if s not in rnd.planted), None)

    def _when(self, rnd: Round, now: int, reaction_ms: int | None) -> int:
        """When a person's hand went down: after the first hand, by how long they took since
        their table showed it (never sooner than MIN_REACTION_MS, never later than now)."""
        if rnd.first_at is None or reaction_ms is None:
            return now
        took = max(MIN_REACTION_MS, reaction_ms)
        return min(now, rnd.first_at + took)

    def _plant(self, seat: int, at: int) -> None:
        rnd = self._round()
        first = rnd.first
        rnd.plant(seat, at)
        self.pending.pop(seat, None)
        if first is None and rnd.first is not None:
            # The race is on: every bot follows after its own reaction (V6.1).
            for s in rnd.seats:
                if s != seat and self.seats[s].kind == "bot":
                    self.pending[s] = at + follow_delay(self.seats[s].bot, self.rng)
            log.info("game.chancho", game_id=self.id, seat=seat)
        self._log_events()
        self._commit(seat)
        if rnd.finished:  # a mano en falso (V7)
            self._close()

    def _advance(self, now: int) -> bool:
        """Put down the bots' hands that are due, then end the race if it is over."""
        rnd = self.partida.round
        if rnd is None or rnd.finished or not self.started:
            return False
        moved = False
        for at, seat in sorted((t, s) for s, t in self.pending.items() if t <= now):
            if rnd.finished or seat in rnd.planted:
                continue
            self._plant(seat, at)
            moved = True
        if not rnd.finished and rnd.resolve(now):
            self._close()
            moved = True
        return moved

    def _close(self) -> None:
        rnd = self.partida.round
        assert rnd is not None and rnd.result is not None
        first_at = rnd.first_at or 0
        order = sorted(rnd.planted.items(), key=lambda x: (x[1], x[0]))
        self._last_round = RoundResultView(
            first=rnd.first,
            number=rnd.four_of(rnd.first) if rnd.first is not None else None,
            falsa=rnd.falsa,
            order=[PlantView(seat=s, ms=t - first_at) for s, t in order],
            letters=list(rnd.result),
        )
        self.pending = {}
        self.deal_at = None  # the race's end: the wait before the next deal starts now
        self.partida.close()
        self._log_events()
        log.info("game.round_over", game_id=self.id, letters=rnd.result)
        if self.partida.finished:
            p = self.partida
            log.info("game.finished", game_id=self.id, chanchos=p.chanchos, winner=p.winner)
        self._commit(None)

    def _after_pass(self, now: int) -> None:
        self._log_events()
        self._commit(None)
        self._bots_choose(now)

    def _bots_choose(self, now: int) -> None:
        """Every bot picks its card for the next pass; one holding four of a kind waits a
        moment instead and puts its hand down (V5). A pass made only by bots goes on."""
        for _ in range(MAX_BOT_PASSES):
            rnd = self.partida.round
            if rnd is None or not rnd.passing:
                return
            passes = rnd.passes
            for s in rnd.waiting:
                seat = self.seats[s]
                if seat.kind != "bot":
                    continue
                if rnd.four_of(s) is not None:
                    self.pending.setdefault(s, now + plant_delay(seat.bot, self.rng))
                    continue
                try:
                    card = choose(rnd, s, seat.bot, self.rng)
                except Exception:
                    log.exception("game.bot_failed", game_id=self.id, seat=s)
                    card = rnd.hands[s][0]
                rnd.choose(s, card)
                if rnd.passes > passes:
                    break
            if rnd.passes == passes:
                return
            self._log_events()
            self._commit(None)
        log.error("game.bot_loop_cap", game_id=self.id, passes=MAX_BOT_PASSES)

    def _hint(self, rnd: Round, me: int) -> ChanchoHintView:
        if me in rnd.planted:
            return ChanchoHintView()
        if rnd.first is not None or rnd.four_of(me) is not None:
            return ChanchoHintView(chancho=True)
        card = choose(rnd, me, ChanchoLevel.DIFICIL, random.Random(f"{self.id}:{self.version}"))
        return ChanchoHintView(card=card_model(card))

    def _log_events(self) -> None:
        rnd = self.partida.round
        assert rnd is not None
        for e in rnd.events[self._shown :]:
            self._event(_event_view(e))
        self._shown = len(rnd.events)

    def _event(self, event: EventView) -> None:  # type: ignore[override]
        super()._event(event, keep=MAX_EVENTS)


def _event_view(e: Event) -> EventView:
    number = e.ms if e.kind == "mano" else e.number
    return EventView(
        kind=e.kind, seat=e.seat, number=number, points=list(e.points) if e.points else None
    )


def _step_view(step: Step[ChanchoView], me: int | None) -> ChanchoStepView:
    return ChanchoStepView(
        index=step.index, seat=step.seat, events=step.events, view=step.views[me]
    )
