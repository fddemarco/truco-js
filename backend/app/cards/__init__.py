"""The Spanish deck (baraja española), shared by every card game.

The full deck has 48 cards: 1 to 12 in four suits. Truco and escoba play the 40-card deck
without the 8s and 9s; chinchón plays all 48 (and comodines, which join with it). What a
card is worth is each game's own business (truco's ranks live in app/truco/cards.py).
No web or database imports: the engines that use it run in the browser too.
"""

import random
from dataclasses import dataclass
from enum import StrEnum


class Suit(StrEnum):
    ESPADA = "espada"
    BASTO = "basto"
    ORO = "oro"
    COPA = "copa"


NUMBERS_48 = tuple(range(1, 13))
NUMBERS_40 = tuple(n for n in NUMBERS_48 if n not in (8, 9))


@dataclass(frozen=True)
class SpanishCard:
    """A card of the 48-card deck. Games that play fewer numbers subclass it."""

    number: int
    suit: Suit

    numbers = NUMBERS_48  # the numbers this kind of card can have

    def __post_init__(self) -> None:
        if self.number not in self.numbers:
            raise ValueError(f"invalid card number: {self.number}")
        object.__setattr__(self, "suit", Suit(self.suit))

    def __str__(self) -> str:
        return f"{self.number} de {self.suit}s"


def new_deck[C: SpanishCard](card: type[C]) -> list[C]:
    """Every card of `card`'s deck, suit by suit."""
    return [card(n, s) for s in Suit for n in card.numbers]


def shuffled[C: SpanishCard](card: type[C], rng: random.Random) -> list[C]:
    deck = new_deck(card)
    rng.shuffle(deck)
    return deck
