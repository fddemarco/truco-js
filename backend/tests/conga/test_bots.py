"""Conga's server bots (`app/conga/bots.py`): always legal, only what their seat sees, and
each level's habits."""

import random

import pytest

from app.chinchon.bots import ChinchonLevel
from app.chinchon.game import Event, Move, Phase
from app.conga.bots import choose, known, unseen
from app.conga.game import ACE_OF_COINS, Config, Hand, Match
from tests.chinchon.test_game import c, cs

EASY, NORMAL, HARD = ChinchonLevel
RNG = random.Random(1)


@pytest.mark.parametrize("level", list(ChinchonLevel))
@pytest.mark.parametrize(("players", "deck"), [(2, 40), (3, 50), (4, 48)])
def test_bots_only_make_legal_moves(level, players, deck):
    rng = random.Random(7)
    p = Match(Config(players=players, deck=deck), rng)
    for _ in range(4):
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


def holding(cards: str, top: str | None = None) -> Hand:
    """Seat 0 to draw with `top` on the pile, or to throw, past the first round."""
    hand = Hand(Config(players=2), [0, 1], 1, random.Random(1))
    hand.events += [Event("discard", s) for s in hand.seats]
    hand.hands[0] = cs(cards)
    hand.pile = [c(top or "10e")]
    hand.phase = Phase.DRAW if top else Phase.DISCARD
    return hand


@pytest.mark.parametrize("level", list(ChinchonLevel))
def test_every_level_takes_a_pile_card_that_makes_a_meld(level):
    assert choose(holding("5o 6o 11c 12e 2b 3c 10b", "7o"), 0, level, RNG) == Move("draw", "pile")


def test_hard_leaves_a_useless_card_and_cuts_when_it_can():
    assert choose(holding("5o 6o 7o 11c 11e 11b 2b", "12c"), 0, HARD, RNG).source == "stock"
    cut = choose(holding("3o 4o 5o 7c 7e 7b 4b 12c"), 0, HARD, RNG)
    assert cut == Move("cut", card=c("12c"))


def test_hard_throws_the_high_card_with_no_future():
    move = choose(holding("3o 4o 5o 7c 7e 11c 10c 12b"), 0, HARD, RNG)
    assert move == Move("discard", card=c("12b"))


def test_hard_does_not_feed_the_next_player():
    """The 11 de cup goes first, unless the next player took the 12 from the pile."""
    hand = holding("3o 4o 5o 2c 4e 6b 11c 10b")
    assert choose(hand, 0, HARD, RNG).card == c("11c")
    hand.hands[1] = cs("12c 12b 1b 1e 4c 5b 7b")
    hand.events.append(Event("draw", 1, "pile", c("12c")))
    assert known(hand, 1) == [c("12c")]
    assert choose(hand, 0, HARD, RNG).card == c("10b")


def test_the_bots_know_only_what_the_table_saw():
    hand = holding("3o 4o 5o 2c 4e 6b 11c 10b")
    hand.hands[1] = cs("12c 12b 1b 1e 4c 5b 7b")
    assert len(unseen(hand, 0)) == 40 - 8 - 1 and c("12c") in unseen(hand, 0)
    before = choose(hand, 0, HARD, RNG)
    hand.hands[1], hand.stock = hand.stock[:7], hand.stock[7:] + hand.hands[1]
    assert choose(hand, 0, HARD, RNG) == before
    hand.events += [Event("draw", 1, "pile", c("12c")), Event("discard", 1, card=c("12c"))]
    assert known(hand, 1) == []


def test_nobody_throws_the_joker():
    hand = holding("3o 4o 7c 7e 11c 10b 12e")
    hand.hands[0].append(ACE_OF_COINS)
    for level in ChinchonLevel:
        for seed in range(10):
            move = choose(hand, 0, level, random.Random(seed))
            assert move.card != ACE_OF_COINS


def points_a_hand(strong: ChinchonLevel, weak: ChinchonLevel, deals: int) -> float:
    """How many fewer points `strong` takes per hand, each deal played from both sides."""
    gained = 0
    for seed in range(deals):
        for seat in (0, 1):
            hand = Hand(Config(players=2), [0, 1], seed % 2, random.Random(seed))
            levels = {seat: strong, 1 - seat: weak}
            rng = random.Random(seed + 1)
            while not hand.finished:
                assert hand.to_act is not None
                hand.play(hand.to_act, choose(hand, hand.to_act, levels[hand.to_act], rng))
            gained += hand.points[1 - seat] - hand.points[seat]
    return gained / (2 * deals)


def test_hard_and_normal_beat_easy():
    assert points_a_hand(NORMAL, EASY, 60) > 0
    assert points_a_hand(HARD, EASY, 60) > 0
