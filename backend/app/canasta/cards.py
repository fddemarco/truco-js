"""Canasta's cards (T1): two English decks and four jokers, 108 in all. Two copies of a card
are equal, so a hand is a list where a card may be twice."""

import random
from collections.abc import Iterable
from dataclasses import dataclass
from typing import Literal

from app.cards.english import EnglishCard, english_deck

THREE = 3


@dataclass(frozen=True)
class Joker:
    """1: the red one, 2: the black one. They play the same."""

    number: Literal[1, 2]
    suit = "joker"

    def __post_init__(self) -> None:
        if self.number not in (1, 2):
            raise ValueError(f"invalid joker: {self.number}")

    def __str__(self) -> str:
        return "joker"


type Card = EnglishCard | Joker

# The numbers that make juegos (T6.1), as a hand is read: the ace last.
NUMBERS = (4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 1)


def card(number: int, suit: str) -> Card:
    """A card from its number and suit's name; a joker's suit is `joker`."""
    if suit == Joker.suit:
        return Joker(number)  # type: ignore[arg-type]  # checked there
    return EnglishCard(number, suit)  # type: ignore[arg-type]  # made an EnglishSuit there


def is_wild(c: Card) -> bool:
    """A comodín: a joker or a two (T1.2)."""
    return isinstance(c, Joker) or c.number == 2


def is_red_three(c: Card) -> bool:
    return isinstance(c, EnglishCard) and c.number == THREE and c.red


def is_black_three(c: Card) -> bool:
    return isinstance(c, EnglishCard) and c.number == THREE and not c.red


def value(c: Card) -> int:
    """What a card is worth, down or in the hand (T1.3). Red threes are prizes (T4)."""
    if isinstance(c, Joker):
        return 50
    if c.number in (1, 2):
        return 20
    return 10 if c.number >= 8 else 5


def total(cards: Iterable[Card]) -> int:
    return sum(value(c) for c in cards)


def full_deck() -> list[Card]:
    """The 108 cards (T1.1)."""
    return [*english_deck(), *english_deck(), *(Joker(n) for n in (1, 2, 1, 2))]


def shuffled(rng: random.Random) -> list[Card]:
    deck = full_deck()
    rng.shuffle(deck)
    return deck


def order(c: Card) -> tuple[int, int, str]:
    """How a hand is sorted: black threes, 4 to ace, twos and jokers."""
    if isinstance(c, Joker):
        return 15, c.number, ""
    rank = {1: 13, 2: 14}.get(c.number, c.number)
    return rank, 0, c.suit
