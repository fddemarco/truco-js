"""Generala's bots and the odds they play by (`app/generala/bots.py`, `odds.py`)."""

import random
from collections import Counter
from itertools import product

import pytest

from app.generala.averages import AVERAGES
from app.generala.bots import Choice, GeneralaLevel, choose
from app.generala.game import Config, Partida
from app.generala.odds import all_rolls, before_last, best_keep, keeping
from app.generala.sheet import ROLLS, Box, points
from app.generala.strategy import STATES, open_boxes, state, writer

LEVELS = list(GeneralaLevel)


def turn(dice, rolls=1, sheet=None, only=()):
    p = Partida(Config(2), random.Random(3))
    p.to_act, p.dice, p.rolls = 0, list(dice), rolls
    p.sheets[0] = dict(sheet or {})
    if only:
        p.sheets[0] |= {box: 0 for box in Box if box not in only}
    return p


def pick(level, *args, **kwargs):
    return choose(turn(*args, **kwargs), 0, level, random.Random(3))


def play(levels, seed, doble=True):
    rng = random.Random(seed)
    p = Partida(Config(len(levels), doble), rng)
    p.deal()
    while not p.finished:
        seat = p.to_act
        choice = choose(p, seat, levels[seat], rng)
        if choice.box is None:
            p.roll(seat, choice.keep)
        else:
            p.write(seat, choice.box)
    return p


# --- the odds -------------------------------------------------------------------------------


def test_keeping_counts_every_way_the_dice_fall():
    """The average with nothing kept is the plain one over the 7776 rolls."""
    chances = Counter(tuple(sorted(r)) for r in product(range(1, 7), repeat=5))
    assert set(chances) == set(all_rolls()) and len(all_rolls()) == 252
    worth = {roll: points(Box.FULL, roll, False, {}) for roll in all_rolls()}
    kept = keeping(worth)
    assert kept[()] == pytest.approx(sum(worth[r] * n for r, n in chances.items()) / 7776)
    assert kept[(1, 1, 2, 2)] == pytest.approx(30 / 3)


def test_two_rolls_for_a_generala():
    """Four alike and two rolls to come: 11 in 36."""
    kept = before_last(lambda roll: points(Box.GENERALA, roll, False, {}), 2)
    assert kept[(3, 3, 3, 3)] == pytest.approx(50 * 11 / 36)
    assert best_keep((3, 3, 3, 3, 6), kept) == (3, 3, 3, 3)


def test_every_sheet_has_its_number():
    for number in range(STATES):
        sheet, free = open_boxes(number)
        assert state(sheet, Box.DOBLE in free) == number or not free
        assert set(sheet) | set(free) == set(Box)
    assert state({}, True) == 511
    assert state({Box.GENERALA: 0}, True) != state({Box.GENERALA: 50}, True)
    assert state({}, False) == state({Box.DOBLE: 0}, True)


@pytest.mark.parametrize("number", [0b1, 1 << 8, 3 << 9, 1 << 9, 0b100000011, 511, 300, 1700])
def test_the_averages_agree_with_the_odds(number):
    """A sheet's average is its next turn's: the table isn't stale (`averages.py --check` looks
    at every sheet)."""
    sheet, free = open_boxes(number)
    doble = Box.DOBLE in free

    def later(box, scored):
        return AVERAGES[state({**sheet, box: scored}, doble)] / 100

    kept = before_last(writer(sheet, free, later), ROLLS - 1)
    served = writer(sheet, free, later, served=True)
    first = {r: max(served(r), kept[best_keep(r, kept)]) for r in all_rolls()}
    assert AVERAGES[number] / 100 == pytest.approx(keeping(first)[()], abs=0.02)


# --- the bots -------------------------------------------------------------------------------


@pytest.mark.parametrize("level", LEVELS)
def test_a_turn_starts_with_a_roll(level):
    assert pick(level, [], rolls=0) == Choice()


@pytest.mark.parametrize("level", LEVELS)
def test_a_poker_is_kept_or_written(level):
    choice = pick(level, [5, 5, 2, 5, 5])
    assert choice.box == Box.POKER or choice.keep == (0, 1, 3, 4)


@pytest.mark.parametrize("level", LEVELS)
@pytest.mark.parametrize("doble", [True, False])
def test_every_level_plays_whole_partidas(level, doble):
    for seed in range(5):
        p = play([level] * 3, seed, doble)
        assert p.finished and p.winners


def test_normal_goes_for_what_the_dice_suggest():
    level = GeneralaLevel.NORMAL
    assert pick(level, [2, 3, 6, 4, 5]).box == Box.ESCALERA
    assert pick(level, [2, 3, 3, 4, 5]).keep in ((0, 1, 3, 4), (0, 2, 3, 4))
    assert pick(level, [2, 2, 6, 6, 4]).keep == (0, 1, 2, 3)
    assert pick(level, [2, 2, 6, 1, 4]).keep == (0, 1)
    # The twos are used: what is there of a number still open.
    assert pick(level, [2, 2, 6, 1, 4], sheet={Box.DOS: 4}).keep == (2,)


def test_dificil_crosses_out_the_cheapest_box():
    """Nothing came: the ones or the doble go, never the sixes."""
    choice = pick(GeneralaLevel.DIFICIL, [2, 2, 3, 4, 6], rolls=3, only=(Box.UNO, Box.SEIS))
    assert choice.box == Box.UNO


@pytest.fixture(scope="module")
def means():
    """What each level scores on average, over the same dice."""

    def mean(level):
        ended = [p for p in (play([level] * 2, seed) for seed in range(60)) if p.servida is None]
        return sum(sum(p.totals) for p in ended) / (2 * len(ended))

    return {level: mean(level) for level in LEVELS}


def test_dificil_scores_what_the_table_says(means):
    """Its average over many partidas is the one worked out for an empty sheet."""
    assert abs(means[GeneralaLevel.DIFICIL] - AVERAGES[511] / 100) < 8


def test_each_level_scores_more_than_the_one_below(means):
    facil, normal, dificil = means.values()
    assert facil + 5 < normal and normal + 3 < dificil
