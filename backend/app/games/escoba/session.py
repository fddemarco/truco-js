"""An escoba partida at the table: `app.escoba`'s `Partida` played by the platform's seats.

Every human seat holds a token; server bots (a `EscobaLevel` each) play as soon as it is their
turn. A hand ends with its count (E8), added to the score at once; the table deals the next
one by itself after a wait (`deal_at`), long enough to read the count. Rules cited as (E5.2)
are in `docs/reglamento-escoba-15.md`.
"""

import random

import structlog

from app.cards import Suit
from app.escoba.bots import EscobaLevel, choose
from app.escoba.cards import SIETE_DE_ORO, Card, setenta
from app.escoba.game import Config, EscobaError, Event, Hand, Move, Partida
from app.escoba.party import REGISTRY as PARTY_REGISTRY
from app.escoba.party import EscobaParty
from app.games.characters import CHARACTER_NAMES, assign_characters
from app.games.escoba.schemas import (
    EscobaCardIn,
    EscobaCreate,
    EscobaMoveView,
    EscobaPlayerStats,
    EscobaSeatView,
    EscobaStepView,
    EscobaView,
    TeamCountView,
)
from app.games.party_view import party_view
from app.games.platform import GameError, Seat, Step, TableGame
from app.games.table_schemas import CardModel, EventView, GameSpeed
from app.party.core import PartySetup

log = structlog.get_logger("game")

# The wait after a hand before the next deal (ms), by speed: time to read the count.
DEAL_WAIT_MS: dict[GameSpeed, int] = {"normal": 6000, "fast": 3000, "instant": 0}
MAX_EVENTS = 40  # the table's event log


def config(body: EscobaCreate) -> Config:
    return Config(body.format, body.target)


def seats(body: EscobaCreate) -> list[Seat]:
    """The table's seats from a create request: characters without repeats, names
    defaulted, one per player of the format."""
    players = config(body).players
    if len(body.seats) != players:
        raise GameError(f"{body.format} needs {players} seats")
    characters = assign_characters([s.character for s in body.seats])
    out = []
    for i, (s, character) in enumerate(zip(body.seats, characters, strict=True)):
        if s.kind == "client_bot" and not s.client_bot:
            raise GameError("a client_bot seat needs its client_bot name")
        if s.kind in ("bot", "client_bot"):
            name = s.name.strip() or CHARACTER_NAMES[character]
            client = s.client_bot if s.kind == "client_bot" else None
            level = None if client else s.level
            out.append(Seat("bot", name, character, level, client_bot=client, marker=s.marker))
        else:
            out.append(Seat("human", s.name.strip() or f"Jugador {i + 1}", character))
    return out


def card_model(card: Card) -> CardModel:
    return CardModel(number=card.number, suit=str(card.suit))


def to_card(card: EscobaCardIn) -> Card:
    try:
        return Card(card.number, Suit(card.suit))
    except ValueError as e:
        raise GameError(f"no such card: {card.number} de {card.suit}") from e


def move_view(hand: Hand, move: Move) -> EscobaMoveView:
    return EscobaMoveView(
        card=card_model(move.card),
        take=[card_model(c) for c in move.take],
        escoba=bool(move.take) and len(move.take) == len(hand.table),
    )


def count_view(team: int, pile: list[Card], escobas: int, hand: Hand) -> TeamCountView:
    assert hand.result is not None
    c = hand.result[team]
    return TeamCountView(
        team=team,
        cards=len(pile),
        oros=sum(card.suit == Suit.ORO for card in pile),
        siete_de_oro=SIETE_DE_ORO in pile,
        setenta=setenta(pile),
        escobas=escobas,
        points_cartas=c.cartas,
        points_oros=c.oros,
        points_siete=c.siete,
        points_setenta=c.setenta,
        total=c.total,
    )


class EscobaSession(TableGame[EscobaView]):
    """An escoba partida at the table."""

    game = "escoba"

    def __init__(
        self,
        game_id: str,
        config: Config,
        seats: list[Seat],
        rng: random.Random | None = None,
        speed: GameSpeed = "normal",
        assisted: bool = False,
        party: PartySetup | None = None,
    ) -> None:
        if len(seats) != config.players:
            raise GameError(f"this partida needs {config.players} seats")
        if any(
            s.kind == "bot" and s.client_bot is None and not isinstance(s.bot, EscobaLevel)
            for s in seats
        ):
            raise GameError("every escoba bot needs its level")
        if party is not None:
            if any(s.client_bot for s in seats):
                raise GameError("client-side bots don't play Modo Fiesta yet")
            unknown = sorted(set(party.modifiers or ()) - set(PARTY_REGISTRY))
            if unknown:
                raise GameError(f"Unknown modifiers: {', '.join(unknown)}")
        super().__init__(game_id, seats, speed)
        self.config = config
        self.rng = rng or random.Random()
        run = EscobaParty(party, config) if party is not None else None
        self.partida = Partida(config, self.rng, party=run)
        self._shown = 0  # the current hand's events already in the table's log
        self.assisted = assisted
        self._stats = [EscobaPlayerStats(seat=i) for i in range(config.players)]
        self._full_hands = [0] * config.teams
        self._hand_escobas = [0] * config.players

    # --- requests -------------------------------------------------------------------

    def play(
        self, token: str, card: EscobaCardIn, take: list[EscobaCardIn], since: int | None = None
    ) -> EscobaView:
        """The token's seat plays `card`, lifting `take`; the bots after it play too."""
        with self.lock:
            seat = self._seen(token)
            self._check_running()
            hand = self.partida.hand
            if hand is None or hand.finished:
                raise GameError("no hand is being played")
            self._play(seat, Move(to_card(card), tuple(to_card(c) for c in take)))
            self._run_bots()
            self._touch()
            return self._view(seat, None, since)

    # --- the platform's hooks ---------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.ended is not None or self.partida.finished

    def _side(self, seat: int) -> int:
        return self.config.team_of(seat)

    def describe(self) -> str:
        p = self.partida
        out = [super().describe(), f"score {p.score} (target {p.config.target}), dealer {p.dealer}"]
        hand = p.hand
        if hand is not None:
            out.append(f"table {[str(c) for c in hand.table]}, stock {len(hand.stock)}")
            for i, cards in enumerate(hand.hands):
                out.append(f"  seat {i} holds {[str(c) for c in cards]}")
            out.append(f"to act: {hand.to_act}, piles {[len(x) for x in hand.piles]}")
        return "\n".join(out)

    def _can_deal(self) -> bool:
        hand = self.partida.hand
        return self.started and (hand is None or hand.finished) and not self.finished

    def _deal_wait_ms(self) -> int:
        return 0 if self.partida.hand is None else DEAL_WAIT_MS[self.speed]

    def _deal(self) -> None:
        self.deal_at = None
        self.partida.deal()
        self._shown = 0
        self._log_events()
        self._commit(None)
        self.previous_deal_step, self.deal_step = self.deal_step, self._next_step - 1
        log.info(
            "game.dealt",
            game_id=self.id,
            hand_number=len(self.partida.history) + 1,
            dealer=self.partida.dealer,
        )
        self._run_bots()

    def _bot_to_act(self) -> int | None:
        hand = self.partida.hand
        if hand is None or hand.to_act is None:
            return None
        seat = hand.to_act
        s = self.seats[seat]
        # A client-side bot is played by the host's browser.
        return seat if s.kind == "bot" and s.client_bot is None else None

    def _bot_move(self, seat: int) -> bool:
        """A bot plays; one that fails is logged and plays its first legal move."""
        hand = self.partida.hand
        assert hand is not None
        try:
            self._play(seat, choose(hand, seat, self.seats[seat].bot, self.rng))
            return True
        except Exception:
            log.exception("game.bot_failed", game_id=self.id, seat=seat)
        legal = hand.legal(seat)
        if not legal:
            return False
        self._play(seat, legal[0])
        return True

    def _add_steps(self, view: EscobaView, me: int | None, since: int | None) -> None:
        hand = self.partida.hand
        steps, view.base = self._steps_since(me, since, hand is not None and not hand.finished)
        view.steps = [_step_view(s, me) for s in steps]

    def _build_view(self, me: int | None, look: int | None, now: int) -> EscobaView:
        p, config = self.partida, self.config
        hand = p.hand
        view = EscobaView(
            id=self.id,
            version=self.version,
            server_ms=now,
            started=self.started,
            seats=[
                EscobaSeatView(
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
            events=list(self.events),
            me=me,
            format=config.format,
            target=config.target,
            teams=config.teams,
            hand_number=len(p.history) + int(hand is not None and hand.result is None),
            dealer=p.dealer if hand is not None else None,
            winner=p.winner,
            finished=self.finished,
            assisted=self.assisted,
        )
        if hand is not None:
            view.table = [card_model(c) for c in hand.table]
            view.stock = len(hand.stock)
            view.piles = [len(x) for x in hand.piles]
            view.escobas = list(hand.escobas)
            view.lifted = [[card_model(c) for c in pile] for pile in hand.piles]
            view.last_taker = hand.last_taker
            if any(m.open_hands for m in hand.rules) and not hand.finished:
                view.open_hands = [[card_model(c) for c in cards] for cards in hand.hands]
            if me is not None:
                view.my_cards = [card_model(c) for c in hand.hands[me]]
            if me is not None and self.ended is None:
                view.moves = [move_view(hand, m) for m in hand.legal(me)]
                if self.assisted and hand.to_act == me and self.seats[me].kind == "human":
                    hint = choose(hand, me, EscobaLevel.DIFICIL, self._hint_rng())
                    view.hint = move_view(hand, hint)
        view.last_count = self._last_count
        if self.finished and self._stats is not None:
            view.player_stats = self._stats
            view.full_hands = self._full_hands
        if p.party is not None:
            view.party = party_view(p.party, sum(p.score))
        return view

    # --- internals ------------------------------------------------------------------

    _last_count: list[TeamCountView] | None = None  # the last finished hand's count
    assisted = False  # games saved before hints existed
    _stats: list[EscobaPlayerStats] | None = None  # and before they were counted

    def _hint_rng(self) -> random.Random:
        """A hint's own dice, seeded by the table's version: the same view gives the same
        hint, and the partida's rng (the deals) is never touched."""
        return random.Random(f"{self.id}:{self.version}")

    def _play(self, seat: int, move: Move) -> None:
        hand = self.partida.hand
        assert hand is not None
        try:
            hand.play(seat, move)
        except EscobaError as e:
            raise GameError(str(e)) from e
        self._log_events()
        if hand.finished:
            self._last_count = [
                count_view(t, hand.piles[t], hand.escobas[t], hand)
                for t in range(self.config.teams)
            ]
            self.partida.close()
            p = self.partida
            log.info(
                "game.hand_counted", game_id=self.id, points=[c.total for c in hand.result or []]
            )
            if p.finished:
                self._event(EventView(kind="resultado", points=list(p.score), team=p.winner))
                log.info("game.finished", game_id=self.id, winner=p.winner, score=list(p.score))
        self._commit(seat)

    def _log_events(self) -> None:
        """The hand's new events into the table's log (and the step being built)."""
        hand = self.partida.hand
        assert hand is not None
        for e in hand.events[self._shown :]:
            self._count(e)
            for view in _event_views(e):
                self._event(view)
        self._shown = len(hand.events)

    def _count(self, e: Event) -> None:
        """What an event adds to each seat's numbers."""
        if self._stats is None:
            return
        if e.kind == "fin_mano":
            assert self.partida.hand is not None and self.partida.hand.result is not None
            self._hand_escobas = [0] * self.config.players
            for team, c in enumerate(self.partida.hand.result):
                self._full_hands[team] += bool(c.cartas and c.oros and c.siete and c.setenta)
        if e.kind not in ("muestra", "jugar", "resto") or e.seat is None or not e.cards:
            return
        lifted = [*e.cards, e.card] if e.card is not None else list(e.cards)
        before = self._stats[e.seat]
        self._hand_escobas[e.seat] += e.escoba
        # A new one each time: the steps' views keep the old.
        self._stats[e.seat] = EscobaPlayerStats(
            seat=e.seat,
            cards=before.cards + len(lifted),
            escobas=before.escobas + e.escoba,
            best_escobas=max(before.best_escobas, self._hand_escobas[e.seat]),
            sietes=before.sietes + (SIETE_DE_ORO in lifted),
        )

    def _event(self, event: EventView) -> None:  # type: ignore[override]
        super()._event(event, keep=MAX_EVENTS)


def _event_views(e: Event) -> list[EventView]:
    view = EventView(
        kind=e.kind,
        seat=e.seat,
        card=card_model(e.card) if e.card is not None else None,
        cards=[card_model(c) for c in e.cards] if e.cards else None,
        points=list(e.points) if e.points else None,
        power=e.power,
        team=e.team,
    )
    if e.escoba:
        return [view, EventView(kind="escoba", seat=e.seat)]
    return [view]


def _step_view(step: Step[EscobaView], me: int | None) -> EscobaStepView:
    return EscobaStepView(index=step.index, seat=step.seat, events=step.events, view=step.views[me])
