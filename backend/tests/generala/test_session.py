"""Generala at the table (`app/games/generala/session.py`): seats, rolls, what everyone sees,
hints and the steps. Rules cited as (G3.2) are in docs/reglamento-generala.md."""

import pickle
import random

import pytest

from app.games import platform
from app.games.generala.schemas import GeneralaCreate, GeneralaPlay, GeneralaSeatSetup
from app.games.generala.session import GeneralaSession, config, seats
from app.games.platform import GameError
from app.generala.bots import GeneralaLevel
from app.generala.sheet import Box
from tests.generala.test_game import Loaded

HUMAN = GeneralaSeatSetup(kind="human")
BOT = GeneralaSeatSetup(kind="bot", level=GeneralaLevel.FACIL)
ROLL = GeneralaPlay(kind="tirar")


def table(*setups, dice=(), first=0, **options):
    """A table with everyone seated and the partida started by `first`."""
    body = GeneralaCreate(seats=list(setups), **options)
    game = GeneralaSession("g", config(body), seats(body), Loaded(*dice), assisted=body.assisted)
    tokens = [game.join(i, f"P{i}") for i, s in enumerate(setups) if s.kind == "human"]
    p, deal = game.partida, game.partida.deal

    def rigged() -> None:
        deal()
        p.to_act = first

    p.deal = rigged
    assert game.tick(platform.now_ms())
    del p.deal
    return game, tokens


def write(box, since=None):
    return GeneralaPlay(kind="anotar", box=box, since=since)


def test_a_turn_as_everyone_sees_it():
    game, (a, b) = table(HUMAN, HUMAN, dice=(6, 6, 1, 2, 3, 6, 6, 4))
    view = game.play(a, ROLL)
    assert view.dice == [6, 6, 1, 2, 3] and (view.rolls, view.rolls_left) == (1, 2)
    view = game.play(a, GeneralaPlay(kind="tirar", keep=[0, 1], since=view.step))
    assert view.dice == [6, 6, 6, 6, 4] and view.kept == [0, 1]
    assert view.worth[Box.POKER] == 40 and view.worth[Box.SEIS] == 24
    (step,) = view.steps
    (event,) = step.events
    assert (event.kind, event.dice, event.kept) == ("tirar", view.dice, [0, 1])
    assert event.seed is not None and 0 <= event.seed < 1 << 16
    # The same throw for everyone who watches: the same numbers and the same tumble.
    seen = game.view(b, since=step.index - 1)
    assert seen.steps[0].events == step.events and seen.worth == view.worth
    view = game.play(a, write(Box.POKER))
    assert view.score == [40, 0] and view.seats[0].sheet == {Box.POKER: 40}
    assert view.to_act == 1 and view.dice == [] and view.worth == {}
    assert view.events[-1].points == [40] and view.events[-1].box == Box.POKER


def test_a_refused_move_changes_nothing():
    game, (a, b) = table(HUMAN, HUMAN, dice=(1, 2, 3, 4, 6))
    game.play(a, ROLL)
    before = game.version
    for token, move, error in [
        (b, ROLL, "not your turn"),
        (a, GeneralaPlay(kind="tirar", keep=[0, 1, 2, 3, 4]), "leave a die"),
        (a, GeneralaPlay(kind="anotar"), "which box"),
    ]:
        with pytest.raises(GameError, match=error):
            game.play(token, move)
    assert game.version == before and game.view(a).dice == [1, 2, 3, 4, 6]


def test_bots_play_until_a_person_is_next():
    game, (a,) = table(BOT, HUMAN, BOT, first=2)
    view = game.view(a)
    assert view.to_act == 1 and view.turn == 2
    # Arriving: the start and the moves the viewer missed, from the table before them.
    assert view.steps[0].seat is None and {s.seat for s in view.steps[1:]} == {2, 0}
    assert view.base is not None and view.base.turn == 0
    view = game.play(a, ROLL)
    after = game.play(a, write(Box.UNO, since=view.step))
    assert [s.seat for s in after.steps][:2] == [1, 2] and after.to_act == 1
    assert game.view(a, since=after.step).steps == []


def test_a_bot_that_fails_still_moves(monkeypatch):
    def broken(*_):
        raise RuntimeError("no idea")

    monkeypatch.setattr("app.games.generala.session.choose", broken)
    game, (a,) = table(HUMAN, BOT)
    game.play(a, ROLL)
    view = game.play(a, write(Box.UNO))
    assert view.to_act == 0 and Box.UNO in view.seats[1].sheet


@pytest.mark.parametrize("doble", [True, False])
def test_the_hints_play_a_whole_partida(doble):
    game, (a, b) = table(HUMAN, HUMAN, doble=doble, assisted=True)
    view = game.view(a)
    while not view.finished:
        token, other = (a, b) if view.to_act == 0 else (b, a)
        assert game.view(token).hint is None  # nothing to say before the first roll
        view = game.play(token, ROLL)
        while view.hint is not None and view.hint.box is None:
            assert game.view(other).hint is None and game.view().hint is None
            view = game.play(token, GeneralaPlay(kind="tirar", keep=view.hint.keep))
        if view.hint is not None:
            view = game.play(token, write(view.hint.box))
    assert view.winners and view.worth == {} and view.rolls_left == 0
    assert view.events[-1].kind == "resultado" and view.events[-1].points == view.score


def test_a_generala_servida_ends_it():
    """G5.2."""
    game, (a, b) = table(HUMAN, HUMAN, dice=(3, 3, 3, 3, 3))
    view = game.play(a, ROLL)
    assert view.finished and view.servida == 0 and view.winners == [0] and view.to_act is None
    assert view.dice == [3] * 5
    with pytest.raises(GameError, match="over"):
        game.play(b, ROLL)


def test_enough_steps_are_kept_for_a_whole_round():
    game, (a, b) = table(HUMAN, HUMAN)
    for turn in range(8):
        game.play((a, b)[turn % 2], ROLL)
        game.play((a, b)[turn % 2], write(game.partida.config.boxes[turn // 2]))
    assert game.next_step == 18
    assert game.deal_step == 10 and game.previous_deal_step == 2


def test_a_stored_partida_is_small_and_goes_on():
    game, (a,) = table(HUMAN, BOT, assisted=True, dice=(1, 2, 3, 4, 6))
    game.play(a, ROLL)
    data = pickle.dumps(game)
    assert len(data) < 20_000
    again = pickle.loads(data)  # noqa: S301 (our own)
    assert again.view(a).dice == game.view(a).dice
    assert "roll 1: [1, 2, 3, 4, 6]" in again.describe()
    again.play(a, write(Box.ESCALERA))


def test_bad_tables_are_refused():
    body = GeneralaCreate(seats=[HUMAN, HUMAN])
    with pytest.raises(GameError, match="seats"):
        GeneralaSession("g", config(body), seats(body)[:1], random.Random(1))
    odd = seats(GeneralaCreate(seats=[HUMAN, BOT]))
    odd[1].bot = "facil?"
    with pytest.raises(GameError, match="level"):
        GeneralaSession("g", config(body), odd)
