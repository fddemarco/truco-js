"""Checkers at the table (`app/games/checkers/session.py`): seats, turns, bots, hints and the steps.
Rules cited as (D6.2) are in docs/rulebook-checkers.md."""

import pickle

import pytest

from app.checkers.bots import CheckersLevel
from app.checkers.game import Capture, CheckersEnd
from app.games import platform
from app.games.checkers.schemas import CheckersCreate, CheckersPlay, CheckersSeatSetup
from app.games.checkers.session import CheckersSession, config, seats
from app.games.platform import GameError
from tests.checkers.test_game import cell, put

HUMAN = CheckersSeatSetup(kind="human")
BOT = CheckersSeatSetup(kind="bot", level=CheckersLevel.EASY)


def move(names: str, since=None) -> CheckersPlay:
    return CheckersPlay(kind="play", path=[cell(n) for n in names.split()], since=since)


def table(*setups, board=None, white=0, **options):
    """A table with everyone seated; with `board`, at that position and `white` to move."""
    body = CheckersCreate(seats=list(setups), **options)
    game = CheckersSession("g", config(body), seats(body), assisted=body.assisted)
    tokens = [game.join(i, f"P{i}") for i, s in enumerate(setups) if s.kind == "human"]
    assert game.tick(platform.now_ms())
    if board is not None:
        p = game.match
        p.board, p.white, p.to_act = board, white, white
        p.ids = {c: c for c, piece in enumerate(board) if piece}
        p.seen.clear()
        p._remember()
    return game, tokens


def test_everyone_sees_the_board_and_only_who_moves_gets_the_moves():
    game, tokens = table(HUMAN, HUMAN)
    white = game.match.white
    for seat, token in [*enumerate(tokens), (None, None)]:
        view = game.view(token)
        assert len(view.pieces) == 24 and view.to_act == white
        assert len(view.moves) == (7 if seat == white else 0)
        assert [s.white for s in view.seats] == [white == 0, white == 1]
    assert view.events[0].kind == "deal" and view.events[0].seat == white


def test_a_capture_is_told_with_its_way_and_the_score_is_what_was_taken():
    game, (a, b) = table(HUMAN, HUMAN, board=put(w="c3", b="d4 f6 h8"))
    view = game.play(a, move("c3 e5 g7"))
    event = view.events[-1]
    assert (event.kind, event.seat, event.crowned) == ("play", 0, False)
    assert event.path == [cell("c3"), cell("e5"), cell("g7")]
    assert event.taken == [cell("d4"), cell("f6")]
    assert view.seats[0].pieces == 1 and view.seats[1].pieces == 1
    assert next(p for p in view.pieces if p.seat == 0).id == cell("c3")
    assert not view.moves and game.view(b).moves[0].path == [cell("h8"), cell("f6")]


def test_the_match_ends_with_a_winner_or_draw():
    game, (a, _) = table(HUMAN, HUMAN, board=put(w="c3", b="d4"))
    view = game.play(a, move("c3 e5"))
    assert view.finished and view.winners == [0] and view.end == CheckersEnd.NO_PIECES
    game, (a, _) = table(HUMAN, HUMAN, board=put(W="a3", B="g1"))
    view = game.play(a, move("a3 b2"))
    assert view.finished and view.winners == [] and view.end == CheckersEnd.CHECKERS
    with pytest.raises(GameError):
        game.play(a, move("b2 a1"))


def test_huff_before_moving():
    """D6.2"""
    board = put(w="c3 b2 g1", b="d4 h8 a7")
    game, (a, b) = table(HUMAN, HUMAN, board=board, capture=Capture.HUFF)
    game.play(a, move("g1 h2"))
    view = game.view(b)
    assert view.huffable == [cell("c3")] and view.to_act == 1 and view.moves
    with pytest.raises(GameError):
        game.play(b, CheckersPlay(kind="huff"))
    view = game.play(b, CheckersPlay(kind="huff", cell=cell("c3")))
    assert view.to_act == 1 and view.huffable == [] and view.score == [9, 10]
    assert view.events[-1].kind == "huff" and view.events[-1].cell == cell("c3")


@pytest.mark.parametrize("capture", Capture)
@pytest.mark.parametrize("level", [CheckersLevel.EASY, CheckersLevel.NORMAL])
def test_a_bot_answers_every_move_to_the_end(capture, level):
    bot = CheckersSeatSetup(kind="bot", level=level)
    game, (token,) = table(HUMAN, bot, capture=capture)
    view = game.view(token)
    for _ in range(300):
        if view.finished:
            break
        assert view.to_act == 0
        if view.moves:
            body = CheckersPlay(kind="play", path=view.moves[0].path, since=view.step)
        else:
            body = CheckersPlay(kind="huff", cell=view.huffable[0], since=view.step)
        view = game.play(token, body)
        assert view.steps[0].seat == 0
    assert view.finished


def test_a_bot_that_fails_still_moves(monkeypatch):
    def broken(*_):
        raise RuntimeError

    monkeypatch.setattr("app.games.checkers.session.choose", broken)
    game, (token,) = table(HUMAN, BOT)
    view = game.view(token)
    view = game.play(token, CheckersPlay(kind="play", path=view.moves[0].path))
    assert view.to_act == 0 and view.turn >= 2


def test_a_bot_shut_in_blows_off_even_if_it_forgot(monkeypatch):
    """c5 can't move: taking one of the pieces around it off is all that is left (D6.2)."""
    monkeypatch.setattr("app.games.checkers.session.huff", lambda *_: None)
    board = put(w="b4 a3 d4 e3 g1", b="c5")
    game, (a,) = table(HUMAN, BOT, board=board, capture=Capture.HUFF)
    view = game.play(a, move("g1 h2"))
    assert [e.kind for e in view.events[-2:]] == ["huff", "play"]
    assert not view.finished and view.to_act == 0


def test_the_hint_is_a_legal_move_only_for_who_is_to_move_and_doesnt_change():
    game, tokens = table(HUMAN, HUMAN, assisted=True)
    white = game.match.white
    view = game.view(tokens[white])
    assert view.hint in view.moves and game.view(tokens[white]).hint == view.hint
    assert game.view(tokens[1 - white]).hint is None
    game, tokens = table(HUMAN, HUMAN)
    assert game.view(tokens[game.match.white]).hint is None


def test_who_comes_back_gets_the_moves_since_theirs():
    game, tokens = table(HUMAN, HUMAN)
    white, black = tokens[game.match.white], tokens[1 - game.match.white]
    game.play(white, move("c3 d4"))
    game.play(black, move("b6 a5"))
    view = game.view(white)
    assert view.base is not None and len(view.steps) == 1
    assert view.base.turn == 1 and view.steps[0].view.turn == 2
    assert [s.index for s in game.view(white, since=view.step).steps] == []


def test_a_stored_match_goes_on():
    game, tokens = table(HUMAN, HUMAN)
    white = tokens[game.match.white]
    again = pickle.loads(pickle.dumps(game))  # noqa: S301
    assert again.play(white, move("c3 d4")).turn == 1
    assert "abcdefgh" in again.describe()


def test_it_needs_two_seats_with_a_level_for_each_bot():
    with pytest.raises(ValueError):
        CheckersCreate(seats=[HUMAN])
    chairs = seats(CheckersCreate(seats=[HUMAN, BOT]))
    chairs[1].bot = "easy?"
    with pytest.raises(GameError):
        CheckersSession("g", config(CheckersCreate(seats=[HUMAN, BOT])), chairs)
