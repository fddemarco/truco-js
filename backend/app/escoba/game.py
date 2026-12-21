"""Escoba de 15: a hand (deal, plays, the count) and a partida (hands to the target).

Rules cited as (E5.2) are in `docs/reglamento-escoba-15.md`.
"""

from __future__ import annotations

import random
from dataclasses import dataclass, field
from enum import StrEnum
from itertools import combinations
from typing import TYPE_CHECKING

from app.cards import Suit
from app.escoba.cards import SIETE_DE_ORO, Card, deck, setenta, value

if TYPE_CHECKING:
    from app.escoba.party import EscobaModifier, EscobaParty

FIFTEEN = 15
HAND_SIZE = 3
TABLE_SIZE = 4
TARGETS = (15, 21, 30)  # (E9.1)


class EscobaFormat(StrEnum):
    """Who plays (E2): a pair against a pair, or everyone alone."""

    PAREJAS = "parejas"  # 2 v 2, partners across (E2.1)
    MANO_A_MANO = "mano_a_mano"  # 1 v 1
    TRES = "tres"  # three alone
    CUATRO = "cuatro"  # four alone


PLAYERS = {
    EscobaFormat.PAREJAS: 4,
    EscobaFormat.MANO_A_MANO: 2,
    EscobaFormat.TRES: 3,
    EscobaFormat.CUATRO: 4,
}


@dataclass(frozen=True)
class Config:
    format: EscobaFormat = EscobaFormat.PAREJAS
    target: int = 30  # (E9.1)

    def __post_init__(self) -> None:
        if self.target not in TARGETS:
            raise ValueError(f"target must be one of {TARGETS}")

    @property
    def players(self) -> int:
        return PLAYERS[self.format]

    @property
    def teams(self) -> int:
        return 2 if self.format == EscobaFormat.PAREJAS else self.players

    def team_of(self, seat: int) -> int:
        """Partners sit across (E2.1): seats 0 and 2, 1 and 3."""
        return seat % 2 if self.format == EscobaFormat.PAREJAS else seat


class EscobaError(Exception):
    """A move the rules don't allow."""


@dataclass(frozen=True)
class Move:
    """Play `card`; `take` is the table cards it lifts (empty: it stays on the table)."""

    card: Card
    take: tuple[Card, ...] = ()


@dataclass(frozen=True)
class Event:
    """What happened, for the views and the log.

    - reparto: a deal (`seat` the dealer, `cards` the table's new cards on the first deal)
    - muestra: the dealer lifted the four table cards (E4), `escoba` when they made 15
    - jugar: `seat` played `card` and lifted `cards`, `escoba` when it cleared the table
    - resto: the last taker got the cards left on the table (E7.2)
    - fin_mano: the count (`points` per team)
    - modificador: Modo Fiesta revealed `power` (`team` received it; None: the whole table),
      before the deal; `points` is the score after it
    """

    kind: str
    seat: int | None = None
    card: Card | None = None
    cards: tuple[Card, ...] = ()
    escoba: bool = False
    points: tuple[int, ...] = ()
    power: str | None = None
    team: int | None = None


@dataclass(frozen=True)
class Count:
    """One team's points of a hand (E8)."""

    cartas: int = 0
    oros: int = 0
    siete: int = 0
    setenta: int = 0
    escobas: int = 0

    @property
    def total(self) -> int:
        return self.cartas + self.oros + self.siete + self.setenta + self.escobas


def captures(card: Card, table: list[Card]) -> list[tuple[Card, ...]]:
    """Every set of table cards that makes 15 with `card` (E5.2), fewest cards first."""
    need = FIFTEEN - value(card)
    found: list[tuple[Card, ...]] = []
    for size in range(1, len(table) + 1):
        for combo in combinations(table, size):
            if sum(value(c) for c in combo) == need:
                found.append(combo)
    return found


def _winner(amounts: list[int | None]) -> int | None:
    """The one team with strictly the most; None on a tie at the top (E8.6) or if nobody
    qualifies."""
    present = [a for a in amounts if a is not None]
    if not present:
        return None
    best = max(present)
    if amounts.count(best) > 1:
        return None
    return amounts.index(best)


def count(piles: list[list[Card]], escobas: list[int]) -> list[Count]:
    """The points of a hand per team from what each lifted (E8)."""
    teams = len(piles)
    cartas = _winner([len(p) for p in piles])  # (E8.1)
    oros = _winner([sum(c.suit == Suit.ORO for c in p) for p in piles])  # (E8.2)
    siete = next((t for t, p in enumerate(piles) if SIETE_DE_ORO in p), None)  # (E8.3)
    sevens = [sum(c.number == 7 for c in p) for p in piles]
    # All four sevens take the setenta outright (E8.4).
    best = sevens.index(4) if 4 in sevens else _winner([setenta(p) for p in piles])
    return [
        Count(
            cartas=int(cartas == t),
            oros=int(oros == t),
            siete=int(siete == t),
            setenta=int(best == t),
            escobas=escobas[t],
        )
        for t in range(teams)
    ]


@dataclass
class Hand:
    """One hand: from the shuffle to the count (E3 to E8)."""

    config: Config
    dealer: int
    rng: random.Random
    stock: list[Card] = field(default_factory=list)
    hands: list[list[Card]] = field(default_factory=list)
    table: list[Card] = field(default_factory=list)
    piles: list[list[Card]] = field(default_factory=list)
    escobas: list[int] = field(default_factory=list)
    last_taker: int | None = None  # the seat that lifted last (E7.2)
    to_act: int | None = None
    events: list[Event] = field(default_factory=list)
    result: list[Count] | None = None
    # Modo Fiesta: the modifiers in play this hand (the stage and the permanents)
    rules: list[EscobaModifier] = field(default_factory=list)

    def __post_init__(self) -> None:
        n, teams = self.config.players, self.config.teams
        self.stock = deck()
        self.rng.shuffle(self.stock)
        self.hands = [[] for _ in range(n)]
        self.piles = [[] for _ in range(teams)]
        self.escobas = [0] * teams
        self._deal()
        self.table = [self.stock.pop() for _ in range(TABLE_SIZE)]  # (E3.1)
        self.events.append(Event("reparto", self.dealer, cards=tuple(self.table)))
        self._muestra()
        self.to_act = self._after(self.dealer)  # the mano plays first (E5.1)

    # --- the deal -----------------------------------------------------------------------

    def _after(self, seat: int) -> int:
        return (seat + 1) % self.config.players  # the next seat is "to the right" (E3.4)

    def _deal(self) -> None:
        """Three cards each, one at a time, from the dealer's right (E3.1, E3.2)."""
        seat = self.dealer
        for _ in range(HAND_SIZE * self.config.players):
            seat = self._after(seat)
            self.hands[seat].append(self.stock.pop())

    def _muestra(self) -> None:
        """The dealer lifts a table of 15 (an escoba) or of 30 (no escoba) (E4)."""
        total = sum(value(c) for c in self.table)
        if total not in (FIFTEEN, 2 * FIFTEEN):
            return
        team = self.config.team_of(self.dealer)
        escoba = total == FIFTEEN
        self.piles[team].extend(self.table)
        self.escobas[team] += int(escoba)
        self.events.append(Event("muestra", self.dealer, cards=tuple(self.table), escoba=escoba))
        self.table = []
        self.last_taker = self.dealer

    # --- playing ------------------------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.result is not None

    def legal(self, seat: int) -> list[Move]:
        """The moves of `seat` now: each card with each set it can lift, or alone when it
        lifts nothing (E5.2, E5.3)."""
        if seat != self.to_act:
            return []
        moves: list[Move] = []
        for card in self.hands[seat]:
            takes = captures(card, self.table)
            if takes:
                moves.extend(Move(card, t) for t in takes)
            else:
                moves.append(Move(card))
        return moves

    def play(self, seat: int, move: Move) -> None:
        if self.finished:
            raise EscobaError("the hand is over")
        if seat != self.to_act:
            raise EscobaError("not your turn")
        if move.card not in self.hands[seat]:
            raise EscobaError("you don't have that card")
        take = tuple(move.take)
        if any(take.count(c) > self.table.count(c) for c in take):
            raise EscobaError("those cards aren't on the table")
        options = captures(move.card, self.table)
        if take:
            if sum(value(c) for c in take) + value(move.card) != FIFTEEN:
                raise EscobaError("the cards don't make 15")  # (E5.2)
        elif options:
            raise EscobaError("that card lifts cards: you must take them")  # (E5.2)
        self.hands[seat].remove(move.card)
        team = self.config.team_of(seat)
        escoba = False
        if take:
            for c in take:
                self.table.remove(c)
            self.piles[team].extend((move.card, *take))
            escoba = not self.table  # (E6.1)
            self.escobas[team] += int(escoba)
            self.last_taker = seat
        else:
            self.table.append(move.card)  # (E5.3)
        self.events.append(Event("jugar", seat, move.card, take, escoba))
        self._next(seat)

    def _next(self, seat: int) -> None:
        if any(self.hands):
            self.to_act = self._after(seat)
            return
        if self.stock:
            self._deal()  # (E3.2)
            self.events.append(Event("reparto", self.dealer))
            self.to_act = self._after(self.dealer)
            return
        self._close()

    def _close(self) -> None:
        """The rest of the table to the last taker (E7.2), then the count (E8)."""
        if self.table:
            taker = self.last_taker if self.last_taker is not None else self.dealer
            team = self.config.team_of(taker)
            for m in self.rules:
                team = m.resto(team)
            self.piles[team].extend(self.table)
            self.events.append(Event("resto", taker, cards=tuple(self.table)))
            self.table = []
        self.to_act = None
        result = count(self.piles, self.escobas)
        for m in self.rules:
            result = [m.count(t, c) for t, c in enumerate(result)]
        self.result = result
        self.events.append(Event("fin_mano", points=tuple(c.total for c in self.result)))


@dataclass
class Partida:
    """Hands to the target (E9)."""

    config: Config
    rng: random.Random
    dealer: int = -1
    score: list[int] = field(default_factory=list)
    hand: Hand | None = None
    history: list[list[Count]] = field(default_factory=list)
    winner: int | None = None  # a team
    party: EscobaParty | None = None  # Modo Fiesta (docs/party-mode.md §11)

    def __post_init__(self) -> None:
        self.score = [0] * self.config.teams
        if self.dealer < 0:
            self.dealer = self.rng.randrange(self.config.players)  # drawn (E3.3)

    @property
    def finished(self) -> bool:
        return self.winner is not None

    def deal(self) -> Hand:
        """The next hand; its dealer is the one to the right of the last (E3.3)."""
        if self.finished:
            raise EscobaError("the partida is over")
        if self.hand is not None:
            if not self.hand.finished:
                raise EscobaError("the hand is still being played")
            self.dealer = (self.dealer + 1) % self.config.players
        reveals = self.party.before_deal(self) if self.party is not None else []
        rules = self.party.rules() if self.party is not None else []
        self.hand = Hand(self.config, self.dealer, self.rng, rules=rules)
        self.hand.events[:0] = [
            Event("modificador", power=r.id, team=r.side, points=tuple(self.score)) for r in reveals
        ]
        return self.hand

    def close(self) -> None:
        """Add a finished hand's count and see whether someone won (E9.2, E9.3)."""
        hand = self.hand
        if hand is None or hand.result is None:
            raise EscobaError("no finished hand to close")
        if len(self.history) > 0 and self.history[-1] is hand.result:
            return
        self.history.append(hand.result)
        for t, c in enumerate(hand.result):
            self.score[t] += c.total
        if self.party is not None:
            self.party.after_hand()
        if max(self.score) >= self.config.target:
            self.winner = _winner(list(self.score))  # a tie at the top: one more hand (E9.3)
