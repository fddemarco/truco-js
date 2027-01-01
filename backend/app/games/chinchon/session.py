"""A chinchón partida at the table: `app.chinchon`'s `Partida` played by the platform's seats.

Every human seat holds a token; server bots (a `ChinchonLevel` each) play as soon as it is
their turn, a step for the draw and one for the throw. A hand ends at a cut (or when the mazo
runs out twice): everyone lays down, the count is added at once, and the table deals the
next hand by itself after a wait (`deal_at`), long enough to read everyone's juegos. Rules
cited as (C6.3) are in `docs/reglamento-chinchon.md`.
"""

import random

import structlog

from app.cards import Suit
from app.chinchon.bots import ChinchonLevel, choose
from app.chinchon.cards import Card, Comodin, Piece
from app.chinchon.game import ChinchonError, Config, Event, Hand, Move, Partida, Phase
from app.chinchon.melds import arrange, is_chinchon
from app.chinchon.party import REGISTRY as PARTY_REGISTRY
from app.chinchon.party import ChinchonParty
from app.games.characters import CHARACTER_NAMES, assign_characters
from app.games.chinchon.schemas import (
    ArrangementView,
    ChinchonCardIn,
    ChinchonCreate,
    ChinchonMoveView,
    ChinchonPlay,
    ChinchonPlayerStats,
    ChinchonSeatView,
    ChinchonStepView,
    ChinchonView,
    HandResultView,
    SeatHandView,
)
from app.games.party_view import party_view
from app.games.platform import GameError, Seat, Step, TableGame
from app.games.table_schemas import CardModel, EventView, GameSpeed
from app.party.core import PartySetup

log = structlog.get_logger("game")

# The wait after a hand before the next deal (ms), by speed: time to read everyone's juegos.
DEAL_WAIT_MS: dict[GameSpeed, int] = {"normal": 10000, "fast": 5000, "instant": 0}
MAX_EVENTS = 40  # the table's event log


def config(body: ChinchonCreate) -> Config:
    return Config(len(body.seats), body.deck, body.limit, body.menos_diez, body.reenganche)


def seats(body: ChinchonCreate) -> list[Seat]:
    """The table's seats from a create request: characters without repeats, names
    defaulted."""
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


def known_cards(hand: Hand, players: int) -> list[list[Piece]]:
    """The cards each seat took from the pozo this hand and still holds: everyone saw them
    taken, and a card thrown again leaves (the bots' public information)."""
    known: list[list[Piece]] = [[] for _ in range(players)]
    for e in hand.events:
        if e.seat is None or e.card is None:
            continue
        if e.kind == "robar" and e.source == "pozo":
            known[e.seat].append(e.card)
        elif e.kind == "tirar" and e.card in known[e.seat]:
            known[e.seat].remove(e.card)
    return known


def card_model(card: Piece) -> CardModel:
    if isinstance(card, Comodin):
        if card.face is None:
            return CardModel(number=card.index, suit="comodin")
        card = card.face
    return CardModel(number=card.number, suit=str(card.suit))


def cards(pieces: list[Piece] | tuple[Piece, ...]) -> list[CardModel]:
    return [card_model(c) for c in pieces]


def to_card(card: ChinchonCardIn) -> Piece:
    if card.suit == "comodin":
        if card.number not in (1, 2):
            raise GameError("a comodín is number 1 or 2")
        return Comodin(card.number)
    try:
        return Card(card.number, Suit(card.suit))
    except ValueError as e:
        raise GameError(f"no such card: {card.number} de {card.suit}") from e


def hand_result(hand: Hand) -> HandResultView:
    return HandResultView(
        cutter=hand.cutter,
        chinchon=hand.chinchon,
        seats=[
            SeatHandView(
                seat=s,
                melds=[cards(m) for m in hand.laid[s].melds],
                laid_off=cards(hand.laid[s].laid_off),
                loose=cards(hand.laid[s].loose),
                points=hand.points[s],
            )
            for s in hand.seats
        ],
    )


class ChinchonSession(TableGame[ChinchonView]):
    """A chinchón partida at the table. Conga's (`app/games/conga/session.py`) is this one
    with its own partida and bots."""

    game = "chinchon"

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
            s.kind == "bot" and s.client_bot is None and not isinstance(s.bot, ChinchonLevel)
            for s in seats
        ):
            raise GameError("every bot needs its level")
        if party is not None:
            if any(s.client_bot for s in seats):
                raise GameError("client-side bots don't play Modo Fiesta yet")
            unknown = sorted(set(party.modifiers or ()) - set(PARTY_REGISTRY))
            if unknown:
                raise GameError(f"Unknown modifiers: {', '.join(unknown)}")
        super().__init__(game_id, seats, speed)
        self.config = config
        self.rng = rng or random.Random()
        self.partida = self._new_partida(party)
        self._shown = 0  # the current hand's events already in the table's log
        self._shown_partida = 0  # the partida's (eliminado, reenganche, resultado)
        self.assisted = assisted
        self._stats = [ChinchonPlayerStats(seat=i) for i in range(config.players)]

    # --- what conga changes ---------------------------------------------------------

    def _new_partida(self, party: PartySetup | None) -> Partida:
        run = ChinchonParty(party, self.config) if party is not None else None
        return Partida(self.config, self.rng, party=run)

    def _choose(self, hand: Hand, seat: int, level: ChinchonLevel, rng: random.Random) -> Move:
        """A server bot's move."""
        return choose(hand, seat, level, rng)

    def _piece(self, card: ChinchonCardIn) -> Piece:
        """The card a request names."""
        return to_card(card)

    # --- requests -------------------------------------------------------------------

    def play(self, token: str, move: ChinchonPlay) -> ChinchonView:
        """The token's seat draws, throws or cuts; the bots after it play too."""
        with self.lock:
            seat = self._seen(token)
            self._check_running()
            hand = self.partida.hand
            if hand is None or hand.finished:
                raise GameError("no hand is being played")
            card = self._piece(move.card) if move.card is not None else None
            self._play(seat, Move(move.kind, move.source, card))
            self._run_bots()
            self._touch()
            return self._view(seat, None, move.since)

    # --- the platform's hooks ---------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.ended is not None or self.partida.finished

    def _playing(self, seat: int) -> bool:
        return seat not in self.partida.out

    def describe(self) -> str:
        p = self.partida
        out = [
            super().describe(),
            f"scores {p.scores} (limit {p.config.limit}), out {sorted(p.out)}, dealer {p.dealer}",
        ]
        hand = p.hand
        if hand is not None:
            out.append(
                f"pozo {[str(c) for c in hand.pozo[-3:]]} ({len(hand.pozo)}), "
                f"mazo {len(hand.stock)}, rebuilt {hand.rebuilt}"
            )
            for seat, held in hand.hands.items():
                out.append(f"  seat {seat} holds {[str(c) for c in held]}")
            out.append(f"to act: {hand.to_act} ({hand.phase})")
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
        """A bot moves; one that fails is logged and plays its first legal move."""
        hand = self.partida.hand
        assert hand is not None
        try:
            self._play(seat, self._choose(hand, seat, self.seats[seat].bot, self.rng))
            return True
        except Exception:
            log.exception("game.bot_failed", game_id=self.id, seat=seat)
        legal = hand.legal(seat)
        if not legal:
            return False
        self._play(seat, legal[0])
        return True

    def _add_steps(self, view: ChinchonView, me: int | None, since: int | None) -> None:
        hand = self.partida.hand
        steps, view.base = self._steps_since(me, since, hand is not None and not hand.finished)
        view.steps = [_step_view(s, me) for s in steps]

    def _build_view(self, me: int | None, look: int | None, now: int) -> ChinchonView:
        p, config = self.partida, self.config
        hand = p.hand
        running = hand is not None and not hand.finished
        view = ChinchonView(
            game=self.game,
            id=self.id,
            version=self.version,
            server_ms=now,
            started=self.started,
            seats=[
                ChinchonSeatView(
                    seat=i,
                    name=s.name,
                    character=s.character,
                    marker=s.marker,
                    kind=s.kind,
                    joined=s.joined,
                    online=s.online(now),
                    cards=len(hand.hands.get(i, ())) if hand is not None and running else 0,
                    score=p.scores[i],
                    out=i in p.out,
                    rejoined=i in p.rejoined,
                )
                for i, s in enumerate(self.seats)
            ],
            score=list(p.scores),
            to_act=hand.to_act if hand is not None else None,
            can_deal=self._can_deal(),
            deal_at=self.deal_at,
            events=list(self.events),
            me=me,
            deck=config.deck,
            limit=config.limit,
            menos_diez=config.menos_diez,
            reenganche=config.reenganche,
            hand_number=len(p.history) + int(running),
            dealer=p.dealer if hand is not None else None,
            winner=p.winner,
            finished=self.finished,
            last_hand=self._last_hand,
            assisted=self.assisted,
        )
        if self.finished and self._stats is not None:
            view.player_stats = self._stats
        if p.party is not None:
            view.party = party_view(p.party, len(p.history))
        if hand is None:
            return view
        view.phase = hand.phase.value
        view.stock = len(hand.stock)
        view.pozo = card_model(hand.pozo[-1]) if hand.pozo else None
        view.pozo_size = len(hand.pozo)
        view.rebuilt = hand.rebuilt
        view.pozo_cards = cards(hand.pozo)
        view.known = [cards(k) for k in known_cards(hand, config.players)]
        if me is None or not running or me not in hand.hands:
            return view
        held = hand.hands[me]
        view.my_cards = cards(held)
        laid = arrange(held, config.numbers)
        view.arrangement = ArrangementView(
            melds=[cards(m) for m in laid.melds], loose=cards(laid.loose), points=laid.points
        )
        if hand.to_act == me and hand.phase == Phase.DISCARD:
            view.drawn = card_model(held[-1])
        if self.ended is not None:
            return view
        view.moves = [self._move_view(hand, me, m) for m in hand.legal(me)]
        if self.assisted and hand.to_act == me and self.seats[me].kind == "human":
            hint = self._choose(hand, me, ChinchonLevel.DIFICIL, self._hint_rng())
            view.hint = self._move_view(hand, me, hint)
        return view

    # --- internals ------------------------------------------------------------------

    _last_hand: HandResultView | None = None  # the last finished hand, everyone's juegos
    assisted = False  # games saved before hints existed
    _stats: list[ChinchonPlayerStats] | None = None  # and before they were counted

    def _hint_rng(self) -> random.Random:
        """A hint's own dice, seeded by the table's version: the same view gives the same
        hint, and the partida's rng (the deals) is never touched."""
        return random.Random(f"{self.id}:{self.version}")

    def _move_view(self, hand: Hand, me: int, move: Move) -> ChinchonMoveView:
        view = ChinchonMoveView(
            kind=move.kind,
            source=move.source,
            card=card_model(move.card) if move.card is not None else None,
        )
        if move.kind == "cortar" and move.card is not None:
            laid = hand.cut_with(me, move.card)
            assert laid is not None
            rest = list(hand.hands[me])
            rest.remove(move.card)
            view.points = laid.points
            view.chinchon = is_chinchon(rest, self.config.numbers)
        return view

    def _play(self, seat: int, move: Move) -> None:
        hand = self.partida.hand
        assert hand is not None
        try:
            hand.play(seat, move)
        except ChinchonError as e:
            raise GameError(str(e)) from e
        self._log_events()
        if hand.finished:
            self._last_hand = hand_result(hand)
            self._count(hand)
            self.partida.close()
            self._log_events()
            p = self.partida
            log.info(
                "game.hand_counted",
                game_id=self.id,
                cutter=hand.cutter,
                chinchon=hand.chinchon,
                points=hand.points,
            )
            if p.finished:
                log.info("game.finished", game_id=self.id, winner=p.winner, scores=p.scores)
        self._commit(seat)

    def _count(self, hand: Hand) -> None:
        """What a finished hand adds to each seat's numbers."""
        if self._stats is None:
            return
        for seat in hand.seats:
            before, points, cut = self._stats[seat], hand.points[seat], seat == hand.cutter
            # A new one each time: the steps' views keep the old.
            self._stats[seat] = ChinchonPlayerStats(
                seat=seat,
                cuts=before.cuts + cut,
                menos_diez=before.menos_diez + (cut and points < 0),
                chinchones=before.chinchones + (cut and hand.chinchon),
                points=before.points + max(0, points),
            )

    def _log_events(self) -> None:
        """The hand's and the partida's new events into the table's log (and the step being
        built)."""
        hand = self.partida.hand
        assert hand is not None
        for e in hand.events[self._shown :]:
            for view in _event_views(e):
                self._event(view)
        self._shown = len(hand.events)
        for e in self.partida.events[self._shown_partida :]:
            for view in _event_views(e):
                self._event(view)
        self._shown_partida = len(self.partida.events)

    def _event(self, event: EventView) -> None:  # type: ignore[override]
        super()._event(event, keep=MAX_EVENTS)


def _event_views(e: Event) -> list[EventView]:
    """An engine event as the table shows it to everyone: the card a seat put face down to
    cut and the one drawn from the mazo stay hidden."""
    view = EventView(kind=e.kind, seat=e.seat, source=e.source, power=e.power)
    public = e.kind in ("reparto", "tirar") or (e.kind == "robar" and e.source == "pozo")
    if public and e.card is not None:
        view.card = card_model(e.card)
    if e.kind in ("fin_mano", "resultado", "modificador"):
        view.points = [p or 0 for p in e.points]
    elif e.kind == "reenganche":
        view.number = e.points[0]
    if e.kind == "cortar" and e.chinchon:
        return [view, EventView(kind="chinchon", seat=e.seat)]
    return [view]


def _step_view(step: Step[ChinchonView], me: int | None) -> ChinchonStepView:
    return ChinchonStepView(
        index=step.index, seat=step.seat, events=step.events, view=step.views[me]
    )
