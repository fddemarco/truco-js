"""Conga: what a hand and a partida change of chinchón's (`app/chinchon/game.py`).

Rules cited as (K6.1) are in `docs/reglamento-conga.md`.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import TYPE_CHECKING, ClassVar, Literal

from app.cards import Suit
from app.chinchon import game as chinchon
from app.chinchon.cards import Card, Comodin, DeckSize, Piece, deck
from app.chinchon.game import ChinchonError, Event, Phase
from app.chinchon.melds import Arrangement

if TYPE_CHECKING:
    from app.chinchon.party import ChinchonModifier

COMODIN_POINTS = 25  # a comodín left in hand (K1.3)
LIMITS = (70, 100, 150)  # (K8.1)
AS_DE_OROS = Comodin(1, COMODIN_POINTS, Card(1, Suit.ORO))  # (K1.1)

# Why a hand that could otherwise cut may not: nobody cuts in the first round of turns
# (K6.2), nor holding both comodines (K6.3), nor ending over the limit (K6.4).
NoCut = Literal["vuelta", "comodines", "limite"]
NO_CUT: dict[NoCut, str] = {
    "vuelta": "nobody cuts in the first round",
    "comodines": "you can't cut holding both comodines",
    "limite": "that cut would leave you over the limit",
}


@dataclass(frozen=True)
class Config(chinchon.Config):
    limits: ClassVar[tuple[int, ...]] = LIMITS

    deck: DeckSize = 40  # (K1.1)
    reenganche: bool = True  # (K8.2)

    def cards(self) -> list[Piece]:
        """40 or 48 cards with the as de oros as comodín, or 50 with two (K1.1)."""
        if self.deck == 50:
            return [
                Comodin(c.index, COMODIN_POINTS) if isinstance(c, Comodin) else c
                for c in deck(self.deck)
            ]
        return [AS_DE_OROS if c == AS_DE_OROS.face else c for c in deck(self.deck)]


@dataclass
class Hand(chinchon.Hand):
    scores: dict[int, int] = field(default_factory=dict)  # each seat's before the hand

    def _open(self) -> None:
        """The mano gets an eighth card and starts the pozo with one (K3.2)."""
        mano = self._after(self.dealer)
        self.hands[mano].append(self.stock.pop())
        self.events.append(Event("reparto", self.dealer))
        self.to_act = mano
        self.phase = Phase.DISCARD

    @property
    def opening(self) -> bool:
        """The mano has yet to throw its eighth card (K3.2)."""
        return self.phase == Phase.DISCARD and not self.pozo and self.taken is None

    @property
    def first_round(self) -> bool:
        """Not everyone has thrown a card yet (K6.2)."""
        return sum(e.kind == "tirar" for e in self.events) < len(self.seats)

    def _refusal(self, seat: int, laid: Arrangement) -> NoCut | None:
        if self.first_round:
            return "vuelta"
        if sum(isinstance(c, Comodin) for c in self.hands[seat]) > 1:
            return "comodines"
        if self.scores.get(seat, 0) + laid.points > self.config.limit:
            return "limite"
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
class Partida(chinchon.Partida):
    def _new_hand(self, rules: list[ChinchonModifier]) -> Hand:
        scores = dict(enumerate(self.scores))
        return Hand(self.config, self.seats_in, self.dealer, self.rng, rules=rules, scores=scores)
