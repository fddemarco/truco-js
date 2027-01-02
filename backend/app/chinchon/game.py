"""Chinchón: a hand (deal, draw, discard, cut, the count) and a match (hands until one
player is left).

Rules cited as (C6.1) are in `docs/rulebook-chinchon.md`.
"""

from __future__ import annotations

import random
from dataclasses import dataclass, field
from enum import StrEnum
from typing import ClassVar, Literal

from app.chinchon.cards import DeckSize, Joker, Piece, deck, order
from app.chinchon.melds import Arrangement, LaidDown, arrange, is_chinchon, lay_down

HAND_SIZE = 7  # (C3.1)
MAX_CUT = 5  # loose points a cut allows (C6.1)
MINUS_TEN = -10  # (C7.2)
LIMITS = (100, 101)  # (C8.1)
PLAYERS = (2, 3, 4)  # (C2.1)

Source = Literal["stock", "pile"]


class ChinchonError(Exception):
    """A move the rules don't allow."""


@dataclass(frozen=True)
class Config:
    limits: ClassVar[tuple[int, ...]] = LIMITS

    players: int = 4
    deck: DeckSize = 50  # (C1.1)
    limit: int = 100  # (C8.1)
    minus_ten: bool = True  # (C7.2)
    rejoin: bool = False  # (C8.2)

    def __post_init__(self) -> None:
        if self.players not in PLAYERS:
            raise ValueError(f"chinchón is played by {PLAYERS[0]} to {PLAYERS[-1]}")
        if self.deck not in (40, 48, 50):
            raise ValueError("the deck has 40, 48 or 50 cards")
        if self.limit not in self.limits:
            raise ValueError(f"the limit is one of {self.limits}")

    @property
    def numbers(self) -> tuple[int, ...]:
        return order(self.deck)

    def cards(self) -> list[Piece]:
        """The deck a hand is dealt from (C1.1)."""
        return deck(self.deck)


class Phase(StrEnum):
    DRAW = "draw"  # take a card from the stock or the pile (C4.1)
    DISCARD = "discard"  # throw one, or cut (C4.2)
    OVER = "over"


@dataclass(frozen=True)
class Move:
    """`draw` from a `source`, `discard` a `card`, or `cut` putting `card` face down."""

    kind: Literal["draw", "discard", "cut"]
    source: Source | None = None
    card: Piece | None = None


@dataclass(frozen=True)
class Event:
    """What happened, for the views and the log.

    - deal: a deal (`seat` the dealer, `card` the first pile)
    - draw: `seat` drew from `source` (`card` only when it was the pile's, which all see)
    - discard: `seat` threw `card` to the pile
    - rearrange: the stock ran out and the pile became the stock (C7.4)
    - cut: `seat` cut (`chinchon` when it was one)
    - hand_end: the count (`points` per seat; None for a seat out of the game)
    """

    kind: str
    seat: int | None = None
    source: Source | None = None
    card: Piece | None = None
    chinchon: bool = False
    points: tuple[int | None, ...] = ()


@dataclass
class Hand:
    """One hand, from the deal to the count (C3 to C7), among the seats still in. Conga's
    (`app/conga/game.py`) changes how it opens, who may cut and when cards are laid off."""

    config: Config
    seats: list[int]  # the seats still in the game, in order
    dealer: int
    rng: random.Random
    stock: list[Piece] = field(default_factory=list)
    pile: list[Piece] = field(default_factory=list)
    hands: dict[int, list[Piece]] = field(default_factory=dict)
    to_act: int | None = None
    phase: Phase = Phase.DRAW
    taken: Piece | None = None  # the card just taken from the pile (C4.3)
    rebuilt: bool = False  # the pile already became the stock once (C7.4)
    events: list[Event] = field(default_factory=list)
    cutter: int | None = None
    chinchon: bool = False
    laid: dict[int, LaidDown] = field(default_factory=dict)  # each seat's hand at the end
    points: dict[int, int] = field(default_factory=dict)  # the count, by seat

    def __post_init__(self) -> None:
        self.stock = self.config.cards()
        self.rng.shuffle(self.stock)
        self.hands = {s: [] for s in self.seats}
        seat = self.dealer
        for _ in range(HAND_SIZE * len(self.seats)):  # one at a time (C3.1)
            seat = self._after(seat)
            self.hands[seat].append(self.stock.pop())
        self._open()

    def _open(self) -> None:
        """The first pile, and the turn to the dealer's next (C3.1, C3.3)."""
        self.pile = [self.stock.pop()]
        self.events.append(Event("deal", self.dealer, card=self.pile[-1]))
        self.to_act = self._after(self.dealer)

    def _after(self, seat: int) -> int:
        """The next seat still in the game (C3.3)."""
        i = self.seats.index(seat) if seat in self.seats else -1
        if i < 0:
            later = [s for s in self.seats if s > seat]
            return later[0] if later else self.seats[0]
        return self.seats[(i + 1) % len(self.seats)]

    # --- what a seat may do -------------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.phase == Phase.OVER

    def can_throw(self, card: Piece) -> bool:
        """A joker never goes to the pile (C4.4), nor the card just taken from it (C4.3)."""
        return not isinstance(card, Joker) and card != self.taken

    def cut_with(self, seat: int, card: Piece) -> Arrangement | None:
        """How `seat` would lay down putting `card` face down, if that cut is allowed (C6.1)."""
        if seat != self.to_act or self.phase != Phase.DISCARD:
            return None
        hand = self.hands[seat]
        if card not in hand or isinstance(card, Joker):
            return None
        rest = list(hand)
        rest.remove(card)
        laid = arrange(rest, self.config.numbers)
        return laid if laid.points <= MAX_CUT else None

    def legal(self, seat: int) -> list[Move]:
        if seat != self.to_act or self.finished:
            return []
        if self.phase == Phase.DRAW:
            return [Move("draw", "stock"), Move("draw", "pile")]
        hand = self.hands[seat]
        moves = [Move("discard", card=c) for c in hand if self.can_throw(c)]
        moves += [Move("cut", card=c) for c in hand if self.cut_with(seat, c) is not None]
        return moves

    # --- moves --------------------------------------------------------------------------

    def play(self, seat: int, move: Move) -> None:
        if self.finished:
            raise ChinchonError("the hand is over")
        if seat != self.to_act:
            raise ChinchonError("not your turn")
        if move.kind == "draw":
            self._draw(seat, move.source)
        elif move.kind == "discard":
            self._throw(seat, move.card)
        elif move.kind == "cut":
            self._cut(seat, move.card)
        else:
            raise ChinchonError(f"unknown move {move.kind}")

    def _draw(self, seat: int, source: Source | None) -> None:
        if self.phase != Phase.DRAW:
            raise ChinchonError("you already drew: throw a card or cut")
        if source == "pile":
            card = self.pile.pop()
            self.taken = card
            self.events.append(Event("draw", seat, "pile", card))
        elif source == "stock":
            card = self.stock.pop()  # never empty: the hand ends when it runs out (_throw)
            self.taken = None
            self.events.append(Event("draw", seat, "stock"))
        else:
            raise ChinchonError("draw from the stock or the pile")
        self.hands[seat].append(card)
        self.phase = Phase.DISCARD

    def _rebuild(self) -> bool:
        """The pile but its top card, shuffled, becomes the stock, once (C7.4)."""
        if self.rebuilt or len(self.pile) < 2:
            return False
        self.rebuilt = True
        self.stock, self.pile = self.pile[:-1], self.pile[-1:]
        self.rng.shuffle(self.stock)
        self.events.append(Event("rearrange", self.dealer))
        return True

    def _throw(self, seat: int, card: Piece | None) -> None:
        if self.phase != Phase.DISCARD:
            raise ChinchonError("draw a card first")
        hand = self.hands[seat]
        if card is None or card not in hand:
            raise ChinchonError("you don't have that card")
        if isinstance(card, Joker):
            raise ChinchonError("a joker can't be thrown")  # (C4.4)
        if card == self.taken:
            raise ChinchonError("you can't throw the card you took from the pile")  # (C4.3)
        hand.remove(card)
        self.pile.append(card)
        self.events.append(Event("discard", seat, card=card))
        self.taken = None
        self.phase = Phase.DRAW
        self.to_act = self._after(seat)
        if not self.stock and not self._rebuild():
            self._close(None)  # the stock ran out a second time (C7.4)

    def _cut(self, seat: int, card: Piece | None) -> None:
        if self.phase != Phase.DISCARD:
            raise ChinchonError("draw a card first")
        if card is None or card not in self.hands[seat]:
            raise ChinchonError("you don't have that card")
        laid = self.cut_with(seat, card)
        if laid is None:
            raise ChinchonError("too many points left to cut")  # (C6.1)
        self.hands[seat].remove(card)  # face down (C6.2)
        self.cutter = seat
        self.chinchon = is_chinchon(self.hands[seat], self.config.numbers)
        if self.chinchon:
            laid = Arrangement((tuple(self.hands[seat]),))
        self.events.append(Event("cut", seat, card=card, chinchon=self.chinchon))
        self.laid[seat] = LaidDown([list(m) for m in laid.melds], [], list(laid.loose))
        self._close(seat)

    def _lays_off(self) -> bool:
        """Whether cards may be laid off on the others' melds (C6.3)."""
        return True

    def _close(self, cutter: int | None) -> None:
        """Everyone lays down, in order from the cutter's next (C6.3) or, with no cut, from
        the seat to draw (C7.4); then the count (C7)."""
        numbers = self.config.numbers
        own = self.laid[cutter] if cutter is not None else LaidDown()
        table: list[list[Piece]] = [list(m) for m in own.melds]
        start = self._after(cutter) if cutter is not None else self.to_act
        assert start is not None
        seat = start
        for _ in range(len(self.seats)):
            if seat != cutter:
                shared = table if self._lays_off() else []
                self.laid[seat] = lay_down(self.hands[seat], shared, numbers)
            seat = self._after(seat)
        for s in self.seats:
            self.points[s] = self.laid[s].points
        if cutter is not None and not self.laid[cutter].loose:
            clean = MINUS_TEN if self.config.minus_ten else 0  # (C7.2, C7.3)
            self.points[cutter] = clean
        self.to_act = None
        self.phase = Phase.OVER
        self.events.append(
            Event(
                "hand_end",
                cutter,
                chinchon=self.chinchon,
                points=tuple(self.points.get(s) for s in range(self.config.players)),
            )
        )


@dataclass
class Match:
    """Hands until one player is left (C8, C9)."""

    config: Config
    rng: random.Random
    dealer: int = -1
    scores: list[int] = field(default_factory=list)
    out: set[int] = field(default_factory=set)  # seats out of the game (C8.1)
    rejoined: set[int] = field(default_factory=set)  # seats that used their rejoin
    hand: Hand | None = None
    history: list[dict[int, int]] = field(default_factory=list)
    winner: int | None = None
    events: list[Event] = field(default_factory=list)  # eliminated, rejoin, result

    def __post_init__(self) -> None:
        self.scores = [0] * self.config.players
        if self.dealer < 0:
            self.dealer = self.rng.randrange(self.config.players)  # drawn (C3.2)

    @property
    def finished(self) -> bool:
        return self.winner is not None

    @property
    def seats_in(self) -> list[int]:
        return [s for s in range(self.config.players) if s not in self.out]

    def deal(self) -> Hand:
        """The next hand; the next seat still in deals (C3.2)."""
        if self.finished:
            raise ChinchonError("the match is over")
        if self.hand is not None:
            if not self.hand.finished:
                raise ChinchonError("the hand is still being played")
            later = [s for s in self.seats_in if s > self.dealer]
            self.dealer = later[0] if later else self.seats_in[0]
        elif self.dealer in self.out:
            self.dealer = self.seats_in[0]
        self.hand = self._new_hand()
        return self.hand

    def _new_hand(self) -> Hand:
        return Hand(self.config, self.seats_in, self.dealer, self.rng)

    def close(self) -> None:
        """Add a finished hand's count: who is out, who rejoins, who won (C7 to C9)."""
        hand = self.hand
        if hand is None or not hand.finished:
            raise ChinchonError("no finished hand to close")
        if self.history and self.history[-1] is hand.points:
            return
        self.history.append(hand.points)
        for seat, p in hand.points.items():
            self.scores[seat] += p
        if hand.chinchon and hand.cutter is not None:
            self._win(hand.cutter)  # (C7.3)
            return
        before = self.seats_in
        busted = [s for s in before if self.scores[s] > self.config.limit]  # (C8.1)
        for s in busted:
            self.out.add(s)
            self.events.append(Event("eliminated", s))
        left = self.seats_in
        if not left:
            # Everyone passed in the same hand: the fewest points, then the cutter (C9.2).
            low = min(self.scores[s] for s in before)
            tied = [s for s in before if self.scores[s] == low]
            self._win(hand.cutter if hand.cutter in tied else tied[0])
            return
        if self.config.rejoin and len(left) >= 2:  # (C8.2)
            top = max(self.scores[s] for s in left)
            for s in busted:
                if s not in self.rejoined:
                    self.rejoined.add(s)
                    self.out.discard(s)
                    self.scores[s] = top
                    self.events.append(Event("rejoin", s, points=(top,)))
        if len(self.seats_in) == 1:
            self._win(self.seats_in[0])  # (C9.1)

    def _win(self, seat: int) -> None:
        self.winner = seat
        self.events.append(Event("result", seat, points=tuple(self.scores)))
