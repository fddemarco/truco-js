"""What five to seven cards are worth (`app/poker/hands.py`; H7.2, H8, H1.2)."""

import random
from collections import Counter
from itertools import combinations

import pytest

from app.cards.english import EnglishCard, EnglishSuit, english_deck
from app.poker.hands import KINDS, HandKind, best_five, index, kind_of, score, score_of, value

SUITS = {"s": EnglishSuit.SPADE, "h": EnglishSuit.HEART}
SUITS |= {"d": EnglishSuit.DIAMOND, "c": EnglishSuit.CLUB}
NUMBERS = {"A": 1, "T": 10, "J": 11, "Q": 12, "K": 13}


def cards(codes: str) -> list[EnglishCard]:
    """Cards from codes: `As Td 7c`."""
    return [EnglishCard(NUMBERS.get(c[0]) or int(c[0]), SUITS[c[1]]) for c in codes.split()]


FROM_BEST_TO_WORST = [
    ("As Ks Qs Js Ts", HandKind.ESCALERA_REAL),
    ("Ks Qs Js Ts 9s", HandKind.ESCALERA_COLOR),
    ("5h 4h 3h 2h Ah", HandKind.ESCALERA_COLOR),  # the ace is low here (H1.2)
    ("9s 9h 9d 9c 2s", HandKind.POKER),
    ("8s 8h 8d Ac As", HandKind.FULL),
    ("7s 7h 7d Kc Ks", HandKind.FULL),
    ("As 9s 7s 4s 2s", HandKind.COLOR),
    ("Ks Qs Js 9s 8s", HandKind.COLOR),
    ("As Kh Qs Js Ts", HandKind.ESCALERA),
    ("6s 5h 4s 3s 2s", HandKind.ESCALERA),
    ("5s 4h 3s 2s As", HandKind.ESCALERA),
    ("Qs Qh Qd 3c 2s", HandKind.PIERNA),
    ("As Ah 3d 3c 2s", HandKind.DOBLE_PAR),
    ("Ks Kh Qd Qc 2s", HandKind.DOBLE_PAR),
    ("2s 2h Ad Kc Qs", HandKind.PAR),
    ("2s 2h Ad Kc Js", HandKind.PAR),
    ("As Kh Qd Jc 9s", HandKind.CARTA_ALTA),
    ("As Kh Qd Jc 8s", HandKind.CARTA_ALTA),
]


def test_the_hands_from_the_highest_to_the_lowest():
    scores = [score(cards(codes)) for codes, _ in FROM_BEST_TO_WORST]
    assert scores == sorted(scores, reverse=True) and len(set(scores)) == len(scores)
    for codes, kind in FROM_BEST_TO_WORST:
        assert kind_of(score(cards(codes))) == kind, codes


def test_how_many_deals_make_each_hand():
    """The known counts, on every hand of a deck of 32 (sevens and up)."""
    deck = [index(c) for c in english_deck() if value(c) >= 7]
    seen = Counter(kind_of(score_of(five)) for five in combinations(deck, 5))
    assert seen[HandKind.ESCALERA_REAL] == 4 and seen[HandKind.ESCALERA_COLOR] == 3 * 4
    assert seen[HandKind.POKER] == 8 * 28
    assert seen[HandKind.FULL] == 8 * 4 * 7 * 6
    assert seen[HandKind.COLOR] == 4 * 56 - 16
    assert seen[HandKind.ESCALERA] == 4 * (4**5 - 4)
    assert seen[HandKind.PIERNA] == 8 * 4 * 21 * 16
    assert seen[HandKind.DOBLE_PAR] == 28 * 36 * 24
    assert seen[HandKind.PAR] == 8 * 6 * 35 * 64


def test_seven_cards_are_worth_their_best_five():
    rng = random.Random(4)
    deck = [index(c) for c in english_deck()]
    kinds = set()
    for _ in range(3000):
        seven = rng.sample(deck, 7)
        whole = score_of(seven)
        assert whole == max(score_of(five) for five in combinations(seven, 5))
        kinds.add(kind_of(whole))
    assert len(kinds) >= len(KINDS) - 3


@pytest.mark.parametrize(
    ("seven", "best"),
    [
        ("9h Ah 9s 5d 5c 5h 2s", "5d 5c 5h 9h 9s"),  # the full's three first
        ("Ah 2c 3d 4s 5h Kd Kc", "5h 4s 3d 2c Ah"),  # the low ace last
        ("7c 7d Ks 4h 2h Qc 9c", "7c 7d Ks Qc 9c"),
        ("As Ad", "As Ad"),  # before the flop
    ],
)
def test_the_five_cards_that_make_it(seven, best):
    assert best_five(cards(seven)) == cards(best)


def test_the_suits_are_worth_the_same():
    """(H1.2, H8.10)"""
    assert score(cards("As Ks 9s 5s 3s")) == score(cards("Ah Kh 9h 5h 3h"))
