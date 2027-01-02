"""Escoba's 40 cards and what each is worth: for adding to 15 (E1.2) and in the seventy
(E8.4)."""

from app.cards import NUMBERS_40, SpanishCard, Suit, new_deck


class Card(SpanishCard):
    numbers = NUMBERS_40


def value(card: SpanishCard) -> int:
    """What a card adds towards 15: its number, jack 8, knight 9, king 10 (E1.2)."""
    return card.number if card.number <= 7 else card.number - 2


SEVENTY = {7: 21, 6: 18, 1: 16, 5: 15, 4: 14, 3: 13, 2: 12, 10: 10, 11: 10, 12: 10}


def seventy(cards: list[Card]) -> int | None:
    """The best card of each suit by its seventy value, summed (E8.4); None without a card
    of every suit."""
    best = {s: max((SEVENTY[c.number] for c in cards if c.suit == s), default=0) for s in Suit}
    if not all(best.values()):
        return None
    return sum(best.values())


def deck() -> list[Card]:
    return new_deck(Card)


SEVEN_OF_COINS = Card(7, Suit.COIN)
