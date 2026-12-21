"""Chancho va's cards: the four suits of one number per player (V1)."""

from app.cards import NUMBERS_40, SpanishCard, Suit


class Card(SpanishCard):
    numbers = NUMBERS_40


def numbers_for(players: int) -> tuple[int, ...]:
    """The numbers in play: one per player, from the 1 up (V1.2)."""
    return NUMBERS_40[:players]


def deck(players: int) -> list[Card]:
    """Every card in play: the four suits of each number (V1.1)."""
    return [Card(n, s) for n in numbers_for(players) for s in Suit]
