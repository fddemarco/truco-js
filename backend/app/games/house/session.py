"""A steal the house match at the table: `app.house`'s `Match` played by the platform's
seats.

Every human seat holds a token; server bots (a `HouseLevel` each) play as soon as it is their
turn. The table deals the next hand by itself after a wait (`deal_at`), long enough to see the
bots' last moves and who has the most cards. Rules cited as (R4.2) are in
`docs/rulebook-steal-the-house.md`.
"""

import random

import structlog

from app.cards import Suit
from app.games.characters import CHARACTER_NAMES, assign_characters
from app.games.house.schemas import (
    HouseCreate,
    HouseMoveView,
    HousePlay,
    HouseResultView,
    HouseSeatView,
    HouseStepView,
    HouseView,
)
from app.games.platform import GameError, Seat, TableGame
from app.games.table_schemas import CardModel, EventView, GameSpeed
from app.house.bots import HouseLevel, choose
from app.house.game import Card, Config, Event, Hand, HouseError, Match, Move, MoveKind

log = structlog.get_logger("game")

# The wait after a hand before the next deal (ms), by speed: time to see who won it.
DEAL_WAIT_MS: dict[GameSpeed, int] = {"normal": 6000, "fast": 3000, "instant": 0}
# The longest the table shows a move of someone else (ms): the beats of the frontend's
# `lib/house/session.svelte.ts`, thinking included.
SHOW_MS = 2000
MAX_EVENTS = 40  # the table's event log


def config(body: HouseCreate) -> Config:
    return Config(len(body.seats), body.target)


def seats(body: HouseCreate) -> list[Seat]:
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


def card_model(card: Card) -> CardModel:
    return CardModel(number=card.number, suit=str(card.suit))


def move_view(move: Move) -> HouseMoveView:
    return HouseMoveView(kind=move.kind, card=card_model(move.card), target=move.target)


def to_move(body: HousePlay) -> Move:
    try:
        card = Card(body.card.number, Suit(body.card.suit))
    except ValueError as e:
        raise GameError(f"no such card: {body.card.number} of {body.card.suit}s") from e
    return Move(body.kind, card, body.target if body.kind == MoveKind.STEAL else None)


class HouseSession(TableGame[HouseView]):
    """A steal the house match at the table."""

    game = "house"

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
            raise GameError(f"this match needs {config.players} seats")
        if any(s.kind == "bot" and not isinstance(s.bot, HouseLevel) for s in seats):
            raise GameError("every steal the house bot needs its level")
        super().__init__(game_id, seats, speed)
        self.config = config
        self.rng = rng or random.Random()
        self.match = Match(config, self.rng)
        self.assisted = assisted
        self._shown = 0  # the current hand's events already in the table's log
        self._last_hand: HouseResultView | None = None
        # The turn a hint was worked out for, and the hint: once per turn, not per view.
        self._hint: tuple[tuple[int, int], HouseMoveView] | None = None

    # --- requests -------------------------------------------------------------------

    def play(self, token: str, body: HousePlay) -> HouseView:
        """The token's seat plays a card; the bots after it play too."""
        with self.lock:
            seat = self._seen(token)
            self._check_running()
            hand = self.match.hand
            if hand is None or hand.finished:
                raise GameError("no hand is being played")
            self._play(seat, to_move(body))
            self._run_bots()
            self._touch()
            return self._view(seat, None, body.since)

    # --- the platform's hooks ---------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.ended is not None or self.match.finished

    def describe(self) -> str:
        p = self.match
        out = [super().describe(), f"score {p.score} (target {p.config.target}), dealer {p.dealer}"]
        hand = p.hand
        if hand is not None:
            out.append(f"table {[str(c) for c in hand.table]}, stock {len(hand.stock)}")
            for i, cards in enumerate(hand.hands):
                out.append(
                    f"  seat {i} holds {[str(c) for c in cards]}, "
                    f"house of {len(hand.houses[i])}, top {hand.top(i)}"
                )
            out.append(f"to act: {hand.to_act}, last taker {hand.last_taker}")
        return "\n".join(out)

    def _can_deal(self) -> bool:
        hand = self.match.hand
        return self.started and (hand is None or hand.finished) and not self.finished

    def _deal_wait_ms(self) -> int:
        """The time to see who won, after the moves still to be shown: the bots play out the
        hand in the request of a person's last card."""
        if self.match.hand is None or self.speed == "instant":
            return 0
        pending = 0
        for step in reversed(self.steps):
            pending += SHOW_MS
            if step.seat is None or self.seats[step.seat].kind == "human":
                break
        return DEAL_WAIT_MS[self.speed] + pending

    def _deal(self) -> None:
        self.deal_at = None
        self.match.deal()
        self._shown = 0
        self._log_events()
        self._commit(None)
        self.previous_deal_step, self.deal_step = self.deal_step, self._next_step - 1
        log.info(
            "game.dealt",
            game_id=self.id,
            hand_number=len(self.match.history) + 1,
            dealer=self.match.dealer,
        )
        self._run_bots()

    def _bot_to_act(self) -> int | None:
        hand = self.match.hand
        if hand is None or hand.to_act is None:
            return None
        return hand.to_act if self.seats[hand.to_act].kind == "bot" else None

    def _bot_move(self, seat: int) -> bool:
        """A bot plays; one that fails is logged and plays its first legal move."""
        hand = self.match.hand
        assert hand is not None
        try:
            move = choose(hand, seat, self.seats[seat].bot, self.rng)
        except Exception:
            log.exception("game.bot_failed", game_id=self.id, seat=seat)
            move = hand.legal(seat)[0]
        self._play(seat, move)
        return True

    def _add_steps(self, view: HouseView, me: int | None, since: int | None) -> None:
        hand = self.match.hand
        steps, view.base = self._steps_since(me, since, hand is not None and not hand.finished)
        view.steps = [
            HouseStepView(index=s.index, seat=s.seat, events=s.events, view=s.views[me])
            for s in steps
        ]

    def _build_view(self, me: int | None, look: int | None, now: int) -> HouseView:
        p = self.match
        hand = p.hand
        view = HouseView(
            id=self.id,
            version=self.version,
            server_ms=now,
            started=self.started,
            seats=[
                HouseSeatView(
                    seat=i,
                    name=s.name,
                    character=s.character,
                    marker=s.marker,
                    kind=s.kind,
                    joined=s.joined,
                    online=s.online(now),
                    cards=len(hand.hands[i]) if hand is not None else 0,
                    house=len(hand.houses[i]) if hand is not None else 0,
                    top=_top(hand, i),
                )
                for i, s in enumerate(self.seats)
            ],
            score=list(p.score),
            to_act=hand.to_act if hand is not None else None,
            can_deal=self._can_deal(),
            deal_at=self.deal_at,
            events=list(self.events),
            me=me,
            target=p.config.target,
            hand_number=len(p.history) + int(hand is not None and hand.result is None),
            dealer=p.dealer if hand is not None else None,
            winner=p.winner,
            finished=self.finished,
            assisted=self.assisted,
            last_hand=self._last_hand,
        )
        if hand is not None:
            view.table = [card_model(c) for c in hand.table]
            view.stock = len(hand.stock)
            view.last_taker = hand.last_taker
            if me is not None:
                view.my_cards = [card_model(c) for c in hand.hands[me]]
            if me is not None and self.ended is None:
                view.moves = [move_view(m) for m in hand.legal(me)]
                if self.assisted and view.moves and self.seats[me].kind == "human":
                    view.hint = self._hint_for(hand, me)
        return view

    # --- internals ------------------------------------------------------------------

    def _hint_for(self, hand: Hand, me: int) -> HouseMoveView:
        """What a hard bot would play, with its own dice: the same turn gives the same
        hint, and the match's rng (the deals) is never touched."""
        turn = (len(self.match.history), len(hand.seen))
        if self._hint is None or self._hint[0] != turn:
            rng = random.Random(f"{self.id}:{turn}")
            self._hint = turn, move_view(choose(hand, me, HouseLevel.HARD, rng))
        return self._hint[1]

    def _play(self, seat: int, move: Move) -> None:
        hand = self.match.hand
        assert hand is not None
        try:
            hand.play(seat, move)
        except HouseError as e:
            raise GameError(str(e)) from e
        self._log_events()
        if hand.result is not None:
            self._last_hand = HouseResultView(
                cards=list(hand.result.cards), winner=hand.result.winner
            )
            self.match.close()
            p = self.match
            log.info("game.hand_counted", game_id=self.id, cards=list(hand.result.cards))
            if p.finished:
                self._event(EventView(kind="result", points=list(p.score), team=p.winner))
                log.info("game.finished", game_id=self.id, winner=p.winner, score=list(p.score))
        self._commit(seat)

    def _log_events(self) -> None:
        """The hand's new events into the table's log (and the step being built)."""
        hand = self.match.hand
        assert hand is not None
        for e in hand.events[self._shown :]:
            self._event(_event_view(e))
        self._shown = len(hand.events)

    def _event(self, event: EventView) -> None:  # type: ignore[override]
        super()._event(event, keep=MAX_EVENTS)


def _top(hand: Hand | None, seat: int) -> CardModel | None:
    top = hand.top(seat) if hand is not None else None
    return card_model(top) if top is not None else None


def _event_view(e: Event) -> EventView:
    return EventView(
        kind=e.kind,
        seat=e.seat,
        card=card_model(e.card) if e.card is not None else None,
        cards=[card_model(c) for c in e.cards] if e.cards else None,
        target=e.target,
        number=e.number,
        points=list(e.points) if e.points else None,
        team=e.winner,
    )
