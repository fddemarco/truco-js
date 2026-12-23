"""A canasta partida at the table: `app.canasta`'s `Partida` played by the platform's seats.

Every human seat holds a token; server bots (a `CanastaLevel` each) play as soon as it is
their turn. Each move is a step: taking cards, putting some down, throwing one. A hand ends
with a cut or without mazo, scored at once; the table deals the next one by itself after a
wait (`deal_at`). Rules cited as (T5.2) are in `docs/reglamento-canasta.md`.
"""

import random
from collections.abc import Iterable, Sequence

import structlog

from app.canasta.bots import CanastaLevel, choose
from app.canasta.cards import NUMBERS, Card, card, is_wild, order
from app.canasta.game import (
    CanastaError,
    Config,
    Event,
    Hand,
    Move,
    Partida,
    Phase,
)
from app.canasta.melds import Lay
from app.games.canasta.schemas import (
    CanastaCountView,
    CanastaCreate,
    CanastaEventView,
    CanastaHandResultView,
    CanastaMoveView,
    CanastaPlay,
    CanastaSeatView,
    CanastaSideView,
    CanastaStepView,
    CanastaView,
    LayView,
    MeldView,
    WayOutView,
)
from app.games.characters import CHARACTER_NAMES, assign_characters
from app.games.platform import GameError, Seat, Step, TableGame
from app.games.table_schemas import CardModel, EventView, GameSpeed

log = structlog.get_logger("game")

# The wait after a hand before the next deal (ms), by speed: time to read the count.
DEAL_WAIT_MS: dict[GameSpeed, int] = {"normal": 12000, "fast": 8000, "instant": 0}
# How long the table shows each move (ms), by its event: the beats of the frontend's
# `lib/canasta/session.svelte.ts`, thinking included. A step is shown as the first of these
# it has.
SHOW_MS = {
    "levantar": 1300,
    "canasta": 1300,
    "bajar": 800,
    "tirar": 550,
    "robar": 650,
    "preguntar": 900,
    "responder": 900,
}
SHOW_END_MS = 1800  # the cut, before the count covers the table
MAX_EVENTS = 60  # the table's event log


def config(body: CanastaCreate) -> Config:
    return Config(body.format, body.target)


def seats(body: CanastaCreate) -> list[Seat]:
    """The table's seats from a create request: characters without repeats, names
    defaulted, one per player of the format."""
    players = config(body).players
    if len(body.seats) != players:
        raise GameError(f"{body.format} needs {players} seats")
    characters = assign_characters([s.character for s in body.seats])
    out = []
    for i, (s, character) in enumerate(zip(body.seats, characters, strict=True)):
        if s.kind == "bot":
            name = s.name.strip() or CHARACTER_NAMES[character]
            out.append(Seat("bot", name, character, s.level, marker=s.marker))
        else:
            out.append(Seat("human", s.name.strip() or f"Jugador {i + 1}", character))
    return out


def card_model(c: Card) -> CardModel:
    return CardModel(number=c.number, suit=str(c.suit))


def models(cards: Iterable[Card]) -> list[CardModel]:
    return [card_model(c) for c in cards]


def lay_views(lays: Sequence[Lay]) -> list[LayView]:
    return [LayView(number=x.number, cards=models(x.cards)) for x in lays]


def move_view(move: Move) -> CanastaMoveView:
    return CanastaMoveView(
        kind=move.kind,
        lays=lay_views(move.lays),
        card=card_model(move.card) if move.card is not None else None,
        yes=move.yes,
    )


def to_move(body: CanastaPlay) -> Move:
    try:
        lays = tuple(
            Lay(x.number, tuple(card(c.number, c.suit) for c in x.cards)) for x in body.lays
        )
        thrown = card(body.card.number, body.card.suit) if body.card else None
    except ValueError as e:
        raise GameError(str(e)) from e
    return Move(body.kind, lays, thrown, body.yes)


class CanastaSession(TableGame[CanastaView]):
    """A canasta partida at the table."""

    game = "canasta"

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
        if any(s.kind == "bot" and not isinstance(s.bot, CanastaLevel) for s in seats):
            raise GameError("every canasta bot needs its level")
        super().__init__(game_id, seats, speed)
        self.config = config
        self.rng = rng or random.Random()
        self.partida = Partida(config, self.rng)
        self.assisted = assisted
        self._shown = 0  # the current hand's events already in the table's log
        self._last_hand: CanastaHandResultView | None = None
        # The last hint worked out, for the hand, the moves in it and the seat it is for.
        self._hint: tuple[tuple[int, int, int], CanastaMoveView] | None = None

    # --- requests -------------------------------------------------------------------

    def play(self, token: str, body: CanastaPlay) -> CanastaView:
        """The token's seat moves; the bots after it play too."""
        with self.lock:
            seat = self._seen(token)
            self._check_running()
            hand = self.partida.hand
            if hand is None or hand.finished:
                raise GameError("no hand is being played")
            self._play(seat, to_move(body))
            self._run_bots()
            self._touch()
            return self._view(seat, None, body.since)

    # --- the platform's hooks ---------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.ended is not None or self.partida.finished

    def _side(self, seat: int) -> int:
        return self.config.team_of(seat)

    def describe(self) -> str:
        p = self.partida
        out = [super().describe(), f"score {p.score} (target {p.config.target})"]
        hand = p.hand
        if hand is not None:
            out.append(f"mazo {len(hand.mazo)}, pozo {[str(c) for c in hand.pozo]}")
            for t, melds in enumerate(hand.melds):
                down = {n: [str(c) for c in m.cards] for n, m in melds.items()}
                out.append(f"  team {t}: {down}, red threes {len(hand.red_threes[t])}")
            for i, cards in enumerate(hand.hands):
                out.append(f"  seat {i} holds {[str(c) for c in sorted(cards, key=order)]}")
            out.append(f"starter: {hand.starter}, to act: {hand.to_act} ({hand.phase})")
        return "\n".join(out)

    def _can_deal(self) -> bool:
        hand = self.partida.hand
        return self.started and (hand is None or hand.finished) and not self.finished

    def _deal_wait_ms(self) -> int:
        """The time to read the count, after the moves still to be shown: bots can play out
        the rest of a hand in the request of a person's last move."""
        if self.partida.hand is None or self.speed == "instant":
            return 0
        pending = SHOW_END_MS
        for step in reversed(self.steps):
            kinds = {e.kind for e in step.events}
            if step.seat is None or self.seats[step.seat].kind == "human":
                break
            pending += next((ms for kind, ms in SHOW_MS.items() if kind in kinds), 0)
        return DEAL_WAIT_MS[self.speed] + pending

    def _deal(self) -> None:
        self.deal_at = None
        hand = self.partida.deal()
        self._shown = 0
        self._log_events()
        self._commit(None)
        self.previous_deal_step, self.deal_step = self.deal_step, self._next_step - 1
        log.info(
            "game.dealt",
            game_id=self.id,
            hand_number=len(self.partida.history) + 1,
            starter=hand.starter,
        )
        self._run_bots()

    def _bot_to_act(self) -> int | None:
        hand = self.partida.hand
        if hand is None or hand.to_act is None:
            return None
        return hand.to_act if self.seats[hand.to_act].kind == "bot" else None

    def _bot_move(self, seat: int) -> bool:
        """A bot plays; one that fails is logged and makes the simplest legal move."""
        hand = self.partida.hand
        assert hand is not None
        try:
            move = choose(hand, seat, self.seats[seat].bot, self.rng)
        except Exception:
            log.exception("game.bot_failed", game_id=self.id, seat=seat)
            move = _simplest(hand, seat)
        self._play(seat, move)
        return True

    def _add_steps(self, view: CanastaView, me: int | None, since: int | None) -> None:
        hand = self.partida.hand
        steps, view.base = self._steps_since(me, since, hand is not None and not hand.finished)
        view.steps = [_step_view(s, me) for s in steps]

    def _build_view(self, me: int | None, look: int | None, now: int) -> CanastaView:
        p, config = self.partida, self.config
        hand = p.hand
        view = CanastaView(
            id=self.id,
            version=self.version,
            server_ms=now,
            started=self.started,
            seats=[
                CanastaSeatView(
                    seat=i,
                    name=s.name,
                    character=s.character,
                    marker=s.marker,
                    kind=s.kind,
                    joined=s.joined,
                    online=s.online(now),
                    team=config.team_of(i),
                    cards=len(hand.hands[i]) if hand is not None else 0,
                )
                for i, s in enumerate(self.seats)
            ],
            score=list(p.score),
            to_act=hand.to_act if hand is not None else None,
            can_deal=self._can_deal(),
            deal_at=self.deal_at,
            events=[e for e in self.events if isinstance(e, CanastaEventView)],
            me=me,
            format=config.format,
            target=config.target,
            teams=config.teams,
            canastas_to_cut=config.canastas,
            hand_number=len(p.history) + int(hand is not None and hand.result is None),
            winner=p.winner,
            finished=self.finished,
            assisted=self.assisted,
            last_hand=self._last_hand,
        )
        if hand is not None:
            view.starter = hand.starter
            view.phase = hand.phase
            view.mazo, view.pozo = len(hand.mazo), len(hand.pozo)
            view.pozo_top = card_model(hand.pozo[-1]) if hand.pozo else None
            view.frozen = hand.frozen
            view.sides = [_side_view(hand, t) for t in range(config.teams)]
            if me is not None:
                view.my_cards = models(sorted(hand.hands[me], key=order))
                if self.ended is None and hand.to_act == me:
                    self._add_turn(view, hand, me)
        return view

    # --- internals ------------------------------------------------------------------

    def _add_turn(self, view: CanastaView, hand: Hand, me: int) -> None:
        """What `me` can do now, on their turn."""
        view.drawn = models(hand.drawn)
        view.takes = [lay_views(lays) for lays in hand.takes(me)]
        way = hand.way_out(me)
        if way is not None:
            view.way_out = WayOutView(
                lays=lay_views(way.lays),
                discard=card_model(way.discard) if way.discard is not None else None,
            )
        view.can_ask = hand.can_ask(me)
        view.answer = hand.answer
        if self.assisted and self.seats[me].kind == "human":
            key = len(self.partida.history), len(hand.events), me
            if self._hint is None or self._hint[0] != key:
                # Its own dice: the same view gives the same hint, and the deals don't change.
                rng = random.Random(f"{self.id}:{key}")
                self._hint = key, move_view(choose(hand, me, CanastaLevel.DIFICIL, rng))
            view.hint = self._hint[1]

    def _play(self, seat: int, move: Move) -> None:
        hand = self.partida.hand
        assert hand is not None
        try:
            hand.play(seat, move)
        except CanastaError as e:
            raise GameError(str(e)) from e
        self._log_events()
        if hand.finished:
            self._close(hand)
        self._commit(seat)

    def _close(self, hand: Hand) -> None:
        result = hand.result
        assert result is not None
        self._last_hand = CanastaHandResultView(
            cutter=result.cutter,
            hidden=result.hidden,
            counts=[
                CanastaCountView(
                    cards=c.cards,
                    canastas=c.canastas,
                    red_threes=c.red_threes,
                    cut=c.cut,
                    left=c.left,
                    points=c.points,
                )
                for c in result.counts
            ],
            left=[models(cards) for cards in result.left],
        )
        self.partida.close()
        p = self.partida
        points = [c.points for c in result.counts]
        log.info("game.hand_counted", game_id=self.id, points=points)
        if p.finished:
            self._event(CanastaEventView(kind="resultado", points=list(p.score), team=p.winner))
            log.info("game.finished", game_id=self.id, winner=p.winner, score=list(p.score))

    def _log_events(self) -> None:
        """The hand's new events into the table's log (and the step being built)."""
        hand = self.partida.hand
        assert hand is not None
        for e in hand.events[self._shown :]:
            self._event(_event_view(e))
        self._shown = len(hand.events)

    def _event(self, event: EventView) -> None:  # type: ignore[override]
        super()._event(event, keep=MAX_EVENTS)


def _simplest(hand: Hand, seat: int) -> Move:
    """A legal move whatever the hand holds."""
    if hand.phase == Phase.RESPONDER:
        return Move("responder", yes=True)
    if hand.phase == Phase.ROBAR:
        return Move("robar") if hand.mazo else Move("terminar")
    return Move("tirar", card=min(hand.hands[seat], key=order))


def _side_view(hand: Hand, team: int) -> CanastaSideView:
    melds = hand.melds[team]
    return CanastaSideView(
        melds=[
            MeldView(
                number=m.number,
                cards=models(sorted(m.cards, key=lambda c: (is_wild(c), order(c)))),
                canasta=m.canasta,
                clean=m.clean,
            )
            for m in (melds[n] for n in (*NUMBERS, 3) if n in melds)
        ],
        red_threes=models(hand.red_threes[team]),
        minimum=hand.minimums[team],
        opened=hand.opened(team),
        canastas=hand.canastas(team),
    )


def _event_view(e: Event) -> CanastaEventView:
    single = e.kind in ("levantar", "tirar")
    return CanastaEventView(
        kind=e.kind,
        seat=e.seat,
        card=card_model(e.cards[0]) if single else None,
        cards=models(e.cards) if e.cards and not single else None,
        number=e.number,
        clean=e.clean,
        yes=e.yes,
        hidden=e.hidden,
        points=list(e.points) if e.points else None,
    )


def _step_view(step: Step[CanastaView], me: int | None) -> CanastaStepView:
    events = [e for e in step.events if isinstance(e, CanastaEventView)]
    return CanastaStepView(index=step.index, seat=step.seat, events=events, view=step.views[me])
