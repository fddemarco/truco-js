"""Escoba's 40 cards and what each is worth: for adding to 15 (E1.2) and in the setenta
(E8.4)."""

from app.cards import NUMBERS_40, SpanishCard, Suit, new_deck


class Card(SpanishCard):
    numbers = NUMBERS_40


def value(card: SpanishCard) -> int:
    """What a card adds towards 15: its number, sota 8, caballo 9, rey 10 (E1.2)."""
    return card.number if card.number <= 7 else card.number - 2


SETENTA = {7: 21, 6: 18, 1: 16, 5: 15, 4: 14, 3: 13, 2: 12, 10: 10, 11: 10, 12: 10}


def setenta(cards: list[Card]) -> int | None:
    """The best card of each suit by its setenta value, summed (E8.4); None without a card
    of every suit."""
    best = {s: max((SETENTA[c.number] for c in cards if c.suit == s), default=0) for s in Suit}
    if not all(best.values()):
        return None
    return sum(best.values())


def deck() -> list[Card]:
    return new_deck(Card)


SIETE_DE_ORO = Card(7, Suit.ORO)
