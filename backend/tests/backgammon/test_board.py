"""What a roll lets a player do (`app/backgammon/board.py`). Rules cited as (B3.5) are in
docs/reglamento-backgammon.md."""

import random

from app.backgammon.board import (
    BAR,
    CHECKERS,
    OFF,
    START,
    Move,
    Position,
    after,
    hits,
    legal,
    pips,
    plays,
    side,
    to_play,
    without,
)

OPENING = Position(START, START)
FAR = side({1: 2})  # a rival almost done: in the way of nobody but at 24


def starts(at, dice):
    return {(m.start, m.die) for m in legal(at, dice)}


def test_the_board_at_the_start():
    """B2.1: fifteen checkers each, 167 to go."""
    assert sum(START) == CHECKERS and pips(START) == 167
    assert OPENING.turned() == OPENING


def test_a_checker_goes_down_to_any_point_the_rival_does_not_hold():
    """B3.1, B3.3: with a 5 from the start, the rival's points stop the ones at 24 and 6."""
    assert starts(OPENING, (5,)) == {(13, 5), (8, 5)}


def test_one_checker_can_use_both_dice_if_it_can_stop_on_the_way():
    """B3.2: 24 to 18 to 13; with the 5 first it would land on a point held by the rival."""
    ways = plays(OPENING, (6, 5))
    run = after(after(OPENING, Move(24, 6)), Move(18, 5))
    assert run in ways and Move(24, 5) not in legal(OPENING, (6, 5))


def test_a_double_is_played_four_times():
    """B3.4."""
    assert to_play((3, 3)) == (3, 3, 3, 3)
    assert {len(path) for path in plays(OPENING, (3, 3, 3, 3)).values()} == {4}


def test_both_dice_have_to_be_used_if_they_can():
    """B3.5: moving the 5 with the checker at 7 would leave no 6 to play."""
    # 24 can go down 6 (to 18) and then nothing else; 7 with a 5 blocks nothing.
    at = Position(side({24: 1, 7: 1}), side({6: 2, 2: 2}))
    # The rival holds 19 and 23: 24 can't play the 5, so the 5 is for the 7 and the 6 for the 24.
    assert starts(at, (6, 5)) == {(24, 6), (7, 5)}
    assert {tuple(sorted(path)) for path in plays(at, (6, 5)).values()} >= {
        (Move(7, 5), Move(24, 6))
    }


def test_the_higher_die_if_only_one_can_be_played():
    """B3.6: one checker, and after either die the other lands on a point the rival holds."""
    at = Position(side({24: 1}), side({12: 2}))  # they hold 13 = 24 - 11
    assert starts(at, (6, 5)) == {(24, 6)}
    assert list(plays(at, (5, 6)).values()) == [(Move(24, 6),)]


def test_the_lower_die_if_the_higher_can_not():
    """B3.6."""
    at = Position(side({24: 1}), side({7: 2, 12: 2}))  # they hold 18 and 13
    assert starts(at, (6, 5)) == {(24, 5)}
    assert list(plays(at, (6, 5)).values()) == [(Move(24, 5),)]


def test_nothing_to_move():
    """B3.7."""
    walled = Position(side({BAR: 1, 6: 14}), side({n: 2 for n in range(1, 7)}))
    assert legal(walled, (6, 5)) == [] and plays(walled, (6, 5)) == {}


def test_a_checker_alone_is_hit():
    """B4.1: it goes to its owner's bar."""
    at = Position(side({10: 1}), side({18: 1, 1: 14}))
    move = Move(10, 3)
    assert hits(at, move)
    left = after(at, move)
    assert left.mine[7] == 1 and left.theirs[18] == 0 and left.theirs[BAR] == 1
    assert sum(left.theirs) == CHECKERS


def test_the_bar_comes_first():
    """B4.2, B4.3: a 4 enters at 21, and a point the rival holds is closed."""
    at = Position(side({BAR: 1, 13: 2, 6: 12}), START)
    assert starts(at, (4, 2)) == {(BAR, 4), (BAR, 2)}
    assert after(at, Move(BAR, 4)).mine[21] == 1
    assert starts(at, (6, 2)) == {(BAR, 2)}  # the rival's 6 is closed
    two = Position(side({BAR: 2, 13: 13}), START)
    assert all(m.start == BAR for path in plays(two, (4, 2)).values() for m in path)


def test_bearing_off_needs_everyone_home():
    """B5.1, B5.2."""
    assert (6, 6) not in starts(Position(side({7: 1, 6: 2}), FAR), (6,))
    assert (6, 6) in starts(Position(side({6: 2, 1: 1}), FAR), (6,))


def test_a_higher_die_bears_off_from_the_highest_point_only():
    """B5.3."""
    assert starts(Position(side({4: 1, 2: 1}), FAR), (6,)) == {(4, 6)}
    # With one further back, that one moves instead.
    assert starts(Position(side({6: 1, 3: 1}), FAR), (5,)) == {(6, 5)}
    at = after(Position(side({4: 1}), FAR), Move(4, 6))
    assert at.mine[OFF] == CHECKERS


def test_a_checker_hit_while_bearing_off_stops_it():
    """B5.4."""
    at = Position(side({BAR: 1, 2: 3}), FAR)
    assert starts(at, (2,)) == {(BAR, 2)}


def test_every_way_of_playing_is_found():
    """`plays` (the bots') and `legal` move by move (the table's) reach the same boards, over
    whole random partidas."""
    rng = random.Random(5)
    for _ in range(12):
        at = OPENING
        while at.theirs[OFF] < CHECKERS:
            dice = to_play((rng.randint(1, 6), rng.randint(1, 6)))
            found = plays(at, dice)
            if len(dice) == 2 or len(found) < 12:
                reached = set()

                def explore(board, left, reached=reached):
                    moves = legal(board, left)
                    if not moves:
                        reached.add(board)
                    for move in moves:
                        explore(after(board, move), without(left, move.die))

                explore(at, dice)
                assert reached - {at} == set(found)
            at = (rng.choice(list(found)) if found else at).turned()
