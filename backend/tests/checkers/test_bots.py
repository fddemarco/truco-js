"""Checkers' server bots (`app/checkers/bots.py`)."""

import random
from collections import Counter

import pytest

from app.checkers.board import BLACK, WHITE, after, captures, lawful, name, steps
from app.checkers.bots import CheckersLevel, choose, huff
from app.checkers.game import Config, Match
from tests.checkers.test_game import cell, put

LEVELS = list(CheckersLevel)
THINKERS = [CheckersLevel.NORMAL, CheckersLevel.HARD]


def picks(level, board, side=WHITE, seen=None, tries=12) -> set[str]:
    out = set()
    for seed in range(tries):
        move = choose(board, side, level, random.Random(seed), lawful(board, side), seen)
        out.add(" ".join(name(c) for c in move.path))
    return out


@pytest.mark.parametrize("level", LEVELS)
def test_every_move_is_legal(level):
    rng = random.Random(3)
    p = Match(Config(), rng)
    p.deal()
    for _ in range(16):
        if p.to_act is None:
            break
        legal = p.moves()
        move = choose(p.board, p.side(p.to_act), level, rng, legal, p.seen)
        assert move in legal
        p.play(p.to_act, move.path)


@pytest.mark.parametrize("level", THINKERS)
def test_it_does_not_walk_into_being_taken(level):
    # c3 to d4 or b4 gives a piece away; a1 to b2 doesn't.
    board = put(w="c3 a1 h2", b="c5 a5 e5 h8")
    given = {
        " ".join(name(c) for c in m.path)
        for m in steps(board, WHITE)
        if captures(after(board, m), BLACK)
    }
    assert given and not picks(level, board) & given


@pytest.mark.parametrize("level", THINKERS)
def test_it_gives_one_to_take_two(level):
    # d4 has to be taken, by either piece, and whichever does opens the way to both.
    assert picks(level, put(w="c3 b2 a1 f2 g1", b="e5 c5 h8")) == {"c3 d4"}


def test_hard_shuts_in_the_last_piece():
    # With f2 covered, h4 can neither move nor take.
    assert picks(CheckersLevel.HARD, put(w="g3 c1 e1", b="h4")) == {"e1 f2"}


def test_who_is_ahead_stays_away_from_a_position_seen_twice():
    board = put(W="a7", w="a1", B="h4")
    (first,) = picks(CheckersLevel.HARD, board, tries=1)
    played = next(m for m in lawful(board, WHITE) if " ".join(map(name, m.path)) == first)
    seen = {tuple(after(board, played)): 2}
    assert first not in picks(CheckersLevel.HARD, board, seen=seen, tries=3)


def test_blowing_off_the_piece_that_matters_most():
    board = put(w="a3", W="h2", b="h8 d8")
    cells = (cell("a3"), cell("h2"))
    assert huff(board, BLACK, cells, CheckersLevel.NORMAL, random.Random(1)) == cell("h2")
    assert huff(board, BLACK, (), CheckersLevel.NORMAL, random.Random(1)) is None
    easy = {huff(board, BLACK, cells, CheckersLevel.EASY, random.Random(s)) for s in range(20)}
    assert None in easy and len(easy) > 1  # it forgets now and then


def test_only_easy_forgets_to_take():
    board = put(w="c3 g1", b="d4 h8")
    legal = [*captures(board, WHITE), *steps(board, WHITE)]
    took = Counter(
        (level, bool(choose(board, WHITE, level, random.Random(s), legal).taken))
        for level in LEVELS
        for s in range(20)
    )
    assert took[CheckersLevel.EASY, False] and took[CheckersLevel.EASY, True]
    assert all(took[level, True] == 20 for level in THINKERS)


def test_normal_beats_easy():
    wins = Counter()
    for seed in range(4):
        rng = random.Random(seed)
        p = Match(Config(), rng)
        p.deal()
        while p.to_act is not None:
            level = THINKERS[0] if p.to_act == seed % 2 else CheckersLevel.EASY
            p.play(p.to_act, choose(p.board, p.side(p.to_act), level, rng, p.moves(), p.seen).path)
        wins[p.winner == seed % 2] += 1
    assert wins[True] >= 3
