"""The English deck (baraja inglesa), shared by the card games that play it: 52 cards, ace to
king in four suits. Jokers are each game's own (canasta's are in app/canasta/cards.py), and so
is what a card is worth. Suits are the frontend's (`$lib/englishCards.ts`).
No web or database imports: the engines that use it run in the browser too.
"""

from dataclasses import dataclass
from enum import StrEnum


class EnglishSuit(StrEnum):
    SPADE = "spade"
    HEART = "heart"
    DIAMOND = "diamond"
    CLUB = "club"


ENGLISH_NUMBERS = tuple(range(1, 14))  # ace is 1; jack, queen and king are 11, 12 and 13
INDICES = {1: "A", 11: "J", 12: "Q", 13: "K"}


@dataclass(frozen=True)
class EnglishCard:
    number: int
    suit: EnglishSuit

    def __post_init__(self) -> None:
        if self.number not in ENGLISH_NUMBERS:
            raise ValueError(f"invalid card number: {self.number}")
        object.__setattr__(self, "suit", EnglishSuit(self.suit))

    @property
    def red(self) -> bool:
        return self.suit in (EnglishSuit.HEART, EnglishSuit.DIAMOND)

    def __str__(self) -> str:
        return f"{INDICES.get(self.number, self.number)} of {self.suit}s"


def english_deck() -> list[EnglishCard]:
    """The 52 cards, suit by suit."""
    return [EnglishCard(n, s) for s in EnglishSuit for n in ENGLISH_NUMBERS]
