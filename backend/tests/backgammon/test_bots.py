"""Backgammon's bots (`app/backgammon/bots.py`) and what they think a board is worth
(`evaluate.py`). Rules cited as (B8.3) are in docs/reglamento-backgammon.md."""

import random

import pytest

from app.backgammon.board import BAR, START, Position, plays, side, to_play
from app.backgammon.bots import (
    BackgammonLevel,
    by_eye,
    choose_moves,
    takes,
    wants_double,
)
from app.backgammon.evaluate import Chances, Stakes, judge, mean, partido, think
from app.backgammon.game import Config, Partido, Phase

LEVELS = list(BackgammonLevel)
FACIL, NORMAL, DIFICIL = LEVELS


def table(dice=(3, 1), mine=START, theirs=START, target=1, cubo=False, score=(0, 0), seed=5):
    """Seat 0 to play these dice on this board."""
    m = Partido(Config(target, cubo), random.Random(seed))
    m.score = list(score)
    p = m.deal()
    p.sides, p.dice, p.to_act, p.phase = [mine, theirs], dice, 0, Phase.MOVER
    return m


def chosen(level, **at):
    return {(m.start, m.end) for m in choose_moves(table(**at), 0, level, random.Random(1))}


def play(levels, seed, **config):
    """A whole partido; the seat that wins it."""
    m = Partido(Config(**config), rng := random.Random(seed))
    while not m.finished:
        p = m.deal()
        while not p.finished:
            seat = p.to_act
            level = levels[seat]
            if p.stuck:
                p.pass_turn(seat)
            elif p.phase == Phase.TIRAR:
                if wants_double(m, seat, level):
                    m.double(seat)
                else:
                    p.roll(seat)
            elif p.phase == Phase.RESPONDER:
                p.answer(seat, takes(m, seat, level))
            else:
                p.move(seat, choose_moves(m, seat, level, rng))
        m.close()
    return m.winner


# --- moving ---------------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("dice", "moves"),
    [
        ((3, 1), {(8, 5), (6, 5)}),
        ((4, 2), {(8, 4), (6, 4)}),
        ((6, 1), {(13, 7), (8, 7)}),
        ((5, 3), {(8, 3), (6, 3)}),
        ((6, 5), {(24, 18), (18, 13)}),
    ],
)
def test_dificil_opens_as_the_books_say(dice, moves):
    """The openings nobody argues about; the network was told none of them."""
    assert chosen(DIFICIL, dice=dice) == moves


def test_normal_makes_a_point_rather_than_leave_two_alone():
    assert chosen(NORMAL, dice=(3, 1)) == {(8, 5), (6, 5)}


def test_facil_hits_when_it_can():
    alone = side({24: 2, 13: 5, 8: 3, 6: 4, 4: 1})  # on 21
    for seed in range(6):
        moves = choose_moves(table((3, 3), theirs=alone, seed=seed), 0, FACIL, random.Random(seed))
        assert any(m.start == 24 and m.end == 21 for m in moves)


def test_with_one_way_to_play_there_is_nothing_to_think():
    mine = side({1: 1})
    assert [chosen(level, dice=(2, 1), mine=mine) for level in LEVELS] == [{(1, 0)}] * 3


def test_dificil_ends_a_partida_it_can_end():
    assert chosen(DIFICIL, dice=(6, 2), mine=side({5: 1, 2: 1})) == {(5, 0), (2, 0)}


def test_by_eye_counts_a_lone_checker_only_while_the_rival_can_hit_it():
    met = Position(side({13: 1}), side({24: 1}))
    past = Position(side({6: 1, 5: 2}), side({6: 1}))
    assert by_eye(met, careful=True) < by_eye(met, careful=False)
    assert by_eye(past, careful=True) == by_eye(past, careful=False)


def test_each_level_beats_the_one_below(monkeypatch):
    # Without looking a roll ahead, which only makes it stronger, dificil answers at once.
    monkeypatch.setattr("app.backgammon.bots.CANDIDATES", 1)
    for low, high, count in ((FACIL, NORMAL, 30), (NORMAL, DIFICIL, 30)):
        won = sum(
            play([high, low] if n % 2 else [low, high], n, target=1) == (n + 1) % 2
            for n in range(count)
        )
        assert won > 0.6 * count


@pytest.mark.parametrize("level", LEVELS)
def test_a_partido_with_the_cube_gets_to_its_end(level, monkeypatch):
    monkeypatch.setattr("app.backgammon.bots.CANDIDATES", 1)  # as above
    for seed in range(2 if level == DIFICIL else 6):
        assert play([level, NORMAL], seed, target=3, cubo=True) in (0, 1)


# --- what a board is worth ------------------------------------------------------------------


def test_a_partido_is_worth_the_same_to_both():
    assert partido(3, 3) == pytest.approx(0.5)
    assert partido(1, 4) + partido(4, 1) == pytest.approx(1)
    assert partido(1, 4) > partido(2, 4) > 0.5
    assert (partido(0, 2), partido(2, 0)) == (1, 0)


def test_a_gammon_is_worth_nothing_to_who_needs_one_point():
    """B7.2: the points over the target don't count."""
    plain, gammons = Chances(0.6, 0, 0, 0, 0), Chances(0.6, 0.4, 0.1, 0, 0)
    assert Stakes(1, 1).worth(plain) == Stakes(1, 1).worth(gammons) == pytest.approx(0.6)
    assert Stakes(5, 5).worth(gammons) > Stakes(5, 5).worth(plain)


def test_chances_turned_are_the_rivals():
    c = Chances(0.7, 0.2, 0.05, 0.1, 0.01)
    assert c.turned() == pytest.approx((0.3, 0.1, 0.01, 0.2, 0.05))
    assert c.turned().turned() == pytest.approx(c)
    assert mean([(c, 1), (c.turned(), 1)]).win == pytest.approx(0.5)
    at_stake = Stakes(3, 2, 2)
    assert at_stake.worth(c) + at_stake.turned().worth(c.turned()) == pytest.approx(1)


def test_a_partida_over_is_judged_by_the_rules():
    """B6: who has just borne off their last checker won, and by how much."""
    done = side({})
    assert judge(Position(side({3: 2}), done)) == (0, 0, 0, 0, 0)
    assert judge(Position(side({8: 15}), done)) == (0, 0, 0, 1, 0)
    assert judge(Position(side({BAR: 1, 8: 14}), done)) == (0, 0, 0, 1, 1)


def test_the_network_knows_who_is_ahead():
    assert 0.5 < think(Position(START, START)).win < 0.6  # rolling first is worth a little
    ahead = Position(side({2: 2}), side({6: 5, 5: 5}))
    assert think(ahead).win > 0.95
    assert think(ahead.turned()).win < 0.1


# --- the cube -------------------------------------------------------------------------------

NEARLY = (side({6: 4, 5: 4, 4: 2}), side({6: 6, 5: 5, 4: 3}))  # well ahead, and no contact
EVEN = (START, START)
LOST = (side({3: 2}), side({6: 7, 5: 5, 4: 3}))


def before_rolling(sides, **at):
    m = table(mine=sides[0], theirs=sides[1], target=5, cubo=True, **at)
    m.partida.phase = Phase.TIRAR
    return m


def test_who_doubles():
    """B8.2: when it is well ahead, not at the start; facil never does."""
    for level in (NORMAL, DIFICIL):
        assert wants_double(before_rolling(NEARLY), 0, level)
        assert not wants_double(before_rolling(EVEN), 0, level)
    assert not wants_double(before_rolling(NEARLY), 0, FACIL)


def test_nobody_doubles_without_the_cube():
    m = table(mine=NEARLY[0], theirs=NEARLY[1])
    m.partida.phase = Phase.TIRAR
    assert not any(wants_double(m, 0, level) for level in LEVELS)


def test_who_takes():
    """B8.3: a partida already lost isn't played for double; facil always plays on."""
    for sides, answers in ((EVEN, (True, True, True)), (LOST, (True, False, False))):
        m = before_rolling(sides)
        m.double(0)
        assert tuple(takes(m, 1, level) for level in LEVELS) == answers


def test_every_board_offered_is_one_the_roll_can_leave():
    m = table((2, 2))
    found = plays(Position(START, START), to_play((2, 2)))
    for level in LEVELS:
        assert choose_moves(m, 0, level, random.Random(2)) in found.values()
