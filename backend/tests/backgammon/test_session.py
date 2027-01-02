"""Backgammon at the table (`app/games/backgammon/session.py`): seats, turns, passes, the cube,
hints and the steps. Rules cited as (B3.7) are in docs/rulebook-backgammon.md."""

import pickle

import pytest

from app.backgammon.board import BAR, START, side
from app.backgammon.bots import BackgammonLevel
from app.backgammon.game import Phase
from app.games import platform
from app.games.backgammon.schemas import BackgammonCreate, BackgammonPlay, BackgammonSeatSetup
from app.games.backgammon.session import BackgammonSession, config, seats
from app.games.platform import GameError
from tests.backgammon.test_game import Loaded

HUMAN = BackgammonSeatSetup(kind="human")
BOT = BackgammonSeatSetup(kind="bot", level=BackgammonLevel.EASY)
ROLL = BackgammonPlay(kind="roll")
WALL = side({n: 2 for n in range(1, 7)})


def table(*setups, dice=(2, 1), **options):
    """A table with everyone seated and the first game started: seat 0 with a 2 and a 1,
    unless other `dice` fall."""
    body = BackgammonCreate(seats=list(setups), **options)
    rng = Loaded(*dice)
    game = BackgammonSession("g", config(body), seats(body), rng, body.speed, body.assisted)
    tokens = [game.join(i, f"P{i}") for i, s in enumerate(setups) if s.kind == "human"]
    assert game.tick(platform.now_ms())
    return game, tokens


def moves(*pairs, since=None):
    chosen = [{"start": start, "die": die} for start, die in pairs]
    return BackgammonPlay.model_validate({"kind": "move", "moves": chosen, "since": since})


def put(game, mine, theirs, phase=Phase.ROLL):
    """This board, with seat 0 to act."""
    p = game.match.single_game
    p.sides, p.to_act, p.phase = [mine, theirs], 0, phase
    game._touch()


def test_a_turn_as_everyone_sees_it():
    game, (a, b) = table(HUMAN, HUMAN, dice=(3, 1, 6, 4))
    view = game.view(a)
    assert view.single_game == 1 and view.to_act == 0 and view.phase == Phase.MOVE
    assert view.dice == [3, 1] and view.seats[0].checkers == list(START)
    assert view.seats[0].pips == view.seats[1].pips == 167
    view = game.play(a, moves((8, 3), (6, 1), since=view.step))
    (step,) = view.steps
    (event,) = step.events
    assert [(m.start, m.end, m.hit) for m in event.moves] == [(8, 5, False), (6, 5, False)]
    assert view.to_act == 1 and view.phase == Phase.ROLL and view.dice == []
    assert view.seats[0].pips == 163
    seen = game.play(b, ROLL)
    assert seen.dice == [6, 4]
    # The same throw for everyone who watches.
    event = game.view(a, since=view.step).steps[0].events[0]
    assert event.kind == "roll" and event.dice == [6, 4] and 0 <= event.seed < 1 << 16


def test_a_refused_move_changes_nothing():
    game, (a, b) = table(HUMAN, HUMAN, dice=(6, 5))
    before = game.version
    for token, move, error in [
        (b, ROLL, "not your turn"),
        (a, ROLL, "move"),
        (a, moves((24, 6)), "dice left"),
        (a, moves((24, 5)), "can't move there"),
        (a, BackgammonPlay(kind="double"), "move"),
        (a, BackgammonPlay(kind="accept"), "move"),
    ]:
        with pytest.raises(GameError, match=error):
            game.play(token, move)
    assert game.version == before and game.view(a).seats[0].checkers == list(START)


def test_a_bot_plays_its_whole_turn():
    game, (a,) = table(HUMAN, BOT)
    view = game.play(a, moves((8, 2), (6, 1), since=0))
    assert view.to_act == 0 and view.phase == Phase.ROLL
    assert [(s.seat, s.events[0].kind) for s in view.steps[-3:]] == [
        (0, "move"),
        (1, "roll"),
        (1, "move"),
    ]
    # Arriving again: what the bot did since, from the table before it.
    again = game.view(a)
    assert [s.seat for s in again.steps] == [1, 1] and again.base is not None
    assert again.base.seats[1].checkers == list(START)
    assert game.view(a, since=view.step).steps == []


def test_a_bot_that_fails_still_moves(monkeypatch):
    def broken(*_):
        raise RuntimeError("no idea")

    monkeypatch.setattr("app.games.backgammon.session.choose_moves", broken)
    monkeypatch.setattr("app.games.backgammon.session.wants_double", broken)
    monkeypatch.setattr("app.games.backgammon.session.takes", broken)
    game, (a,) = table(HUMAN, BOT, with_cube=True)
    view = game.play(a, moves((8, 2), (6, 1)))
    assert view.to_act == 0 and view.seats[1].pips < 167
    view = game.play(a, BackgammonPlay(kind="double"))
    assert view.cube == 2 and view.cube_for == 1


def test_the_table_passes_for_whoever_can_not_move():
    """B3.7, B4.4."""
    game, (a, b) = table(HUMAN, HUMAN, dice=(2, 1, 6, 5))
    put(game, side({BAR: 1, 6: 14}), side({n: 2 for n in range(2, 7)} | {1: 1, 8: 4}))
    view = game.play(a, BackgammonPlay(kind="roll", since=game.view(a).step))
    assert [e.kind for s in view.steps for e in s.events] == ["roll", "pass"]
    assert view.to_act == 1
    # Shut out: not even a roll.
    game, (a, b) = table(HUMAN, HUMAN, dice=(1, 2, 2, 1))
    p = game.match.single_game
    p.sides = [side({BAR: 1, 6: 14}), side({n: 2 for n in range(1, 7)} | {8: 1, 7: 2})]
    p.dice = (2, 1)
    view = game.play(b, moves((8, 1), (7, 2), since=game.view(b).step))
    assert [(s.seat, s.events[0].kind) for s in view.steps] == [(1, "move"), (0, "pass")]
    assert view.to_act == 1


def test_the_next_game_waits_and_the_match_ends():
    """B6, B7."""
    game, (a, b) = table(HUMAN, HUMAN, dice=(2, 1, 6, 5, 4, 1, 6, 5), target=3)
    put(game, side({1: 1}), side({1: 14}))
    game.play(a, ROLL)
    view = game.play(a, moves((1, 6)))
    assert view.score == [1, 0] and view.last.points == 1 and view.last.win == "simple"
    assert view.can_deal and view.to_act is None and not view.finished
    assert view.deal_at - platform.now_ms() > 5000
    with pytest.raises(GameError, match="no game"):
        game.play(a, ROLL)
    assert game.tick(view.deal_at)
    view = game.view(a)
    assert view.single_game == 2 and view.last is None and view.dice == [4, 1]
    put(game, side({1: 1}), side({20: 1, 6: 14}))
    game.play(a, ROLL)
    view = game.play(a, moves((1, 6)))
    assert view.score == [4, 0] and view.finished and view.winner == 0
    assert [e.kind for e in view.events[-2:]] == ["fin", "result"]
    with pytest.raises(GameError, match="over"):
        game.play(b, ROLL)


def test_the_wait_counts_the_bots_moves_still_to_be_shown():
    game, (a,) = table(HUMAN, BOT, target=5)
    put(game, side({6: 3}), side({1: 1}))
    game.match.single_game.dice, game.match.single_game.phase = (2, 1), Phase.MOVE
    view = game.play(a, moves((6, 2), (6, 1)))
    assert view.score == [0, 1]
    assert view.deal_at - platform.now_ms() > 11_000


def test_the_cube_goes_around():
    """B8."""
    game, (a, b) = table(HUMAN, HUMAN, with_cube=True)
    put(game, START, START)
    assert game.view(b).can_double and game.view(a).cube == 1
    view = game.play(a, BackgammonPlay(kind="double"))
    assert (view.to_act, view.phase, view.events[-1].value) == (1, Phase.ANSWER, 2)
    view = game.play(b, BackgammonPlay(kind="accept"))
    assert (view.to_act, view.cube, view.cube_for, view.can_double) == (0, 2, 1, False)
    game, (a, b) = table(HUMAN, HUMAN, with_cube=True)
    put(game, START, START)
    game.play(a, BackgammonPlay(kind="double"))
    view = game.play(b, BackgammonPlay(kind="reject"))
    assert view.score == [1, 0] and view.last.win == "rejection"


def test_the_hints_play_a_whole_match(monkeypatch):
    monkeypatch.setattr("app.backgammon.bots.CANDIDATES", 1)  # a hint found sooner, good or not
    game, (a, b) = table(HUMAN, HUMAN, assisted=True, with_cube=True, target=1)
    view = game.view(a)
    assert game.view(b).hint is None and game.view().hint is None
    while not view.finished:
        token = (a, b)[view.to_act]
        hint = game.view(token).hint
        assert hint == game.view(token).hint
        view = game.play(token, BackgammonPlay(kind=hint.kind, moves=hint.moves))
    assert view.winner in (0, 1) and view.hint is None


def test_a_stored_match_is_small_and_goes_on():
    game, (a,) = table(HUMAN, BOT, assisted=True)
    for _ in range(30):
        view = game.view(a)
        if view.finished or view.to_act is None:
            break
        game.play(a, BackgammonPlay(kind=view.hint.kind, moves=view.hint.moves))
    data = pickle.dumps(game)
    assert len(data) < 40_000
    again = pickle.loads(data)  # noqa: S301 (our own)
    assert again.view(a).seats == game.view(a).seats
    assert "to go" in again.describe() and "score" in again.describe()
    assert game.next_step - game.deal_step == 24


def test_bad_tables_are_refused():
    body = BackgammonCreate(seats=[HUMAN, HUMAN])
    with pytest.raises(GameError, match="seats"):
        BackgammonSession("g", config(body), seats(body)[:1])
    odd = seats(BackgammonCreate(seats=[HUMAN, BOT]))
    odd[1].bot = "easy?"
    with pytest.raises(GameError, match="level"):
        BackgammonSession("g", config(body), odd)
