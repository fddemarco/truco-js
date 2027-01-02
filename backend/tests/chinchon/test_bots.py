"""Chinchón's server bots (`app/chinchon/bots.py`): always legal, and each level's habits."""

import random

import pytest

from app.chinchon.bots import ChinchonLevel, choose
from app.chinchon.game import Config, Hand, Match, Move, Phase
from tests.chinchon.test_game import c, cs, set_hand


@pytest.mark.parametrize("level", list(ChinchonLevel))
@pytest.mark.parametrize("players", [2, 4])
def test_bots_only_make_legal_moves(level, players):
    rng = random.Random(7)
    p = Match(Config(players=players), rng)
    for _ in range(8):
        if p.finished:
            break
        hand = p.deal()
        while not hand.finished:
            seat = hand.to_act
            assert seat is not None
            move = choose(hand, seat, level, rng)
            assert move in hand.legal(seat)
            hand.play(seat, move)
        p.close()


def drawing(seat_cards: str, top: str) -> Hand:
    hand = Hand(Config(players=2, deck=48), [0, 1], 1, random.Random(1))
    hand.hands[0] = cs(seat_cards)
    hand.pile = [c(top)]
    hand.to_act, hand.phase = 0, Phase.DRAW
    return hand


@pytest.mark.parametrize("level", list(ChinchonLevel))
def test_every_level_takes_a_pile_card_that_makes_a_meld(level):
    hand = drawing("5o 6o 11c 12e 2b 3c 9b", "7o")
    assert choose(hand, 0, level, random.Random(1)) == Move("draw", "pile")


@pytest.mark.parametrize("level", [ChinchonLevel.NORMAL, ChinchonLevel.HARD])
def test_a_useless_pile_card_is_left(level):
    hand = drawing("5o 6o 7o 11c 11e 11b 2b", "12c")
    assert choose(hand, 0, level, random.Random(1)) == Move("draw", "stock")


def test_normal_cuts_as_soon_as_it_can_and_throws_its_worst_card():
    hand = Hand(Config(players=2, deck=48), [0, 1], 1, random.Random(1))
    set_hand(hand, 0, cs("3o 4o 5o 7c 7e 7b 4b 12c"))
    assert choose(hand, 0, ChinchonLevel.NORMAL, random.Random(1)) == Move("cut", card=c("12c"))
    set_hand(hand, 0, cs("3o 4o 5o 7c 7e 11b 4b 12c"))
    move = choose(hand, 0, ChinchonLevel.NORMAL, random.Random(1))
    assert move == Move("discard", card=c("12c"))


def test_hard_keeps_a_card_one_away_from_a_meld():
    hand = Hand(Config(players=2, deck=48), [0, 1], 1, random.Random(1))
    # 11 de club alone or the 10 de cup next to the 11 de cup: hard throws the lone one.
    set_hand(hand, 0, cs("3o 4o 5o 7c 7e 7b 10c 11c"))
    hand.hands[0][-1] = c("12b")
    hand.hands[0].append(c("11c"))
    hand.hands[0].remove(c("7b"))
    move = choose(hand, 0, ChinchonLevel.HARD, random.Random(1))
    assert move.kind == "discard" and move.card == c("12b")
