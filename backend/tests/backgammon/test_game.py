"""A game and the match (`app/backgammon/game.py`). Rules cited as (B8.6) are in
docs/rulebook-backgammon.md."""

import random

import pytest

from app.backgammon.board import BAR, CHECKERS, START, Move, plays, side, to_play
from app.backgammon.game import BackgammonError, Config, Game, Match, Phase, Win, how_won


class Loaded(random.Random):
    """Dice that fall as told, and at random once there are none left."""

    def __new__(cls, *_dice):
        return super().__new__(cls, 7)

    def __init__(self, *dice):
        super().__init__(7)
        self.dice = list(dice)

    def randint(self, a, b):
        return self.dice.pop(0) if self.dice else super().randint(a, b)


def single_game(*dice, mine=START, theirs=START, doubling=False):
    """Seat 0 to roll on this board; `dice` are the ones that fall."""
    p = Game(Loaded(2, 1, *dice), doubling)
    p.sides, p.phase = [mine, theirs], Phase.ROLL
    return p


def match(target=3, score=(0, 0), with_cube=True):
    m = Match(Config(target, with_cube), Loaded(2, 1))
    m.score = list(score)
    return m


def end(m, winner, loser=None):
    """`winner` bears off the last checker of the game being played."""
    p = m.single_game
    p.sides[winner], p.sides[1 - winner] = side({1: 1}), loser or side({1: 14})
    p.to_act, p.phase = winner, Phase.ROLL
    p.roll(winner)
    p.move(winner, [Move(1, max(p.dice))])
    m.close()


# --- the turn -------------------------------------------------------------------------------


def test_the_higher_die_starts_and_plays_both():
    """B2.2: a tie is thrown again."""
    p = Game(Loaded(4, 4, 3, 5))
    assert (p.to_act, p.dice, p.phase) == (1, (3, 5), Phase.MOVE)
    (event,) = p.events
    assert (event.kind, event.seat, event.dice) == ("deal", 1, (3, 5))


def test_a_turn_is_a_roll_and_its_moves():
    """B2.3, B3.2."""
    p = single_game(3, 1, 6, 6)
    p.roll(0)
    assert p.dice == (3, 1) and p.phase == Phase.MOVE
    p.move(0, [Move(8, 3), Move(6, 1)])
    assert p.sides[0] == side({24: 2, 13: 5, 8: 2, 6: 4, 5: 2})
    assert (p.to_act, p.phase) == (1, Phase.ROLL)
    assert [(m.start, m.end, m.hit) for m in p.events[-1].moves] == [(8, 5, False), (6, 5, False)]


def test_what_a_turn_refuses():
    """B3.3, B3.5: refused moves leave the board as it was."""
    p = single_game(6, 5)
    with pytest.raises(BackgammonError, match="roll"):
        p.move(0, [Move(24, 6)])
    with pytest.raises(BackgammonError, match="not your turn"):
        p.roll(1)
    p.roll(0)
    for moves, error in [
        ([Move(24, 5)], "can't move there"),
        ([Move(24, 6)], "dice left"),
        ([Move(24, 6), Move(18, 6)], "can't move there"),
        ([], "dice left"),
    ]:
        with pytest.raises(BackgammonError, match=error):
            p.move(0, moves)
    with pytest.raises(BackgammonError, match="a move to make"):
        p.pass_turn(0)
    assert p.sides == [START, START] and p.to_act == 0


def test_a_player_who_can_not_move_passes():
    """B3.7, B4.3."""
    walls = side({n: 2 for n in range(1, 7)})
    p = single_game(6, 5, mine=side({BAR: 1, 6: 14}), theirs=walls)
    p.roll(0)
    assert p.stuck
    with pytest.raises(BackgammonError, match="nothing to move"):
        p.move(0, [])
    p.pass_turn(0)
    assert p.events[-1].kind == "pass" and p.to_act == 1 and not p.stuck


def test_a_player_shut_out_passes_without_rolling():
    """B4.4: with one point open they roll as always."""
    p = single_game(mine=side({BAR: 1, 6: 14}), theirs=side({n: 2 for n in range(1, 7)}))
    assert p.stuck and p.phase == Phase.ROLL
    p.pass_turn(0)
    assert p.to_act == 1 and [e.kind for e in p.events] == ["deal", "pass"]
    assert not single_game(mine=p.sides[0], theirs=side({n: 2 for n in range(1, 6)})).stuck


def test_a_hit_sends_the_checker_to_the_bar():
    """B4.1."""
    p = single_game(2, 1, mine=side({10: 1, 6: 14}), theirs=side({17: 1, 1: 14}))
    p.roll(0)
    p.move(0, [Move(10, 2), Move(6, 1)])
    assert p.sides[1][BAR] == 1 and p.events[-1].moves[0].hit


# --- the end --------------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("loser", "win", "points"),
    [
        (side({1: 14}), Win.SIMPLE, 1),
        (side({24: 1, 1: 13}), Win.SIMPLE, 1),  # one off already
        (side({18: 1, 6: 14}), Win.GAMMON, 2),
        (side({19: 1, 6: 14}), Win.BACKGAMMON, 3),
        (side({BAR: 1, 6: 14}), Win.BACKGAMMON, 3),
    ],
)
def test_what_a_game_is_worth(loser, win, points):
    """B5.5, B6."""
    p = single_game(6, 5, mine=side({1: 1}), theirs=loser)
    p.roll(0)
    p.move(0, [Move(1, 6)])
    assert p.finished and p.to_act is None and how_won(loser) == win
    assert (p.result.winner, p.result.win, p.result.points) == (0, win, points)
    with pytest.raises(BackgammonError, match="over"):
        p.roll(1)


def test_a_match_goes_on_to_the_target():
    """B7."""
    m = match(with_cube=False)
    m.deal()
    with pytest.raises(BackgammonError, match="being played"):
        m.deal()
    end(m, 0)
    assert m.score == [1, 0] and not m.finished and m.missing(0) == 2
    m.deal()
    end(m, 0, side({19: 1, 6: 14}))
    assert m.score == [4, 0] and m.winner == 0 and m.missing(0) == 0  # (B7.2)
    assert m.single_game.events[-1].kind == "result"
    with pytest.raises(BackgammonError):
        m.deal()


@pytest.mark.parametrize("target", [0, 2, 9])
def test_other_targets_are_refused(target):
    with pytest.raises(ValueError, match="target"):
        Config(target)


# --- the cube -------------------------------------------------------------------------------


def test_a_double_taken():
    """B8.2 to B8.5: the one who takes it owns the cube."""
    p = single_game(3, 1, doubling=True)
    p.double(0)
    assert (p.to_act, p.phase, p.cube) == (1, Phase.ANSWER, 1)
    with pytest.raises(BackgammonError, match="answer"):
        p.roll(1)
    p.answer(1, take=True)
    assert (p.to_act, p.phase, p.cube, p.cube_for) == (0, Phase.ROLL, 2, 1)
    assert not p.may_double(0)
    with pytest.raises(BackgammonError, match="can't double"):
        p.double(0)
    p.roll(0)
    p.move(0, [Move(8, 3), Move(6, 1)])
    assert p.may_double(1)
    p.sides, p.dice, p.phase = [side({6: 15}), side({1: 1})], (6, 5), Phase.MOVE
    p.move(1, [Move(1, 6)])
    assert p.result.win == Win.GAMMON and p.result.points == 4


def test_a_double_refused():
    """B8.3: worth what it was before the double."""
    p = single_game(doubling=True)
    p.double(0)
    p.answer(1, take=False)
    assert (p.result.winner, p.result.win, p.result.points) == (0, Win.REJECTION, 1)


def test_no_cube_unless_the_table_plays_with_it():
    """B8.1."""
    p = single_game()
    assert not p.may_double(0)
    with pytest.raises(BackgammonError):
        p.double(0)


def test_crawford():
    """B8.6: the game after someone is one short has no doubling, the next does."""
    m = match(3)
    allowed = []
    for winner, score in ((0, [0, 0]), (1, [2, 0]), (1, [2, 1])):
        m.score = score
        m.deal()
        m.single_game.to_act, m.single_game.phase = 1, Phase.ROLL
        allowed.append((m.crawford, m.may_double(1)))
        end(m, winner)
    assert allowed == [(False, True), (True, False), (False, True)]


def test_no_double_when_the_game_is_already_enough():
    """B8.7: one point short, it would win nothing."""
    m = match(3, (2, 1))
    m.crawford_done = True
    m.deal()
    m.single_game.to_act, m.single_game.phase = 0, Phase.ROLL
    assert not m.may_double(0)
    with pytest.raises(BackgammonError, match="enough"):
        m.double(0)
    m.single_game.to_act = 1
    m.double(1)
    assert m.single_game.phase == Phase.ANSWER


def test_whole_games_keep_every_checker():
    rng = random.Random(3)
    for _ in range(30):
        p = Game(rng)
        while not p.finished:
            seat = p.to_act
            if p.phase == Phase.ROLL:
                p.roll(seat)
            if p.stuck:
                p.pass_turn(seat)
                continue
            ways = list(plays(p.position(seat), to_play(p.dice)).values())
            p.move(seat, rng.choice(ways))
            assert [sum(s) for s in p.sides] == [CHECKERS] * 2
