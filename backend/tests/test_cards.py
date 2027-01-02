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
    assert SpanishCard(8, Suit.COIN).number == 8
    with pytest.raises(ValueError):
        Card(8, Suit.COIN)  # truco's deck has no 8s (5.1)
    with pytest.raises(ValueError):
        SpanishCard(13, Suit.COIN)
    assert SpanishCard(7, "coin").suit is Suit.COIN  # type: ignore[arg-type]


def test_truco_cards_keep_their_name_suit_and_ranks():
    assert truco_cards.Suit is Suit
    assert Card(1, Suit.SWORD).rank == 14 and Card(4, Suit.CUP).rank == 1
    assert str(Card(7, Suit.COIN)) == "7 of coins"
    assert Card(7, Suit.COIN) != SpanishCard(7, Suit.COIN)  # a truco card is its own kind
    restored = pickle.loads(pickle.dumps(Card(3, Suit.CLUB)))  # noqa: S301
    assert restored == Card(3, Suit.CLUB) and type(restored) is Card


def test_shuffling_is_seeded():
    one = shuffled(SpanishCard, random.Random(7))
    assert one == shuffled(SpanishCard, random.Random(7))
    assert sorted(one, key=lambda c: (c.suit, c.number)) != one
