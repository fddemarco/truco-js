"""Chinchón's deck: the 48-card Spanish deck (or 40), and the two comodines (C1)."""

from dataclasses import dataclass
from typing import Literal

from app.cards import NUMBERS_40, NUMBERS_48, SpanishCard, Suit

DeckSize = Literal[40, 48, 50]
COMODIN_POINTS = 20  # a comodín left in hand (C1.3, Art. 5.5)


class Card(SpanishCard):
    numbers = NUMBERS_48


@dataclass(frozen=True)
class Comodin:
    """One of the two comodines (C1.1): `index` 1 or 2 tells them apart. Another game may
    count it differently when loose (`worth`) or have one of the deck's cards as its comodín
    (`face`: conga's as de oros)."""

    index: int
    worth: int = COMODIN_POINTS
    face: Card | None = None

    def __str__(self) -> str:
        return str(self.face) if self.face is not None else f"comodín {self.index}"


type Piece = Card | Comodin


def order(size: DeckSize) -> tuple[int, ...]:
    """The numbers in escalera order (C1.2): in the 40-card deck the 10 follows the 7."""
    return NUMBERS_40 if size == 40 else NUMBERS_48


def deck(size: DeckSize) -> list[Piece]:
    """The cards of a deck size, suit by suit, then the comodines (C1.1)."""
    cards: list[Piece] = [Card(n, s) for s in Suit for n in order(size)]
    if size == 50:
        cards += [Comodin(1), Comodin(2)]
    return cards


def points(piece: Piece) -> int:
    """What a card left in hand adds up (C1.3)."""
    return piece.worth if isinstance(piece, Comodin) else piece.number
