"""Chancho va's engine, by rule (docs/reglamento-chancho-va.md)."""

import random
from collections import Counter

import pytest

from app.cards import Suit
from app.chancho.cards import Card, deck, numbers_for
from app.chancho.game import (
    RACE_MS,
    WORD,
    ChanchoError,
    Config,
    Partida,
    Round,
)


def card(text: str) -> Card:
    n, s = text.split("-")
    return Card(int(n), Suit(s))


def round_with(*hands: str, dealer: int = 0) -> Round:
    """A round of len(hands) players whose hands are set by hand (`"1-oro 1-copa ..."`)."""
    rnd = Round(len(hands), list(range(len(hands))), dealer, random.Random(1))
    rnd.hands = [[card(t) for t in h.split()] for h in hands]
    return rnd


FOUR = "1-espada 1-basto 1-oro 1-copa"


def test_one_number_per_player_in_four_suits():  # (V1.1, V1.2)
    assert numbers_for(4) == (1, 2, 3, 4)
    cards = deck(5)
    assert len(cards) == 20
    assert Counter(c.number for c in cards) == {n: 4 for n in (1, 2, 3, 4, 5)}


@pytest.mark.parametrize("players", [2, 7])
def test_three_to_six_players(players):  # (V2.1)
    with pytest.raises(ValueError):
        Config(players)


def test_four_cards_each_from_the_dealers_left():  # (V3.1)
    rnd = Round(4, [0, 1, 2, 3], dealer=2, rng=random.Random(3))
    assert [len(h) for h in rnd.hands] == [4, 4, 4, 4]
    assert rnd.events[0].kind == "reparto" and rnd.events[0].seat == 2
    assert {c for h in rnd.hands for c in h} == set(deck(4))


def test_the_pass_waits_for_everyone_then_goes_left():  # (V4.1, V4.2, V2.2)
    rnd = round_with(
        "1-espada 2-basto 3-oro 4-copa",
        "2-espada 3-basto 4-oro 1-copa",
        "3-espada 4-basto 1-oro 2-copa",
        "4-espada 1-basto 2-oro 3-copa",
    )
    rnd.choose(0, card("1-espada"))
    rnd.choose(1, card("2-espada"))
    rnd.choose(2, card("3-espada"))
    assert rnd.passes == 0 and rnd.waiting == [3]
    rnd.choose(3, card("4-espada"))
    assert rnd.passes == 1 and rnd.events[-1].kind == "pase"
    assert card("1-espada") in rnd.hands[1]  # seat 0's card went to seat 1, its left
    assert card("4-espada") in rnd.hands[0]  # and seat 0 got seat 3's
    assert rnd.received[0] == [card("4-espada")]
    assert all(len(h) == 4 for h in rnd.hands)


def test_a_chosen_card_can_change_until_the_pass():  # (V4.3)
    rnd = round_with(FOUR, "2-espada 2-basto 2-oro 2-copa", "3-espada 3-basto 3-oro 3-copa")
    rnd.choose(0, card("1-espada"))
    rnd.choose(0, card("1-oro"))
    assert rnd.choices[0] == card("1-oro")
    with pytest.raises(ChanchoError):
        rnd.choose(0, card("2-oro"))  # not in the hand


def test_four_of_a_kind_puts_the_hand_down_any_time():  # (V5.1, V5.2)
    rnd = round_with(FOUR, "2-espada 2-basto 2-oro 3-copa", "3-espada 3-basto 3-oro 2-copa")
    assert rnd.four_of(0) == 1 and rnd.four_of(1) is None
    rnd.plant(0, at=1000)
    assert rnd.first == 0 and not rnd.passing
    assert rnd.events[-1].kind == "chancho" and rnd.events[-1].number == 1
    with pytest.raises(ChanchoError):
        rnd.choose(1, card("2-espada"))  # no more passing (V6.1)


def test_the_last_hand_down_gets_the_letter():  # (V6.1, V6.2)
    rnd = round_with(FOUR, "2-espada 2-basto 2-oro 3-copa", "3-espada 3-basto 3-oro 2-copa")
    rnd.plant(0, at=1000)
    rnd.plant(2, at=1400)
    assert rnd.events[-1].kind == "mano" and rnd.events[-1].ms == 400
    assert not rnd.resolve(now=1400)  # seat 1 still to go
    rnd.plant(1, at=1900)
    assert rnd.over_at() == 1900
    assert not rnd.resolve(now=1899)
    assert rnd.resolve(now=1900) and rnd.result == [1]


def test_who_misses_the_deadline_gets_a_letter_each():  # (V6.3)
    rnd = round_with(FOUR, "2-espada 2-basto 2-oro 3-copa", "3-espada 3-basto 3-oro 2-copa")
    rnd.plant(0, at=0)
    assert rnd.over_at() == RACE_MS
    assert not rnd.resolve(now=RACE_MS - 1)
    assert rnd.resolve(now=RACE_MS) and rnd.result == [1, 2]


def test_two_with_four_both_put_the_hand_down():  # (V5.3)
    rnd = round_with(FOUR, "2-espada 2-basto 2-oro 2-copa", "3-espada 3-basto 3-oro 3-copa")
    rnd.plant(0, at=0)
    rnd.plant(1, at=200)
    rnd.plant(2, at=300)
    assert rnd.resolve(now=300) and rnd.result == [2]


def test_a_hand_down_without_four_is_a_letter_and_ends_the_round():  # (V7.1, V7.2)
    rnd = round_with(FOUR, "2-espada 2-basto 2-oro 3-copa", "3-espada 3-basto 3-oro 2-copa")
    rnd.plant(1, at=50)
    assert rnd.finished and rnd.result == [1] and rnd.falsa == 1
    assert rnd.events[-1].kind == "falsa"
    with pytest.raises(ChanchoError):
        rnd.plant(0, at=60)


def test_a_follower_is_never_before_the_first():  # (V6.1)
    rnd = round_with(FOUR, "2-espada 2-basto 2-oro 3-copa", "3-espada 3-basto 3-oro 2-copa")
    rnd.plant(0, at=1000)
    rnd.plant(1, at=900)
    assert rnd.planted[1] == 1000


def _play_round(p: Partida, loser: int) -> None:
    """Deal and end the round with `loser` putting a hand down in falso."""
    rnd = p.deal()
    rnd.hands[loser] = [Card(1, Suit.ESPADA), Card(2, Suit.ESPADA), *rnd.hands[loser][2:]]
    if rnd.four_of(loser) is None:
        rnd.plant(loser, at=0)
    else:  # dealt four: everyone else misses
        rnd.plant(loser, at=0)
        rnd.resolve(RACE_MS)
        rnd.result = [loser]
    p.close()


def test_letters_spell_chancho_and_the_first_to_finish_loses():  # (V8.1, V8.2)
    p = Partida(Config(3), random.Random(5))
    for _ in range(len(WORD) - 1):
        _play_round(p, 1)
    assert p.letters == [0, len(WORD) - 1, 0] and not p.finished
    _play_round(p, 1)
    assert p.finished and p.chanchos == [1]
    last = p.round.events[-1]  # type: ignore[union-attr]
    assert last.kind == "resultado" and last.seat == 1 and last.points == (0, 7, 0)
    with pytest.raises(ChanchoError):
        p.deal()


def test_the_dealer_moves_on_each_round():  # (V3.2)
    p = Partida(Config(4), random.Random(2))
    first = p.dealer
    _play_round(p, 0)
    p.deal()
    assert p.dealer == (first + 1) % 4


def test_eliminacion_plays_on_with_one_number_less():  # (V8.3)
    p = Partida(Config(3, eliminacion=True), random.Random(4))
    for _ in range(len(WORD)):
        _play_round(p, 2)
    assert p.out == [False, False, True] and not p.finished
    rnd = p.deal()
    assert rnd.seats == [0, 1] and len([c for h in rnd.hands for c in h]) == 8
    assert {c.number for h in rnd.hands for c in h} == {1, 2}
    rnd.result = [0]  # the two play on, mano a mano
    p.close()
    for _ in range(len(WORD) - 1):
        _play_round(p, 0)
    assert p.finished and p.winner == 1
    assert p.standings()[0] == 1
