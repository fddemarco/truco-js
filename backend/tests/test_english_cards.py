"""The shared English deck (app/cards/english.py)."""

import pytest

from app.cards.english import EnglishCard, EnglishSuit, english_deck


def test_the_deck_has_52_cards():
    deck = english_deck()
    assert len(deck) == len(set(deck)) == 52
    assert {c.number for c in deck} == set(range(1, 14))


def test_a_card_checks_its_number_and_reads_its_suit():
    assert EnglishCard(12, "heart").suit is EnglishSuit.HEART  # type: ignore[arg-type]
    for number in (0, 14):
        with pytest.raises(ValueError):
            EnglishCard(number, EnglishSuit.SPADE)
    assert str(EnglishCard(1, EnglishSuit.SPADE)) == "A of spades"
    assert {c.suit.value for c in english_deck() if c.red} == {"heart", "diamond"}
