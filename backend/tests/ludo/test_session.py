"""Ludo at the table (`app/games/ludo/session.py`): seats, moves, what everyone sees, hints and
the steps. Rules cited as (L3.3) are in docs/reglamento-ludo.md."""

import pickle

import pytest

from app.games import platform
from app.games.ludo.schemas import LudoCreate, LudoPlay, LudoSeatSetup
from app.games.ludo.session import LudoSession, config, seats
from app.games.platform import GameError
from app.ludo.board import META
from app.ludo.bots import LudoLevel
from tests.ludo.test_game import Loaded

HUMAN = LudoSeatSetup(kind="human")
BOT = LudoSeatSetup(kind="bot", level=LudoLevel.NORMAL)
ROLL = LudoPlay(kind="tirar")


def table(*setups, dice=(), first=0, tokens=None, **options):
    """A table with everyone seated and the partida started by `first`."""
    body = LudoCreate(seats=list(setups), **options)
    game = LudoSession("g", config(body), seats(body), Loaded(*dice), assisted=body.assisted)
    joined = [game.join(i, f"P{i}") for i, s in enumerate(setups) if s.kind == "human"]
    p, deal = game.partida, game.partida.deal

    def rigged() -> None:
        deal()
        p.to_act = first
        if tokens:
            p.tokens = [list(t) for t in tokens]

    p.deal = rigged
    assert game.tick(platform.now_ms())
    del p.deal
    return game, joined


def move(token, since=None):
    return LudoPlay(kind="mover", token=token, since=since)


def test_a_turn_as_everyone_sees_it():
    game, (a, b) = table(HUMAN, HUMAN, dice=(3,), tokens=[[27, 5, 0, 0], [4, 0, 0, 0]])
    view = game.play(a, ROLL)
    assert view.die == 3 and view.to_act == 0
    assert [(m.token, m.end, m.eats) for m in view.moves] == [(0, 30, 1), (1, 8, 0)]
    assert [s.arm for s in view.seats] == [0, 2]
    view = game.play(a, move(0, since=view.step))
    assert view.seats[0].tokens == [30, 5, 0, 0] and view.seats[1].tokens == [0] * 4
    (step,) = view.steps
    assert [e.kind for e in step.events] == ["mover", "comer"]
    assert (step.events[1].target, step.events[1].start) == (1, 4)
    assert view.to_act == 0 and view.die is None and view.moves == []  # another roll (L3.6)
    # The same throw for everyone who watches.
    rolled = game.view(b, since=1).steps[0].events[0]
    assert rolled.kind == "tirar" and rolled.die == 3 and rolled.seed is not None


def test_the_table_makes_the_only_move_and_passes():
    """L3.3: a step of its own, so it is shown after the roll."""
    game, (a, b) = table(HUMAN, HUMAN, dice=(6, 2, 5))
    view = game.play(a, LudoPlay(kind="tirar", since=1))
    assert [[e.kind for e in s.events] for s in view.steps] == [["tirar"], ["mover"]]
    assert view.seats[0].tokens == [1, 0, 0, 0] and view.to_act == 0
    view = game.play(a, ROLL)
    assert view.seats[0].tokens == [3, 0, 0, 0] and view.to_act == 1
    view = game.play(b, LudoPlay(kind="tirar", since=view.step))
    assert [[e.kind for e in s.events] for s in view.steps] == [["tirar", "pasar"]]
    assert view.to_act == 0


def test_a_refused_move_changes_nothing():
    game, (a, b) = table(HUMAN, HUMAN, dice=(3,), tokens=[[10, 5, 0, 0], [0] * 4])
    game.play(a, ROLL)
    before = game.version
    for token, body, error in [
        (b, ROLL, "not your turn"),
        (a, ROLL, "move a token"),
        (a, LudoPlay(kind="mover"), "which token"),
        (a, move(2), "can't move"),
    ]:
        with pytest.raises(GameError, match=error):
            game.play(token, body)
    assert game.version == before and game.view(a).die == 3


def test_bots_play_until_a_person_is_next():
    game, (a,) = table(BOT, HUMAN, BOT, first=2)
    view = game.view(a)
    assert view.to_act == 1 and view.turn == 2
    # Arriving: the start and the moves the viewer missed, from the table before them.
    assert view.steps[0].seat is None and {s.seat for s in view.steps[1:]} == {2, 0}
    assert view.base is not None and view.base.turn == 0
    assert game.view(a, since=view.step).steps == []


def test_a_bot_that_fails_still_moves(monkeypatch):
    def broken(*_):
        raise RuntimeError("no idea")

    monkeypatch.setattr("app.games.ludo.session.choose", broken)
    game, _ = table(BOT, HUMAN, dice=(3,), tokens=[[10, 5, 0, 0], [0] * 4])
    assert game.partida.tokens[0] == [13, 5, 0, 0] and game.partida.to_act == 1


def test_the_hints_play_a_whole_partida():
    game, (a, b) = table(HUMAN, HUMAN, fichas=2, assisted=True)
    view = game.view(a)
    while not view.finished:
        token, other = (a, b) if view.to_act == 0 else (b, a)
        view = game.play(token, ROLL)
        while view.die is not None:
            assert view.hint in [m.token for m in view.moves]
            assert game.view(other).hint is None and game.view().hint is None
            view = game.play(token, move(view.hint))
    assert view.winner is not None and view.ranking[0] == view.winner
    assert view.score[view.winner] == 2 and view.to_act is None and view.moves == []
    assert view.events[-1].kind == "resultado"
    with pytest.raises(GameError, match="over"):
        game.play(a, ROLL)


def test_a_stored_partida_stays_small_and_goes_on():
    game, (a,) = table(HUMAN, BOT, fichas=2)
    for _ in range(40):
        view = game.view(a)
        if view.finished:
            break
        game.play(a, ROLL if view.die is None else move(view.moves[0].token))
    data = pickle.dumps(game)
    assert len(data) < 20_000
    again = pickle.loads(data)  # noqa: S301 (our own)
    assert again.view(a).seats == game.view(a).seats and "sixes" in again.describe()


def test_the_last_token_home_ends_it():
    """L7.1."""
    tokens = [[META, 55], [30, 0]]
    game, (a, _) = table(HUMAN, HUMAN, dice=(2,), fichas=2, tokens=tokens)
    view = game.play(a, ROLL)
    assert view.finished and view.winner == 0 and view.ranking == [0, 1]


def test_bad_tables_are_refused():
    body = LudoCreate(seats=[HUMAN, HUMAN])
    with pytest.raises(GameError, match="seats"):
        LudoSession("g", config(body), seats(body)[:1])
    odd = seats(LudoCreate(seats=[HUMAN, BOT]))
    odd[1].bot = "facil?"
    with pytest.raises(GameError, match="level"):
        LudoSession("g", config(body), odd)
