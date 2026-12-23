"""What five to seven cards are worth (H7.2, H8).

A hand's `score` is one number: the higher one wins and equal ones tie. The bots compare
hundreds of thousands of them, so it works on bits: a card is `index` (0 to 51, the deuces
first), and a hand is one mask of values per suit.
"""

from collections.abc import Iterable, Sequence
from enum import StrEnum
from itertools import combinations

from app.cards.english import EnglishCard, EnglishSuit

ACE = 14  # the ace's value: high, but for the straight to the five
SUITS = tuple(EnglishSuit)


class HandKind(StrEnum):
    """From the lowest to the highest (H8)."""

    CARTA_ALTA = "carta_alta"
    PAR = "par"
    DOBLE_PAR = "doble_par"
    PIERNA = "pierna"
    ESCALERA = "escalera"
    COLOR = "color"
    FULL = "full"
    POKER = "poker"
    ESCALERA_COLOR = "escalera_color"
    ESCALERA_REAL = "escalera_real"


KINDS = tuple(HandKind)


def value(card: EnglishCard) -> int:
    """2 to 14: the ace is high (H1.2)."""
    return ACE if card.number == 1 else card.number


def index(card: EnglishCard) -> int:
    return (value(card) - 2) * 4 + SUITS.index(card.suit)


def _straight(mask: int) -> int:
    """The highest value of the best straight in a mask of values (bit 0: the deuce), or 0."""
    low = (mask << 1) | (mask >> 12 & 1)  # the ace under the deuce too
    run = low & low >> 1 & low >> 2 & low >> 3 & low >> 4
    return run.bit_length() + 4 if run else 0


STRAIGHTS = tuple(_straight(mask) for mask in range(1 << 13))


def _top(mask: int, n: int) -> int:
    """The `n` highest values of a mask, packed four bits each, the highest first."""
    packed = 0
    for _ in range(n):
        bit = mask.bit_length()
        packed = packed << 4 | (bit + 1 if bit else 0)
        mask &= ~(1 << bit - 1) if bit else 0
    return packed


# The kinds' places in KINDS, as the numbers the score starts with.
_PAR, _DOBLE_PAR, _PIERNA, _ESCALERA, _COLOR, _FULL, _POKER, _ESC_COLOR, _REAL = range(1, 10)
_SHIFT = 20  # five values of four bits


def score_of(cards: Iterable[int]) -> int:
    """The best five of five to seven cards, by `index`."""
    suits = [0, 0, 0, 0]
    for c in cards:
        suits[c & 3] |= 1 << (c >> 2)
    a, b, c, d = suits
    for mask in suits:
        if mask.bit_count() >= 5:
            high = STRAIGHTS[mask]
            if high:
                return (_REAL if high == ACE else _ESC_COLOR) << _SHIFT | high << 16
            # Seven cards with five of a suit hold no póker or full.
            return _COLOR << _SHIFT | _top(mask, 5)
    values = a | b | c | d
    twice = (a & b) | (c & d) | ((a | b) & (c | d))
    if not twice:
        high = STRAIGHTS[values]
        return _ESCALERA << _SHIFT | high << 16 if high else _top(values, 5)
    quads = a & b & c & d
    if quads:
        return _POKER << _SHIFT | _top(quads, 1) << 16 | _top(values & ~quads, 1) << 12
    trips = twice & (a ^ b ^ c ^ d)  # three times: twice, and an odd number
    pairs = twice & ~trips
    if trips:
        three = 1 << trips.bit_length() - 1
        rest = (trips | pairs) & ~three
        if rest:
            return _FULL << _SHIFT | _top(three, 1) << 16 | _top(rest, 1) << 12
    high = STRAIGHTS[values]
    if high:
        return _ESCALERA << _SHIFT | high << 16
    if trips:
        return _PIERNA << _SHIFT | _top(trips, 1) << 16 | _top(values & ~trips, 2) << 8
    if pairs & pairs - 1:
        two = _top(pairs, 2)
        low = 1 << (two & 15) - 2
        kicker = values & ~(1 << (two >> 4) - 2) & ~low
        return _DOBLE_PAR << _SHIFT | two << 12 | _top(kicker, 1) << 8
    return _PAR << _SHIFT | _top(pairs, 1) << 16 | _top(values & ~pairs, 3) << 4


def score(cards: Iterable[EnglishCard]) -> int:
    return score_of([index(c) for c in cards])


def kind_of(score: int) -> HandKind:
    return KINDS[score >> _SHIFT]


def best_five(cards: Sequence[EnglishCard]) -> list[EnglishCard]:
    """The five cards that make the hand (all of them, before the flop), the ones it is named
    after first."""
    top = score(cards)
    five = next(five for five in combinations(cards, min(5, len(cards))) if score(five) == top)
    values = [value(c) for c in five]
    low_ace = kind_of(top) in (HandKind.ESCALERA, HandKind.ESCALERA_COLOR) and 5 in values

    def order(card: EnglishCard) -> tuple[int, int]:
        v = value(card)
        return values.count(v), 1 if low_ace and v == ACE else v

    return sorted(five, key=order, reverse=True)
