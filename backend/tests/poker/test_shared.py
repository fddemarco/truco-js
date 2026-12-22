"""The browser's own reading of a hand, for the lessons (`frontend/src/lib/poker/hands.ts`), is
the engine's: both agree with `hands.json`, hands from the lowest to the highest, tied ones
together."""

import json
from pathlib import Path

from app.cards.english import EnglishCard, EnglishSuit
from app.poker.hands import kind_of, score

SHARED = Path(__file__).parents[3] / "frontend/src/lib/poker/hands.json"
SUITS = {suit.value[0]: suit for suit in EnglishSuit}
LETTERS = {"A": 1, "J": 11, "Q": 12, "K": 13}


def cards(codes: str) -> list[EnglishCard]:
    return [
        EnglishCard(LETTERS.get(code[:-1]) or int(code[:-1]), SUITS[code[-1]])
        for code in codes.split()
    ]


def test_the_browser_reads_hands_as_the_engine() -> None:
    """H7.2, H8."""
    below = -1
    for entry in json.loads(SHARED.read_text()):
        scores = [score(cards(hand)) for hand in entry["hands"]]
        assert {kind_of(s).value for s in scores} == {entry["kind"]}, entry
        assert len(set(scores)) == 1, entry
        assert scores[0] > below, entry
        below = scores[0]
