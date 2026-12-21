"""Chancho va's server bots: what they pass and how fast they put the hand down."""

import random

import pytest

from app.chancho.bots import FOLLOW_MS, PLANT_MS, ChanchoLevel, choose, follow_delay, plant_delay
from app.chancho.game import Config, Partida
from tests.chancho.test_game import card, round_with


def test_normal_keeps_its_most_held_number_and_passes_a_loner():  # (V4.1, V5.1)
    rnd = round_with("1-espada 1-basto 2-oro 3-copa", "2-espada 2-basto 3-oro 1-copa", FOUR3)
    for seed in range(20):
        c = choose(rnd, 0, ChanchoLevel.NORMAL, random.Random(seed))
        assert c in (card("2-oro"), card("3-copa"))


FOUR3 = "3-espada 3-basto 1-oro 2-copa"


def test_dificil_collects_what_comes_from_the_right():
    rnd = round_with("1-espada 1-basto 2-oro 2-copa", "2-espada 2-basto 3-oro 1-copa", FOUR3)
    rnd.received[0] = [card("2-oro")]  # the right neighbour doesn't want doses
    for seed in range(20):
        c = choose(rnd, 0, ChanchoLevel.DIFICIL, random.Random(seed))
        assert c.number == 1


@pytest.mark.parametrize("level", list(ChanchoLevel))
def test_every_level_passes_its_own_card_through_a_whole_partida(level):
    rng = random.Random(9)
    p = Partida(Config(5), rng)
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
    for level in ChanchoLevel:
        assert PLANT_MS[level][0] <= plant_delay(level, rng) <= PLANT_MS[level][1]
        assert FOLLOW_MS[level][0] <= follow_delay(level, rng) <= FOLLOW_MS[level][1]
    assert PLANT_MS[ChanchoLevel.DIFICIL][1] < PLANT_MS[ChanchoLevel.FACIL][1]
