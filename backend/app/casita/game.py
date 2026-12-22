"""Casita robada: a hand (deal, plays, the count) and a partida (hands until someone has won
enough of them).

Rules cited as (R4.2) are in `docs/reglamento-casita-robada.md`.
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
    target: int = 1  # the hands that win the partida (R7.1)

    def __post_init__(self) -> None:
        if not MIN_PLAYERS <= self.players <= MAX_PLAYERS:
            raise ValueError(f"casita robada is for {MIN_PLAYERS} to {MAX_PLAYERS} players")
        if self.target not in TARGETS:
            raise ValueError(f"target must be one of {TARGETS}")


class CasitaError(Exception):
    """A move the rules don't allow."""


class MoveKind(StrEnum):
    """What a card does (R4)."""

    LEVANTAR = "levantar"  # the table's cards of its number
    ROBAR = "robar"  # another player's casita
    AGREGAR = "agregar"  # onto one's own casita
    TIRAR = "tirar"  # it stays on the table


@dataclass(frozen=True)
class Move:
    """Play `card` to do `kind`; `target` is the seat robbed."""

    kind: MoveKind
    card: Card
    target: int | None = None


@dataclass(frozen=True)
class Event:
    """What happened, for the views and the log.

    - reparto: a deal (`seat` the dealer, `cards` the table's on the first deal)
    - levantar: `seat` played `card` and took `cards` from the table
    - robar: `seat` played `card` and took the casita of `target`, `number` cards
    - agregar: `seat` put `card` on its own casita
    - tirar: `seat` left `card` on the table
    - resto: the last taker got the `cards` left on the table (R6.2)
    - fin_mano: the cards of each casita (`points`), `winner` the seat with the most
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

    cards: tuple[int, ...]  # the cards of each seat's casita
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
    casitas: list[list[Card]] = field(default_factory=list)  # the last card is the top (R5.2)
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
        self.casitas = [[] for _ in range(n)]
        self._deal()
        self.table = [self.stock.pop() for _ in range(TABLE_SIZE)]  # (R3.1)
        self.seen = list(self.table)
        self.events.append(Event("reparto", self.dealer, cards=tuple(self.table)))
        self.to_act = self._after(self.dealer)  # (R3.4)

    # --- reading ------------------------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.result is not None

    def top(self, seat: int) -> Card | None:
        """The card in sight on a casita (R5.2)."""
        return self.casitas[seat][-1] if self.casitas[seat] else None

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
                moves.append(Move(MoveKind.LEVANTAR, card))  # (R4.1)
            for other in range(self.config.players):
                if self._shows(other, card):
                    if other == seat:
                        moves.append(Move(MoveKind.AGREGAR, card))  # (R4.3)
                    else:
                        moves.append(Move(MoveKind.ROBAR, card, other))  # (R4.2)
        return moves or [Move(MoveKind.TIRAR, c) for c in self.hands[seat]]  # (R4.4)

    # --- playing ------------------------------------------------------------------------

    def play(self, seat: int, move: Move) -> None:
        if self.finished:
            raise CasitaError("the hand is over")
        if seat != self.to_act:
            raise CasitaError("not your turn")
        if move.card not in self.hands[seat]:
            raise CasitaError("you don't have that card")
        if move not in self.legal(seat):
            raise CasitaError(
                "you can take something: you must (R4.4)"
                if move.kind == MoveKind.TIRAR
                else "that card doesn't match"
            )
        card, mine = move.card, self.casitas[seat]
        self.hands[seat].remove(card)
        self.seen.append(card)
        if move.kind == MoveKind.LEVANTAR:
            taken = tuple(c for c in self.table if c.number == card.number)
            self.table = [c for c in self.table if c.number != card.number]
            mine.extend((*taken, card))
            self.last_taker = seat
            self.events.append(Event("levantar", seat, card, taken))
        elif move.kind == MoveKind.ROBAR:
            assert move.target is not None
            stolen = self.casitas[move.target]
            self.casitas[move.target] = []
            mine.extend((*stolen, card))  # (R5.3)
            self.last_taker = seat
            self.events.append(Event("robar", seat, card, target=move.target, number=len(stolen)))
        elif move.kind == MoveKind.AGREGAR:
            mine.append(card)
            self.events.append(Event("agregar", seat, card))
        else:
            self.table.append(card)
            self.events.append(Event("tirar", seat, card))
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
            self.events.append(Event("reparto", self.dealer))
            self.to_act = self._after(self.dealer)
        else:
            self._close()

    def _close(self) -> None:
        """The rest of the table to the last taker (R6.2), then who has the most (R6.3)."""
        if self.table and self.last_taker is not None:
            # Under the casita: nothing is played on it any more.
            self.casitas[self.last_taker][:0] = self.table
            self.events.append(Event("resto", self.last_taker, cards=tuple(self.table)))
            self.table = []
        self.to_act = None
        cards = [len(c) for c in self.casitas]
        self.result = Result(tuple(cards), most(cards))
        self.events.append(Event("fin_mano", points=tuple(cards), winner=self.result.winner))


@dataclass
class Partida:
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
            raise CasitaError("the partida is over")
        if self.hand is not None:
            if not self.hand.finished:
                raise CasitaError("the hand is still being played")
            self.dealer = (self.dealer + 1) % self.config.players
        self.hand = Hand(self.config, self.dealer, self.rng)
        return self.hand

    def close(self) -> None:
        """Count a finished hand for its winner and see whether that wins the partida."""
        hand = self.hand
        if hand is None or hand.result is None:
            raise CasitaError("no finished hand to close")
        if self.history and self.history[-1] is hand.result:
            return
        self.history.append(hand.result)
        won = hand.result.winner
        if won is None:
            return  # a tie: another hand (R6.4)
        self.score[won] += 1
        if self.score[won] >= self.config.target:
            self.winner = won
