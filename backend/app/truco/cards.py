"""Baraja española de 40 cartas and the truco hierarchy (reglamento 5.1, Anexo A)."""

import random
from dataclasses import dataclass

from app.cards import NUMBERS_40, SpanishCard
from app.cards import Suit as Suit  # truco's code (and stored games) name it here
from app.cards import new_deck as _new_deck

NUMBERS = NUMBERS_40

# Anexo A: higher = stronger. Cards in the same group tie (parda between rivals).
_SPECIAL_RANKS = {
    (1, Suit.ESPADA): 14,
    (1, Suit.BASTO): 13,
    (7, Suit.ESPADA): 12,
    (7, Suit.ORO): 11,
}
_RANKS_BY_NUMBER = {3: 10, 2: 9, 1: 8, 12: 7, 11: 6, 10: 5, 7: 4, 6: 3, 5: 2, 4: 1}


@dataclass(frozen=True)
class Card(SpanishCard):
    """A card of the 40-card deck, with its truco rank and envido value."""

    numbers = NUMBERS

    @property
    def rank(self) -> int:
        """Truco hierarchy (Anexo A), 14 = 1 de espadas ... 1 = any 4."""
        return _SPECIAL_RANKS.get((self.number, self.suit), _RANKS_BY_NUMBER[self.number])

    @property
    def envido_value(self) -> int:
        """1–7 count their number, figuras (10, 11, 12) count 0 (11.1)."""
        return 0 if self.number >= 10 else self.number


def new_deck() -> list[Card]:
    return _new_deck(Card)


def shuffled_deck(rng: random.Random) -> list[Card]:
    deck = new_deck()
    rng.shuffle(deck)
    return deck
