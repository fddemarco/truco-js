"""The shared Spanish deck (app/cards)."""

import pickle
import random

import pytest

from app.cards import NUMBERS_40, NUMBERS_48, SpanishCard, Suit, new_deck, shuffled
from app.truco import cards as truco_cards
from app.truco.cards import Card


def test_the_full_deck_has_48_cards_and_truco_plays_40():
    assert len(new_deck(SpanishCard)) == 48
    assert len(set(new_deck(SpanishCard))) == 48
    assert len(truco_cards.new_deck()) == 40
    assert {c.number for c in truco_cards.new_deck()} == set(NUMBERS_40)
    assert 8 not in NUMBERS_40 and 9 not in NUMBERS_40
    assert set(NUMBERS_48) - set(NUMBERS_40) == {8, 9}


def test_a_card_checks_its_number_for_its_deck():
    assert SpanishCard(8, Suit.ORO).number == 8
    with pytest.raises(ValueError):
        Card(8, Suit.ORO)  # truco's deck has no 8s (5.1)
    with pytest.raises(ValueError):
        SpanishCard(13, Suit.ORO)
    assert SpanishCard(7, "oro").suit is Suit.ORO  # type: ignore[arg-type]


def test_truco_cards_keep_their_name_suit_and_ranks():
    assert truco_cards.Suit is Suit
    assert Card(1, Suit.ESPADA).rank == 14 and Card(4, Suit.COPA).rank == 1
    assert str(Card(7, Suit.ORO)) == "7 de oros"
    assert Card(7, Suit.ORO) != SpanishCard(7, Suit.ORO)  # a truco card is its own kind
    restored = pickle.loads(pickle.dumps(Card(3, Suit.BASTO)))  # noqa: S301
    assert restored == Card(3, Suit.BASTO) and type(restored) is Card


def test_shuffling_is_seeded():
    one = shuffled(SpanishCard, random.Random(7))
    assert one == shuffled(SpanishCard, random.Random(7))
    assert sorted(one, key=lambda c: (c.suit, c.number)) != one
