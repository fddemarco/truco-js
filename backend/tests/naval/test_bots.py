"""Naval battle's server bots (`app/naval/bots.py`)."""

import random
from statistics import mean

import pytest

from app.naval.board import FLEETS, Fleet, beside, draw_fleet
from app.naval.bots import NavalLevel, choose
from app.naval.game import Chart, Config, Firing, Match, Waters
from tests.naval.test_game import cell, cells

ALL = frozenset(range(100))
CLASSIC = FLEETS[Fleet.CLASSIC]


def chart(hits="", water="", afloat=CLASSIC, touching=False) -> Chart:
    shot = cells(hits) + cells(water)
    return Chart(ALL - set(shot), frozenset(cells(hits)), tuple(afloat), touching)


def aims(level: NavalLevel, known: Chart) -> set[int]:
    return {choose(known, 1, level, random.Random(seed))[0] for seed in range(40)}


@pytest.mark.parametrize("level", NavalLevel)
def test_after_a_hit_every_level_looks_beside_it(level):
    assert aims(level, chart(hits="E5")) <= beside(cell("E5"))


@pytest.mark.parametrize("level", [NavalLevel.NORMAL, NavalLevel.HARD])
def test_two_hits_make_a_line(level):
    assert aims(level, chart(hits="E5 E6")) <= set(cells("E4 E7"))
    assert aims(level, chart(hits="E5 E6", water="E4")) == {cell("E7")}


def test_normal_skips_cells_while_it_searches():
    assert all(sum(divmod(c, 10)) % 2 == 0 for c in aims(NavalLevel.NORMAL, chart()))
    odd = Chart(frozenset(cells("A2 A4")), frozenset(), CLASSIC, False)
    assert aims(NavalLevel.NORMAL, odd) == set(cells("A2 A4"))


def test_hard_goes_where_the_ships_fit():
    # Only the carrier is left, and a row and a half is all there is for it.
    row = Chart(frozenset(cells("A1 A2 A3 A4 A5 C1 C2 C3 C4")), frozenset(), CLASSIC[:1], False)
    assert aims(NavalLevel.HARD, row) == set(cells("A1 A2 A3 A4 A5"))
    # The middle of an empty board is covered by more ways of lying than its corners.
    assert aims(NavalLevel.HARD, chart()) <= set(cells("E5 E6 F5 F6"))


@pytest.mark.parametrize("level", NavalLevel)
def test_a_volley_is_of_different_cells_still_open(level):
    known = chart(hits="E5", water="E4 D5")
    for seed in range(10):
        volley = choose(known, 5, level, random.Random(seed))
        assert len(set(volley)) == 5 and known.open.issuperset(volley)
    few = Chart(frozenset(cells("A1 A2 J9")), frozenset(), CLASSIC, False)
    assert set(choose(few, 3, level, random.Random(1))) == few.open


def shots_to_sink(level: NavalLevel, fleet: Fleet, touching: bool, seed: int) -> int:
    rng = random.Random(seed)
    waters = Waters(draw_fleet(fleet, touching, rng))
    while waters.afloat:
        waters.take(choose(waters.chart(touching), 1, level, rng)[0])
    return len(waters.shots)


def test_each_level_needs_fewer_shots_than_the_one_below():
    easy, normal, hard = (
        mean(shots_to_sink(level, Fleet.CLASSIC, False, seed) for seed in range(120))
        for level in NavalLevel
    )
    assert easy > normal + 8 and normal > hard + 3
    assert hard < 42


@pytest.mark.parametrize("firing", Firing)
@pytest.mark.parametrize("fleet", Fleet)
@pytest.mark.parametrize("touching", [True, False])
def test_the_bots_finish_a_match_of_every_kind(firing, fleet, touching):
    rng = random.Random(5)
    p = Match(Config(fleet, firing, touching), rng)
    p.deal()
    for seat in (0, 1):
        p.place(seat, draw_fleet(fleet, touching, rng))
    levels = (NavalLevel.HARD, NavalLevel.EASY)
    while p.to_act is not None:
        seat = p.to_act
        p.fire(seat, choose(p.chart(seat), p.volley(seat), levels[seat], rng))
    assert p.winner is not None and not p.waters[1 - p.winner].afloat
