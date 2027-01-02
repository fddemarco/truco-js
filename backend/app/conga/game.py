"""Conga: what a hand and a match change of chinchón's (`app/chinchon/game.py`).

Rules cited as (K6.1) are in `docs/rulebook-conga.md`.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import ClassVar, Literal

from app.cards import Suit
from app.chinchon import game as chinchon
from app.chinchon.cards import Card, DeckSize, Joker, Piece, deck
from app.chinchon.game import ChinchonError, Event, Phase
from app.chinchon.melds import Arrangement

JOKER_POINTS = 25  # a joker left in hand (K1.3)
LIMITS = (70, 100, 150)  # (K8.1)
ACE_OF_COINS = Joker(1, JOKER_POINTS, Card(1, Suit.COIN))  # (K1.1)

# Why a hand that could otherwise cut may not: nobody cuts in the first round of turns
# (K6.2), nor holding both jokers (K6.3), nor ending over the limit (K6.4).
NoCut = Literal["first_round", "jokers", "limit"]
NO_CUT: dict[NoCut, str] = {
    "first_round": "nobody cuts in the first round",
    "jokers": "you can't cut holding both jokers",
    "limit": "that cut would leave you over the limit",
}


@dataclass(frozen=True)
class Config(chinchon.Config):
    limits: ClassVar[tuple[int, ...]] = LIMITS

    deck: DeckSize = 40  # (K1.1)
    rejoin: bool = True  # (K8.2)

    def cards(self) -> list[Piece]:
        """40 or 48 cards with the ace of coins as joker, or 50 with two (K1.1)."""
        if self.deck == 50:
            return [
                Joker(c.index, JOKER_POINTS) if isinstance(c, Joker) else c for c in deck(self.deck)
            ]
        return [ACE_OF_COINS if c == ACE_OF_COINS.face else c for c in deck(self.deck)]


@dataclass
class Hand(chinchon.Hand):
    scores: dict[int, int] = field(default_factory=dict)  # each seat's before the hand

    def _open(self) -> None:
        """The hand gets an eighth card and starts the pile with one (K3.2)."""
        opener = self._after(self.dealer)
        self.hands[opener].append(self.stock.pop())
        self.events.append(Event("deal", self.dealer))
        self.to_act = opener
        self.phase = Phase.DISCARD

    @property
    def opening(self) -> bool:
        """The hand has yet to throw its eighth card (K3.2)."""
        return self.phase == Phase.DISCARD and not self.pile and self.taken is None

    @property
    def first_round(self) -> bool:
        """Not everyone has thrown a card yet (K6.2)."""
        return sum(e.kind == "discard" for e in self.events) < len(self.seats)

    def _refusal(self, seat: int, laid: Arrangement) -> NoCut | None:
        if self.first_round:
            return "first_round"
        if sum(isinstance(c, Joker) for c in self.hands[seat]) > 1:
            return "jokers"
        if self.scores.get(seat, 0) + laid.points > self.config.limit:
            return "limit"
        return None

    def cut_with(self, seat: int, card: Piece) -> Arrangement | None:
        laid = super().cut_with(seat, card)
        return None if laid is None or self._refusal(seat, laid) else laid

    def no_cut(self, seat: int) -> NoCut | None:
        """Why `seat`, holding 5 or fewer loose, may not cut now; None if it may, or if its
        cards don't allow it anyway."""
        found: NoCut | None = None
        for card in self.hands.get(seat, ()):
            laid = super().cut_with(seat, card)
            if laid is None:
                continue
            reason = self._refusal(seat, laid)
            if reason is None:
                return None
            found = reason
        return found

    def _cut(self, seat: int, card: Piece | None) -> None:
        laid = super().cut_with(seat, card) if card is not None else None
        reason = self._refusal(seat, laid) if laid is not None else None
        if reason is not None:
            raise ChinchonError(NO_CUT[reason])
        super()._cut(seat, card)

    def _lays_off(self) -> bool:
        """Not when the cutter laid every card down (K6.6)."""
        return self.cutter is None or bool(self.laid[self.cutter].loose)


@dataclass
class Match(chinchon.Match):
    def _new_hand(self) -> Hand:
        scores = dict(enumerate(self.scores))
        return Hand(self.config, self.seats_in, self.dealer, self.rng, scores=scores)
