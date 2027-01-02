"""Pig's server bots: what they pass and how fast they put the hand down."""

import random

import pytest

from app.pig.bots import FOLLOW_MS, PLANT_MS, PigLevel, choose, follow_delay, plant_delay
from app.pig.game import Config, Match
from tests.pig.test_game import card, round_with


def test_normal_keeps_its_most_held_number_and_passes_a_loner():  # (V4.1, V5.1)
    rnd = round_with("1-sword 1-club 2-coin 3-cup", "2-sword 2-club 3-coin 1-cup", FOUR3)
    for seed in range(20):
        c = choose(rnd, 0, PigLevel.NORMAL, random.Random(seed))
        assert c in (card("2-coin"), card("3-cup"))


FOUR3 = "3-sword 3-club 1-coin 2-cup"


def test_hard_collects_what_comes_from_the_right():
    rnd = round_with("1-sword 1-club 2-coin 2-cup", "2-sword 2-club 3-coin 1-cup", FOUR3)
    rnd.received[0] = [card("2-coin")]  # the right neighbour doesn't want doses
    for seed in range(20):
        c = choose(rnd, 0, PigLevel.HARD, random.Random(seed))
        assert c.number == 1


@pytest.mark.parametrize("level", list(PigLevel))
def test_every_level_passes_its_own_card_through_a_whole_match(level):
    rng = random.Random(9)
    p = Match(Config(5), rng)
    for _ in range(30):
        rnd = p.deal()
        for _ in range(200):
            four = [s for s in rnd.seats if rnd.four_of(s) is not None]
            if four:
                rnd.plant(four[0], at=0)
                break
            for s in rnd.seats:
                c = choose(rnd, s, level, rng)
                assert c in rnd.hands[s]
                rnd.choose(s, c)
        if not rnd.finished:
            for s in rnd.seats:
                if s not in rnd.planted and rnd.first is not None:
                    rnd.plant(s, at=follow_delay(level, rng))
            rnd.resolve(10**6)
        if rnd.result is None:
            rnd.result = [rnd.seats[0]]
        p.close()
        if p.finished:
            break


def test_delays_stay_in_their_ranges():
    rng = random.Random(0)
    for level in PigLevel:
        assert PLANT_MS[level][0] <= plant_delay(level, rng) <= PLANT_MS[level][1]
        assert FOLLOW_MS[level][0] <= follow_delay(level, rng) <= FOLLOW_MS[level][1]
    assert PLANT_MS[PigLevel.HARD][1] < PLANT_MS[PigLevel.EASY][1]
