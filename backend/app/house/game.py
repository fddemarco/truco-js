"""Steal the house: a hand (deal, plays, the count) and a match (hands until someone has won
enough of them).

Rules cited as (R4.2) are in `docs/rulebook-steal-the-house.md`.
"""

from __future__ import annotations

import random
from dataclasses import dataclass, field
from enum import StrEnum

from app.cards import NUMBERS_40, SpanishCard, shuffled

HAND_SIZE = 3
TABLE_SIZE = 4
MIN_PLAYERS, MAX_PLAYERS = 2, 4  # (R2.1)
TARGETS = (1, 2, 3)  # (R7.1)


class Card(SpanishCard):
    """One of the 40 (R1.1)."""

    numbers = NUMBERS_40


@dataclass(frozen=True)
class Config:
    players: int = 2
    target: int = 1  # the hands that win the match (R7.1)

    def __post_init__(self) -> None:
        if not MIN_PLAYERS <= self.players <= MAX_PLAYERS:
            raise ValueError(f"steal the house is for {MIN_PLAYERS} to {MAX_PLAYERS} players")
        if self.target not in TARGETS:
            raise ValueError(f"target must be one of {TARGETS}")


class HouseError(Exception):
    """A move the rules don't allow."""


class MoveKind(StrEnum):
    """What a card does (R4)."""

    TAKE = "take"  # the table's cards of its number
    STEAL = "steal"  # another player's house
    ADD = "add"  # onto one's own house
    DISCARD = "discard"  # it stays on the table


@dataclass(frozen=True)
class Move:
    """Play `card` to do `kind`; `target` is the seat robbed."""

    kind: MoveKind
    card: Card
    target: int | None = None


@dataclass(frozen=True)
class Event:
    """What happened, for the views and the log.

    - deal: a deal (`seat` the dealer, `cards` the table's on the first deal)
    - take: `seat` played `card` and took `cards` from the table
    - steal: `seat` played `card` and took the house of `target`, `number` cards
    - add: `seat` put `card` on its own house
    - discard: `seat` left `card` on the table
    - resto: the last taker got the `cards` left on the table (R6.2)
    - hand_end: the cards of each house (`points`), `winner` the seat with the most
    """

    kind: str
    seat: int | None = None
    card: Card | None = None
    cards: tuple[Card, ...] = ()
    target: int | None = None
    number: int | None = None
    points: tuple[int, ...] = ()
    winner: int | None = None


@dataclass(frozen=True)
class Result:
    """How a hand ended (R6)."""

    cards: tuple[int, ...]  # the cards of each seat's house
    winner: int | None  # None: a tie for the most (R6.4)


def most(amounts: list[int]) -> int | None:
    """The one seat with strictly the most; None on a tie at the top (R6.4)."""
    best = max(amounts)
    return amounts.index(best) if amounts.count(best) == 1 else None


@dataclass
class Hand:
    """One hand: from the shuffle to the count (R3 to R6)."""

    config: Config
    dealer: int
    rng: random.Random
    stock: list[Card] = field(default_factory=list)
    hands: list[list[Card]] = field(default_factory=list)
    table: list[Card] = field(default_factory=list)
    houses: list[list[Card]] = field(default_factory=list)  # the last card is the top (R5.2)
    # Every card that was ever face up: what anyone at the table may remember.
    seen: list[Card] = field(default_factory=list)
    last_taker: int | None = None  # who last took from the table or stole (R6.2)
    to_act: int | None = None
    events: list[Event] = field(default_factory=list)
    result: Result | None = None

    def __post_init__(self) -> None:
        n = self.config.players
        self.stock = shuffled(Card, self.rng)
        self.hands = [[] for _ in range(n)]
        self.houses = [[] for _ in range(n)]
        self._deal()
        self.table = [self.stock.pop() for _ in range(TABLE_SIZE)]  # (R3.1)
        self.seen = list(self.table)
        self.events.append(Event("deal", self.dealer, cards=tuple(self.table)))
        self.to_act = self._after(self.dealer)  # (R3.4)

    # --- reading ------------------------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.result is not None

    def top(self, seat: int) -> Card | None:
        """The card in sight on a house (R5.2)."""
        return self.houses[seat][-1] if self.houses[seat] else None

    def _shows(self, seat: int, card: Card) -> bool:
        top = self.top(seat)
        return top is not None and top.number == card.number  # (R1.2)

    def legal(self, seat: int) -> list[Move]:
        """The moves of `seat` now: everything its cards can take or add to; only when there
        is nothing, leaving any of them on the table (R4)."""
        if self.finished or seat != self.to_act:
            return []
        moves: list[Move] = []
        for card in self.hands[seat]:
            if any(c.number == card.number for c in self.table):
                moves.append(Move(MoveKind.TAKE, card))  # (R4.1)
            for other in range(self.config.players):
                if self._shows(other, card):
                    if other == seat:
                        moves.append(Move(MoveKind.ADD, card))  # (R4.3)
                    else:
                        moves.append(Move(MoveKind.STEAL, card, other))  # (R4.2)
        return moves or [Move(MoveKind.DISCARD, c) for c in self.hands[seat]]  # (R4.4)

    # --- playing ------------------------------------------------------------------------

    def play(self, seat: int, move: Move) -> None:
        if self.finished:
            raise HouseError("the hand is over")
        if seat != self.to_act:
            raise HouseError("not your turn")
        if move.card not in self.hands[seat]:
            raise HouseError("you don't have that card")
        if move not in self.legal(seat):
            raise HouseError(
                "you can take something: you must (R4.4)"
                if move.kind == MoveKind.DISCARD
                else "that card doesn't match"
            )
        card, mine = move.card, self.houses[seat]
        self.hands[seat].remove(card)
        self.seen.append(card)
        if move.kind == MoveKind.TAKE:
            taken = tuple(c for c in self.table if c.number == card.number)
            self.table = [c for c in self.table if c.number != card.number]
            mine.extend((*taken, card))
            self.last_taker = seat
            self.events.append(Event("take", seat, card, taken))
        elif move.kind == MoveKind.STEAL:
            assert move.target is not None
            stolen = self.houses[move.target]
            self.houses[move.target] = []
            mine.extend((*stolen, card))  # (R5.3)
            self.last_taker = seat
            self.events.append(Event("steal", seat, card, target=move.target, number=len(stolen)))
        elif move.kind == MoveKind.ADD:
            mine.append(card)
            self.events.append(Event("add", seat, card))
        else:
            self.table.append(card)
            self.events.append(Event("discard", seat, card))
        self._next(seat)

    def _after(self, seat: int) -> int:
        return (seat + 1) % self.config.players  # the next seat is "to the right" (R3.4)

    def _deal(self) -> None:
        """Three cards each, one at a time, from the dealer's right (R3.1, R3.2)."""
        seat = self.dealer
        for _ in range(HAND_SIZE * self.config.players):
            seat = self._after(seat)
            self.hands[seat].append(self.stock.pop())

    def _next(self, seat: int) -> None:
        if any(self.hands):
            self.to_act = self._after(seat)
        elif self.stock:
            self._deal()  # (R3.2)
            self.events.append(Event("deal", self.dealer))
            self.to_act = self._after(self.dealer)
        else:
            self._close()

    def _close(self) -> None:
        """The rest of the table to the last taker (R6.2), then who has the most (R6.3)."""
        if self.table and self.last_taker is not None:
            # Under the house: nothing is played on it any more.
            self.houses[self.last_taker][:0] = self.table
            self.events.append(Event("rest", self.last_taker, cards=tuple(self.table)))
            self.table = []
        self.to_act = None
        cards = [len(c) for c in self.houses]
        self.result = Result(tuple(cards), most(cards))
        self.events.append(Event("hand_end", points=tuple(cards), winner=self.result.winner))


@dataclass
class Match:
    """Hands until someone won `target` of them (R7)."""

    config: Config
    rng: random.Random
    dealer: int = -1
    score: list[int] = field(default_factory=list)  # hands won, by seat
    hand: Hand | None = None
    history: list[Result] = field(default_factory=list)
    winner: int | None = None  # a seat

    def __post_init__(self) -> None:
        self.score = [0] * self.config.players
        if self.dealer < 0:
            self.dealer = self.rng.randrange(self.config.players)  # drawn (R3.3)

    @property
    def finished(self) -> bool:
        return self.winner is not None

    def deal(self) -> Hand:
        """The next hand; the one after the last dealer deals it (R3.3)."""
        if self.finished:
            raise HouseError("the match is over")
        if self.hand is not None:
            if not self.hand.finished:
                raise HouseError("the hand is still being played")
            self.dealer = (self.dealer + 1) % self.config.players
        self.hand = Hand(self.config, self.dealer, self.rng)
        return self.hand

    def close(self) -> None:
        """Count a finished hand for its winner and see whether that wins the match."""
        hand = self.hand
        if hand is None or hand.result is None:
            raise HouseError("no finished hand to close")
        if self.history and self.history[-1] is hand.result:
            return
        self.history.append(hand.result)
        won = hand.result.winner
        if won is None:
            return  # a tie: another hand (R6.4)
        self.score[won] += 1
        if self.score[won] >= self.config.target:
            self.winner = won
