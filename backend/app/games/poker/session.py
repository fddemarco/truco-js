"""A partida of Texas hold'em at the table: `app.poker`'s `Partida` played by the platform's
seats, with play chips (docs/adr/0019).

Every human seat holds a token; server bots (a `PokerLevel` each) play as soon as it is their
turn. Each move, each street and the showdown is a step of its own, so clients can show the
board come out card by card. A view never has anyone else's cards until they are shown. The
table deals the next hand by itself after a wait (`deal_at`). Rules cited as (H7.4) are in
`docs/reglamento-poker.md`.
"""

import random

import structlog

from app.cards.english import EnglishCard
from app.games.characters import CHARACTER_NAMES, assign_characters
from app.games.platform import GameError, Seat, Step, TableGame
from app.games.poker.schemas import (
    MadeHandView,
    PokerCreate,
    PokerEventView,
    PokerHintView,
    PokerOptionsView,
    PokerPlay,
    PokerSeatView,
    PokerStepView,
    PokerView,
    PotView,
)
from app.games.table_schemas import CardModel, EventView, GameKind, GameSpeed
from app.poker.bots import PokerLevel, chance, choose
from app.poker.game import (
    IGUALAR,
    PASAR,
    Config,
    Event,
    Hand,
    Move,
    Partida,
    PokerError,
    blinds,
)
from app.poker.hands import best_five, kind_of, score

log = structlog.get_logger("game")

# The wait after a hand before the next deal (ms), by speed: time to read who won with what.
DEAL_WAIT_MS: dict[GameSpeed, int] = {"normal": 4500, "fast": 2500, "instant": 0}
# A hand everyone else folded has nothing to read.
FOLDED_WAIT_MS: dict[GameSpeed, int] = {"normal": 1500, "fast": 800, "instant": 0}
# How long the table shows each step (ms), by its first event: the beats of the frontend's
# `lib/poker/session.svelte.ts`, thinking included.
SHOW_MS = {
    "irse": 750,
    "pasar": 750,
    "igualar": 950,
    "apostar": 1100,
    "subir": 1100,
    "calle": 1100,
    "mostrar": 1800,
    "pozo": 1800,
}
QUICK = 0.5  # with no person left in the hand, the bots finish it at twice the speed
MAX_EVENTS = 60  # the table's event log
MOVES = ("irse", "pasar", "igualar", "apostar", "subir", "ciega")


def config(body: PokerCreate) -> Config:
    return Config(len(body.seats), body.stack, body.pace)


def seats(body: PokerCreate) -> list[Seat]:
    """The table's seats from a create request: characters without repeats, names defaulted."""
    characters = assign_characters([s.character for s in body.seats])
    out = []
    for i, (s, character) in enumerate(zip(body.seats, characters, strict=True)):
        if s.kind == "bot":
            name = s.name.strip() or CHARACTER_NAMES[character]
            out.append(Seat("bot", name, character, s.level, marker=s.marker))
        else:
            out.append(Seat("human", s.name.strip() or f"Jugador {i + 1}", character))
    return out


class PokerSession(TableGame[PokerView]):
    """A partida of Texas hold'em at the table."""

    game = GameKind.POKER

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
        if any(s.kind == "bot" and not isinstance(s.bot, PokerLevel) for s in seats):
            raise GameError("every poker bot needs its level")
        super().__init__(game_id, seats, speed)
        self.rng = rng or random.Random()
        self.partida = Partida(config, self.rng)
        self.assisted = assisted
        self._shown = 0  # the current hand's events already in the table's log

    # --- requests -------------------------------------------------------------------

    def play(self, token: str, body: PokerPlay) -> PokerView:
        """The token's seat moves; the bots after it, and the table, go on from there."""
        with self.lock:
            seat = self._seen(token)
            self._check_running()
            hand = self.partida.hand
            if hand is None or hand.finished:
                raise GameError("no hand is being played")
            if body.kind == "apostar" and body.to is None:
                raise GameError("apostar needs `to`")
            try:
                hand.play(seat, Move(body.kind, body.to or 0))
            except PokerError as e:
                raise GameError(str(e)) from e
            self._played(seat)
            self._run_bots()
            self._touch()
            return self._view(seat, None, body.since)

    # --- the platform's hooks ---------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.ended is not None or self.partida.finished

    def _playing(self, seat: int) -> bool:
        return seat not in self.partida.places

    def describe(self) -> str:
        p = self.partida
        out = [super().describe(), f"chips {p.stacks}, places {p.places}, hands {p.played}"]
        h = p.hand
        if h is not None:
            out.append(f"button {h.button}, blinds {h.small}/{h.big}, {h.street}: {_text(h.board)}")
            out += [
                f"  seat {s} holds {_text(h.holes[s])}, bet {h.bets[s]}, in all {h.totals[s]}"
                f"{' (folded)' if s in h.folded else ''}"
                for s in h.seats
            ]
            out.append(f"to act: {h.to_act}, bet {h.current}, last raise {h.step}")
        return "\n".join(out)

    def _can_deal(self) -> bool:
        hand = self.partida.hand
        return self.started and (hand is None or hand.finished) and not self.finished

    def _deal_wait_ms(self) -> int:
        """The time to read how the hand ended, after the steps still to be shown: bots can
        play the rest of a hand in the request of a person's last move."""
        hand = self.partida.hand
        if hand is None or hand.result is None or self.speed == "instant":
            return 0
        pending = 0.0
        for step in reversed(self.steps):
            kind = step.events[0].kind if step.events else ""
            if kind not in SHOW_MS:
                break
            watched = any(
                s.kind == "human" and s.dealt and not s.folded for s in step.views[None].seats
            )
            pending += SHOW_MS[kind] * (1 if watched else QUICK)
            if step.seat is not None and self.seats[step.seat].kind == "human":
                break
        wait = DEAL_WAIT_MS if hand.result.showdown else FOLDED_WAIT_MS
        return wait[self.speed] + int(pending)

    def _deal(self) -> None:
        self.deal_at = None
        hand = self.partida.deal()
        self._shown = 0
        self._log_events(hand)
        self._commit(None)
        self.previous_deal_step, self.deal_step = self.deal_step, self._next_step - 1
        log.info(
            "game.dealt",
            game_id=self.id,
            hand_number=self.partida.played + 1,
            button=hand.button,
            blinds=[hand.small, hand.big],
        )
        self._go_on(hand)
        self._run_bots()

    def _bot_to_act(self) -> int | None:
        hand = self.partida.hand
        seat = hand.to_act if hand is not None else None
        return seat if seat is not None and self.seats[seat].kind == "bot" else None

    def _bot_move(self, seat: int) -> bool:
        """A bot plays; one that fails is logged and stays in for free or folds."""
        hand = self.partida.hand
        assert hand is not None
        try:
            hand.play(seat, choose(hand, seat, self.seats[seat].bot, self.rng))
        except Exception:
            log.exception("game.bot_failed", game_id=self.id, seat=seat)
            options = hand.options(seat)
            hand.play(seat, IGUALAR if options and options.call else PASAR)
        self._played(seat)
        return True

    def _add_steps(self, view: PokerView, me: int | None, since: int | None) -> None:
        hand = self.partida.hand
        steps, view.base = self._steps_since(me, since, hand is not None and not hand.finished)
        view.steps = [_step_view(s, me) for s in steps]

    def _build_view(self, me: int | None, look: int | None, now: int) -> PokerView:
        p = self.partida
        hand = p.hand
        # Between hands the table still shows the last one, at its own blinds.
        level = p.level if hand is None or not hand.finished else (p.played - 1) // p.config.pace
        small, big = (hand.small, hand.big) if hand is not None else blinds(level)
        number = p.played + int(hand is not None and not hand.finished)
        view = PokerView(
            id=self.id,
            version=self.version,
            server_ms=now,
            started=self.started,
            seats=[self._seat_view(i, s, now) for i, s in enumerate(self.seats)],
            score=list(p.stacks),
            to_act=hand.to_act if hand is not None else None,
            can_deal=self._can_deal(),
            deal_at=self.deal_at,
            events=events_of(self.events),
            me=me,
            stack=p.config.stack,
            pace=p.config.pace,
            hand_number=number,
            small=small,
            big=big,
            next_blinds=list(blinds(level + 1)),
            level_hands=(level + 1) * p.config.pace - max(number, 1) + 1,
            assisted=self.assisted,
            winner=p.winner,
            finished=self.finished,
        )
        if hand is None:
            return view
        view.button, view.small_seat, view.big_seat = hand.button, hand.small_seat, hand.big_seat
        view.street = hand.street
        view.board = cards_view(hand.board)
        view.pot = hand.pot
        view.pots = [PotView(amount=x.amount, seats=list(x.seats)) for x in hand.pots()]
        view.hand_over = hand.finished
        view.showdown = hand.result is not None and hand.result.showdown
        if me is not None and me in hand.holes:
            view.my_cards = cards_view(hand.holes[me])
            if me not in hand.folded:
                view.my_hand = made_view(hand, me)
        options = hand.options(me) if me is not None and self.ended is None else None
        if me is not None and options is not None:
            view.options = PokerOptionsView(
                call=options.call, min_to=options.min_to, max_to=options.max_to
            )
            if self.assisted and self.seats[me].kind == "human":
                view.hint = self._hint(hand, me)
        return view

    # --- internals ------------------------------------------------------------------

    def _seat_view(self, i: int, s: Seat, now: int) -> PokerSeatView:
        p = self.partida
        hand = p.hand
        view = PokerSeatView(
            seat=i,
            name=s.name,
            character=s.character,
            marker=s.marker,
            kind=s.kind,
            joined=s.joined,
            online=s.online(now),
            chips=p.stacks[i],
            place=p.places.get(i),
        )
        if hand is None or i not in hand.holes:
            return view
        view.dealt = True
        view.folded = i in hand.folded
        view.all_in = not hand.finished and hand.all_in(i)
        view.bet = 0 if hand.finished else hand.bets[i]
        view.did = _did(hand, i)
        if i in hand.shown:
            view.cards = cards_view(hand.holes[i])
            view.made = made_view(hand, i)
        if hand.result is not None:
            view.won = hand.result.won(i)
        return view

    def _hint(self, hand: Hand, seat: int) -> PokerHintView:
        """What a dificil bot would do. Its dice are its own, seeded by the moves so far: the
        same table gives the same hint, and the partida's (the deals) are never touched."""
        rng = random.Random(f"{self.id}:{self.partida.played}:{len(hand.events)}")
        move = choose(hand, seat, PokerLevel.DIFICIL, rng)
        return PokerHintView(
            kind=move.kind,
            to=move.to if move.kind == "apostar" else None,
            chance=round(100 * chance(hand, seat, rng)),
        )

    def _played(self, seat: int) -> None:
        """A seat moved: its step, and whatever the table does by itself after it."""
        hand = self.partida.hand
        assert hand is not None
        self._log_events(hand)
        if hand.finished:
            self._close(hand)
        self._commit(seat)
        self._go_on(hand)

    def _go_on(self, hand: Hand) -> None:
        """While nobody has to speak, the table deals the next cards and compares, a step for
        each (H7.3)."""
        while hand.due:
            hand.advance()
            self._log_events(hand)
            if hand.finished:
                self._close(hand)
            self._commit(None)

    def _close(self, hand: Hand) -> None:
        p = self.partida
        for seat in p.close():
            self._log(PokerEventView(kind="afuera", seat=seat, number=p.places[seat]))
        people = [i for i in p.playing if self.seats[i].kind == "human"]
        if not p.finished and not people:
            p.stop()  # nobody left to play it for (H9.3)
        log.info("game.hand_counted", game_id=self.id, chips=list(p.stacks), pot=hand.pot)
        if p.finished:
            self._log(PokerEventView(kind="resultado", seat=p.winner))
            log.info("game.finished", game_id=self.id, winner=p.winner, places=p.places)

    def _log_events(self, hand: Hand) -> None:
        """The hand's new events into the table's log (and the step being built)."""
        for e in hand.events[self._shown :]:
            self._log(_event_view(e))
        self._shown = len(hand.events)

    def _log(self, event: PokerEventView) -> None:
        self._event(event, keep=MAX_EVENTS)


def cards_view(cards: list[EnglishCard] | tuple[EnglishCard, ...]) -> list[CardModel]:
    return [CardModel(number=c.number, suit=c.suit) for c in cards]


def made_view(hand: Hand, seat: int) -> MadeHandView:
    cards = [*hand.holes[seat], *hand.board]
    return MadeHandView(kind=kind_of(score(cards)), cards=cards_view(best_five(cards)))


def events_of(events: list[EventView]) -> list[PokerEventView]:
    return [e for e in events if isinstance(e, PokerEventView)]


def _did(hand: Hand, seat: int) -> str | None:
    """The seat's last move on this street, or its blind."""
    for e in reversed(hand.events):
        if e.kind == "calle":
            return "irse" if seat in hand.folded else None
        if e.seat == seat and e.kind in MOVES:
            return e.kind
    return None


def _text(cards: list[EnglishCard] | tuple[EnglishCard, ...]) -> str:
    return ", ".join(str(c) for c in cards)


def _event_view(e: Event) -> PokerEventView:
    return PokerEventView(
        kind=e.kind,
        seat=e.seat,
        amount=e.amount,
        to=e.to,
        all_in=e.all_in,
        cards=cards_view(e.cards) if e.cards else None,
        street=e.street,
    )


def _step_view(step: Step[PokerView], me: int | None) -> PokerStepView:
    return PokerStepView(
        index=step.index, seat=step.seat, events=events_of(step.events), view=step.views[me]
    )
