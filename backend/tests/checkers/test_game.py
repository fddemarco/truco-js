"""Checkers' rules (`app/checkers/`). Rules cited as (D4.5) are in docs/rulebook-checkers.md."""

import random

import pytest

from app.checkers.board import (
    BLACK,
    WHITE,
    Board,
    Move,
    after,
    captures,
    initial,
    is_dark,
    lawful,
    name,
    steps,
)
from app.checkers.game import Capture, CheckersEnd, CheckersError, Config, Match


def cell(at: str) -> int:
    return (8 - int(at[1])) * 8 + "abcdefgh".index(at[0])


def put(**pieces: str) -> Board:
    """A position: `w` and `b` are the pieces of each colour, `W` and `B` their checkers."""
    board = [0] * 64
    for kind, cells in pieces.items():
        for at in cells.split():
            assert is_dark(cell(at))
            board[cell(at)] = {"w": 1, "W": 2, "b": -1, "B": -2}[kind]
    return board


def paths(moves) -> set[str]:
    return {" ".join(name(c) for c in m.path) for m in moves}


def match(board: Board, capture=Capture.MANDATORY, first=0) -> Match:
    """A match at this position: seat 0 has the white pieces and `first` is to move."""
    p = Match(Config(capture), random.Random(1))
    p.deal()
    p.board, p.white, p.to_act = board, 0, first
    p.ids = {c: c for c, piece in enumerate(board) if piece}
    p.seen.clear()
    p._remember()
    return p


def go(p: Match, *names: str) -> Move:
    assert p.to_act is not None
    return p.play(p.to_act, [cell(n) for n in names])


def test_twelve_pieces_each_on_the_dark_cells():
    """D1.2, D1.3: the dark corner is at each player's left."""
    board = initial()
    assert board.count(1) == board.count(-1) == 12
    assert board[cell("a1")] == 1 and board[cell("h8")] == -1
    assert all(is_dark(c) for c, piece in enumerate(board) if piece)


def test_the_colours_are_drawn_and_white_starts():
    """D2.1"""
    whites = set()
    for seed in range(20):
        p = Match(Config(), random.Random(seed))
        p.deal()
        assert p.to_act == p.white
        whites.add(p.white)
    assert whites == {0, 1}


def test_a_piece_goes_one_cell_forward():
    """D3.1"""
    board = put(w="c3 a5", b="b6 f6")
    assert paths(steps(board, WHITE)) == {"c3 b4", "c3 d4"}
    assert paths(steps(board, BLACK)) == {"b6 c5", "f6 e5", "f6 g5"}


def test_a_piece_takes_forward_only():
    """D4.1, D4.2: jumping to the free cell behind, never backwards."""
    assert paths(captures(put(w="c3", b="d4"), WHITE)) == {"c3 e5"}
    assert paths(captures(put(w="c3", b="d2 b2"), WHITE)) == set()
    assert paths(captures(put(w="c3", b="d4 e5"), WHITE)) == set()
    assert paths(captures(put(w="c3", b="e5"), WHITE)) == set()
    assert paths(captures(put(w="c3", b="d4"), BLACK)) == {"d4 b2"}


def test_a_chain_goes_on_to_its_end():
    """D4.3"""
    (move,) = captures(put(w="c3", b="d4 f6"), WHITE)
    assert paths([move]) == {"c3 e5 g7"} and move.taken == (cell("d4"), cell("f6"))


def test_a_king_flies_and_lands_anywhere_behind():
    """D5.2, D5.3"""
    assert paths(steps(put(W="a1", b="d4 e5"), WHITE)) == {"a1 b2", "a1 c3"}
    assert paths(captures(put(W="a1", b="d4"), WHITE)) == {"a1 e5", "a1 f6", "a1 g7", "a1 h8"}
    assert paths(captures(put(W="a1", b="d4", w="g7"), WHITE)) == {"a1 e5", "a1 f6"}
    # Turning on the way: only from e5 is there another one to take.
    turning = captures(put(W="a1", b="d4 d6"), WHITE)
    assert {"a1 e5 c7", "a1 e5 b8"} <= paths(turning)


def test_what_was_taken_stays_until_the_end_and_is_not_jumped_twice():
    """D4.4: the first piece taken closes the way back."""
    board = put(W="a1", b="c3 c5 f6 f4 c7")
    for move in captures(board, WHITE):
        assert len(set(move.taken)) == len(move.taken)
    # From e5 the king can't cross c3 again to reach a1.
    assert not any(m.path[1:] and cell("a1") in m.path[1:] for m in captures(board, WHITE))


def test_the_law_of_quantity_then_quality_then_the_king():
    """D4.5"""
    more = put(w="a3 g3", b="b4 f4 d6 e7")
    assert paths(lawful(more, WHITE)) == {"g3 e5 c7"}
    checkers = put(w="a3 g3", b="b4", B="f4")
    assert paths(lawful(checkers, WHITE)) == {"g3 e5"}
    with_king = put(w="a3", W="h2", b="b4 g3")
    assert paths(captures(with_king, WHITE)) > {"a3 c5"}
    assert all(m.start == cell("h2") for m in lawful(with_king, WHITE))


def test_taking_is_compulsory():
    p = match(put(w="c3 g1", b="d4 h8"))
    with pytest.raises(CheckersError):
        go(p, "g1", "h2")
    assert go(p, "c3", "e5").taken == (cell("d4"),)


def test_the_last_row_makes_a_king_and_ends_the_move():
    """D5.1: e5 is there for the new king to take, and it waits for the next turn."""
    p = match(put(w="d6", b="c7 e5 h8"))
    move = go(p, "d6", "b8")
    assert move.taken == (cell("c7"),) and p.board[cell("b8")] == 2
    assert p.events[-1].crowned and p.to_act == 1


def test_a_piece_keeps_its_number():
    p = match(put(w="c3", b="d4 h8"))
    go(p, "c3", "e5")
    assert p.ids == {cell("e5"): cell("c3"), cell("h8"): cell("h8")}


def test_who_has_no_pieces_or_no_moves_loses():
    """D7.1"""
    p = match(put(w="c3", b="d4"))
    go(p, "c3", "e5")
    assert (p.winner, p.end, p.to_act) == (0, CheckersEnd.NO_PIECES, None)
    p = match(put(w="g3 f2 c1", b="h4"))
    go(p, "c1", "b2")
    assert (p.winner, p.end) == (0, CheckersEnd.NO_MOVES)


def test_one_king_against_one_is_draw_unless_it_can_be_taken():
    """D7.2"""
    p = match(put(W="a3", B="g1"))
    go(p, "a3", "b2")
    assert (p.winner, p.end) == (None, CheckersEnd.CHECKERS)
    p = match(put(W="a3", B="g1"))
    go(p, "a3", "c5")
    assert p.end is None  # g1 takes it


def test_two_checkers_have_five_moves_against_one():
    """D7.2: any other end has the twenty of D7.3."""
    p = match(put(W="a7 h8", B="h4"))
    assert p.quiet_limit == 10
    p.quiet = 9
    go(p, "a7", "b8")
    assert (p.winner, p.end) == (None, CheckersEnd.TWO_KINGS)
    assert match(put(W="a7 h8 h6", B="h4")).quiet_limit == 40
    assert match(put(W="a7", w="a1", B="h4")).quiet_limit == 40


def test_twenty_quiet_moves_each_are_draw_and_a_man_moving_starts_again():
    """D7.3"""
    p = match(put(W="a7", w="a1", B="h4", b="h8"))
    p.quiet = 39
    go(p, "a7", "b8")
    assert (p.winner, p.end) == (None, CheckersEnd.NO_PROGRESS)
    p = match(put(W="a7", w="a1", B="h4", b="h8"))
    p.quiet = 39
    go(p, "a1", "b2")
    assert p.end is None and p.quiet == 0


def test_the_same_position_three_times_is_draw():
    """D7.4"""
    p = match(put(W="a7", w="a1", B="h4", b="h8"))
    for _ in range(2):
        assert p.end is None
        for move in ("a7 b8", "h4 g5", "b8 a7", "g5 h4"):
            go(p, *move.split())
    assert (p.winner, p.end) == (None, CheckersEnd.REPETITION)


def test_huff_takes_off_the_piece_that_did_not_take():
    """D6.1, D6.2: and then the player moves."""
    p = match(put(w="c3 g1", b="d4 h8 a7"), Capture.HUFF)
    go(p, "g1", "h2")
    assert p.huffable == (cell("c3"),)
    with pytest.raises(CheckersError):
        p.huff(1, cell("h2"))
    with pytest.raises(CheckersError):
        p.huff(0, cell("c3"))
    p.huff(1, cell("c3"))
    assert p.to_act == 1 and p.board[cell("c3")] == 0 and not p.huffable
    go(p, "a7", "b6")
    assert p.to_act == 0


def test_the_right_to_huff_goes_with_the_next_move():
    """D6.3"""
    p = match(put(w="c3 b2 g1", b="d4 h8 a7"), Capture.HUFF)
    go(p, "g1", "h2")
    go(p, "a7", "b6")
    assert p.huffable == ()
    # The piece that was to take is the one that moved: it is huffed where it is now.
    p = match(put(w="c3 g1", b="d4 h8 a7"), Capture.HUFF)
    go(p, "c3", "b4")
    assert p.huffable == (cell("b4"),)


def test_blowing_off_the_last_piece_wins():
    p = match(put(w="c3", b="d4 h8"), Capture.HUFF)
    go(p, "c3", "b4")
    p.huff(1, cell("b4"))
    assert (p.winner, p.end) == (1, CheckersEnd.NO_PIECES)


def test_taking_is_never_blown_off_and_mandatory_has_no_huff():
    p = match(put(w="c3 g1", b="d4 h8"), Capture.HUFF)
    go(p, "c3", "e5")
    assert p.huffable == ()
    p = match(initial())
    go(p, "c3", "d4")
    assert p.huffable == ()


def test_moves_out_of_turn_or_after_the_end_are_refused():
    p = match(initial())
    with pytest.raises(CheckersError):
        p.play(1, [cell("b6"), cell("a5")])
    with pytest.raises(CheckersError):
        go(p, "c3", "c4")
    p = match(put(w="c3", b="d4"))
    go(p, "c3", "e5")
    with pytest.raises(CheckersError):
        p.play(0, [cell("e5"), cell("d6")])


@pytest.mark.parametrize("capture", Capture)
def test_random_matches_always_end_with_the_pieces_accounted_for(capture):
    for seed in range(15):
        rng = random.Random(seed)
        p = Match(Config(capture), rng)
        p.deal()
        for _ in range(600):
            if p.finished:
                break
            assert p.to_act is not None
            if p.huffable and rng.random() < 0.5:
                p.huff(p.to_act, rng.choice(p.huffable))
                continue
            before = p.board
            moves = p.moves()
            if not moves:
                p.huff(p.to_act, p.huffable[0])
                continue
            move = rng.choice(moves)
            p.play(p.to_act, move.path)
            assert p.board == after(before, move)
            assert set(p.ids) == {c for c, piece in enumerate(p.board) if piece}
            assert len(set(p.ids.values())) == len(p.ids)
        assert p.finished
