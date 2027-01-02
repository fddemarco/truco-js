"""Ludo's rules (`app/ludo/`), cited as in docs/rulebook-ludo.md: (L4.2)."""

import random

import pytest

from app.ludo.board import GOAL, HOME, LAST, SAFE, STAR, START, square
from app.ludo.game import Config, LudoError, Match


class Loaded(random.Random):
    """Dice that come out as told, and then at random."""

    def __init__(self, *dice: int) -> None:
        super().__init__(1)
        self.dice = list(dice)

    def randint(self, a: int, b: int) -> int:
        return self.dice.pop(0) if self.dice else super().randint(a, b)


def match(*dice, tokens=None, first=0, **options) -> Match:
    tokens = tokens or [[HOME] * 4, [HOME] * 4]
    p = Match(Config(len(tokens), len(tokens[0]), **options), Loaded(*dice))
    p.deal()
    p.to_act, p.tokens = first, [list(t) for t in tokens]
    p.events.clear()
    return p


def kinds(p: Match) -> list[str]:
    return [e.kind for e in p.events]


# --- the board ------------------------------------------------------------------------------


def test_every_colour_goes_round_the_same_track():
    """L1.1, L6.1: 51 squares from its start to the one before its home stretch."""
    for arm in range(4):
        way = [square(arm, step) for step in range(START, LAST + 1)]
        assert len(set(way)) == 51 and way[0] == arm * 13
        assert square(arm, HOME) is None and square(arm, LAST + 1) is None
    assert len(SAFE) == 8  # (L1.4)
    assert square(0, START + STAR) in SAFE


def test_two_sit_opposite():
    """L2.1."""
    assert [Config(2).arm(s) for s in range(2)] == [0, 2]
    assert [Config(4).arm(s) for s in range(4)] == [0, 1, 2, 3]


@pytest.mark.parametrize("bad", [{"players": 1}, {"players": 5}, {"pieces": 3}])
def test_bad_configs(bad):
    with pytest.raises(ValueError):
        Config(**bad)


# --- the turn -------------------------------------------------------------------------------


def test_a_six_brings_a_token_out_and_rolls_again():
    """L3.2, L3.4."""
    p = match(6, 3)
    p.roll(0)
    assert p.moves() == {0: 1, 1: 1, 2: 1, 3: 1} and p.forced == 0
    p.move(0, 2)
    assert p.tokens[0] == [0, 0, 1, 0] and p.to_act == 0 and p.die is None
    p.roll(0)
    p.move(0, 2)
    assert p.tokens[0][2] == 4 and p.to_act == 1 and p.turn == 1


def test_without_a_move_the_turn_passes():
    """L3.3, and a six rolls again all the same (L3.4)."""
    p = match(5)
    p.roll(0)
    assert kinds(p) == ["roll", "pass"] and p.to_act == 1 and p.die is None
    p = match(6, tokens=[[GOAL, GOAL, GOAL, 53], [0] * 4])
    p.roll(0)
    assert kinds(p) == ["roll", "pass"] and p.to_act == 0 and p.sixes == 1


def test_the_third_six_loses_the_turn():
    """L3.5: the third isn't moved; another number in between starts the count again."""
    p = match(6, 6, 6, tokens=[[10, 0, 0, 0], [0] * 4])
    for _ in range(2):
        p.roll(0)
        p.move(0, 0)
    p.roll(0)
    assert p.events[-1].kind == "three_sixes" and p.to_act == 1
    assert p.tokens[0][0] == 22 and p.sixes == 0


def test_moves_out_of_turn_are_refused():
    p = match(4, tokens=[[10, 0, 0, 0], [0] * 4])
    with pytest.raises(LudoError, match="not your turn"):
        p.roll(1)
    with pytest.raises(LudoError, match="roll the die"):
        p.move(0, 0)
    p.roll(0)
    with pytest.raises(LudoError, match="move a token"):
        p.roll(0)
    with pytest.raises(LudoError, match="can't move"):
        p.move(0, 1)  # still in its home
    with pytest.raises(LudoError, match="already started"):
        p.deal()


# --- eating ---------------------------------------------------------------------------------

# Two players sit opposite: seat 1's step n is on the same square as seat 0's step n + 26.


def test_landing_on_a_rival_sends_it_home_and_rolls_again():
    """L4.1, L3.6."""
    p = match(3, tokens=[[27, 0, 0, 0], [4, 0, 0, 0]])
    p.roll(0)
    p.move(0, 0)
    assert p.tokens == [[30, 0, 0, 0], [0, 0, 0, 0]] and p.to_act == 0
    eaten = p.events[-1]
    assert (eaten.kind, eaten.seat, eaten.target, eaten.token) == ("capture", 0, 1, 0)
    assert (eaten.start, eaten.end) == (4, 0)


def test_without_the_prize_the_turn_ends():
    """L3.6."""
    p = match(3, tokens=[[27, 0, 0, 0], [4, 0, 0, 0]], bonus=False)
    p.roll(0)
    p.move(0, 0)
    assert p.to_act == 1


def test_passing_over_a_rival_or_sharing_a_safe_square_eats_nothing():
    """L4.4, L4.2: seat 1's step 9 is its star."""
    p = match(4, 4, tokens=[[27, 0, 0, 0], [4, 0, 0, 0]])
    p.roll(0)
    p.move(0, 0)
    assert p.tokens[1][0] == 4
    p = match(4, tokens=[[31, 0, 0, 0], [9, 0, 0, 0]])
    p.roll(0)
    p.move(0, 0)
    assert p.tokens == [[35, 0, 0, 0], [9, 0, 0, 0]] and p.to_act == 1


def test_the_home_stretch_is_out_of_reach():
    """L4.3."""
    p = match(tokens=[[LAST + 1, 0, 0, 0], [0] * 4])
    assert p.rivals_on(0, LAST + 1) == []


# --- barriers -------------------------------------------------------------------------------


@pytest.mark.parametrize(("die", "moves"), [(2, True), (3, False), (5, False)])
def test_a_barrier_is_neither_landed_on_nor_passed(die, moves):
    """L5.1."""
    p = match(die, tokens=[[27, 0, 0, 0], [4, 4, 0, 0]])
    p.die = die
    assert bool(p.moves()) == moves


def test_without_barriers_both_are_eaten():
    """L5.1."""
    p = match(3, tokens=[[27, 0, 0, 0], [4, 4, 0, 0]], blockades=False)
    p.roll(0)
    p.move(0, 0)
    assert p.tokens[1] == [0, 0, 0, 0] and p.to_act == 0


def test_tokens_of_different_rivals_are_no_barrier():
    """L5.1: one of each colour on a safe square."""
    p = match(tokens=[[8, 0, 0, 0], [1 + 34, 0, 0, 0], [1 + 21, 0, 0, 0]])
    p.config = Config(3)
    p.tokens = [[8, 0, 0, 0], [48, 0, 0, 0], [35, 0, 0, 0]]  # both on seat 0's star
    p.die = 1
    assert square(1, 48) == square(2, 35) == square(0, 9)
    assert p.moves() == {0: 9}


def test_ones_own_barrier_is_no_obstacle():
    """L5.2."""
    p = match(tokens=[[10, 12, 12, 0], [0] * 4])
    p.die = 2
    assert p.moves()[0] == 12
    p.die = 5
    assert p.moves()[0] == 15


def test_a_barrier_on_the_start_locks_nobody_in():
    """L5.3: seat 1's step 27 is seat 0's start."""
    p = match(6, tokens=[[0] * 4, [27, 27, 0, 0]])
    p.roll(0)
    p.move(0, 0)
    assert p.tokens == [[1, 0, 0, 0], [27, 27, 0, 0]]


# --- the goal -------------------------------------------------------------------------------


def test_the_goal_takes_the_exact_number():
    """L6.2, and getting there rolls again (L3.6)."""
    p = match(4, tokens=[[GOAL - 3, 0, 0, 0], [0] * 4])
    p.roll(0)
    assert kinds(p) == ["roll", "pass"]
    p = match(3, tokens=[[GOAL - 3, 0, 0, 0], [0] * 4])
    p.roll(0)
    p.move(0, 0)
    assert kinds(p)[-2:] == ["move", "arrive"] and p.home(0) == 1 and p.to_act == 0


def test_the_first_with_every_token_home_wins():
    """L7.1, L7.2."""
    tokens = [[GOAL, 10], [56, GOAL], [GOAL, 20], [0, 5]]
    p = match(1, tokens=tokens, first=1)
    p.roll(1)
    p.move(1, 0)
    assert p.finished and p.winner == 1 and p.to_act is None and p.moves() == {}
    assert p.ranking == [1, 2, 0, 3] and p.events[-1].kind == "result"
    with pytest.raises(LudoError, match="over"):
        p.roll(2)


@pytest.mark.parametrize("players", [2, 3, 4])
def test_random_matches_end_and_keep_their_tokens(players):
    for seed in range(15):
        rng = random.Random(seed)
        p = Match(Config(players, rng.choice([2, 4]), bool(seed % 2), bool(seed % 3)), rng)
        p.deal()
        while not p.finished:
            seat = p.to_act
            assert seat is not None
            p.roll(seat)
            if p.die is not None:
                p.move(seat, rng.choice(list(p.moves())))
            assert all(0 <= s <= GOAL for steps in p.tokens for s in steps)
