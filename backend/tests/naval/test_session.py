"""Batalla naval at the table (`app/games/naval/session.py`): seats, what each one may see,
hints and the steps. Rules cited as (N5.5) are in docs/reglamento-batalla-naval.md."""

import json
import pickle

import pytest

from app.games import platform
from app.games.naval.schemas import NavalCreate, NavalPlay, NavalSeatSetup, NavalView
from app.games.naval.session import NavalSession, config, seats, ship_model
from app.games.platform import GameError
from app.naval.board import draw_fleet
from app.naval.bots import NavalLevel
from tests.naval.test_game import ROWS, cell, cells

HUMAN = NavalSeatSetup(kind="human")
BOT = NavalSeatSetup(kind="bot", level=NavalLevel.FACIL)
PLACE = NavalPlay(kind="colocar", ships=[ship_model(s) for s in ROWS])


def fire(names, since=None):
    return NavalPlay(kind="tirar", cells=cells(names), since=since)


def table(*setups, placed=True, first=0, **options):
    """A table with everyone seated; with `placed`, the people's ships too, and `first` to
    shoot."""
    body = NavalCreate(seats=list(setups), **options)
    game = NavalSession("g", config(body), seats(body), assisted=body.assisted)
    tokens = [game.join(i, f"P{i}") for i, s in enumerate(setups) if s.kind == "human"]
    assert game.tick(platform.now_ms())
    if placed:
        for i in game.partida.placing:
            game.partida.place(i, ROWS)
            game._moved(i)
        game.partida.to_act = first
    return game, tokens


def ships_told(view: NavalView | None) -> list[int]:
    """The seats whose ships a view shows, in itself or in anything it carries."""
    if view is None:
        return []
    inside = [view, *(s.view for s in view.steps), *([view.base] if view.base else [])]
    return sorted({s.seat for v in inside for s in v.seats if s.ships is not None})


def test_both_place_at_the_same_time():
    """N2.5: each sees their own turn until their ships are placed."""
    game, (a, b) = table(HUMAN, HUMAN, placed=False)
    assert [game.view(t).to_act for t in (a, b, None)] == [0, 1, 0]
    view = game.play(b, PLACE)
    assert view.placing and view.to_act == 0 and [s.ready for s in view.seats] == [False, True]
    assert view.volley == 0
    view = game.play(a, PLACE)
    assert not view.placing and view.volley == 1
    assert view.events[-1].kind == "empieza" and view.events[-1].seat == view.to_act


def test_nobody_is_told_where_the_rivals_ships_are():
    """N5.5: neither the rival nor a spectator, in the view, its steps or its events."""
    game, (a, b) = table(HUMAN, HUMAN)
    game.play(a, fire("A1"))
    game.play(a, fire("I1"))
    game.play(a, fire("I2"))
    for since in (None, 0):
        assert ships_told(game.view(a, since=since)) == [0]
        assert ships_told(game.view(b, since=since)) == [1]
        assert ships_told(game.view(since=since)) == []
    view = game.view(a)
    rival = view.seats[1]
    assert rival.hits == cells("A1 I1 I2") and rival.water == []
    assert [s.cell for s in rival.sunk] == [cell("I1")]
    assert set(rival.clear) == set(cells("H1 H2 H3 I3 J1 J2 J3"))
    assert view.score == [1, 0]
    # What isn't sunk isn't in the answer under any name.
    sent = json.dumps(game.view(since=0).model_dump(mode="json")["seats"])
    assert "portaaviones" not in sent and "destructor" in sent


def test_a_shot_as_everyone_sees_it():
    game, (a, b) = table(HUMAN, HUMAN)
    before = game.view(a).step
    view = game.play(a, fire("B7", since=before))
    (step,) = view.steps
    (event,) = step.events
    assert (event.kind, event.seat) == ("tirar", 0)
    assert [(s.cell, s.result, s.ship) for s in event.shots] == [(cell("B7"), "agua", None)]
    assert view.seats[1].water == [cell("B7")] and view.to_act == 1 and view.turn == 1
    assert game.view(b, since=before).steps[0].events == step.events


def test_a_refused_move_changes_nothing():
    game, (a, b) = table(HUMAN, HUMAN)
    before = game.version
    for token, move, error in [
        (b, fire("A1"), "not your turn"),
        (a, fire("A1 A2"), "1 different"),
        (a, PLACE, "placed already"),
    ]:
        with pytest.raises(GameError, match=error):
            game.play(token, move)
    assert game.version == before


def test_a_bot_places_at_once_and_shoots_back():
    game, (a,) = table(HUMAN, BOT, placed=False, tiros="uno")
    assert [s.ready for s in game.view(a).seats] == [False, True]
    view = game.play(a, PLACE)
    assert view.to_act == 0
    turn = view.turn
    view = game.play(a, fire("E5", since=view.step))
    assert view.turn == turn + 2 and view.to_act == 0
    assert [s.seat for s in view.steps] == [0, 1]
    # Coming back: the bot's move since the viewer's last one, from the table before it.
    back = game.view(a)
    assert [s.seat for s in back.steps] == [1]
    assert back.base is not None and back.base.turn == turn + 1


def test_a_bot_that_fails_still_shoots(monkeypatch):
    def broken(*_):
        raise RuntimeError("no idea")

    game, (a,) = table(HUMAN, BOT, tiros="uno")
    monkeypatch.setattr("app.games.naval.session.choose", broken)
    view = game.play(a, fire("E5"))
    assert view.to_act == 0 and len(view.seats[0].hits + view.seats[0].water) == 1


@pytest.mark.parametrize("options", [{"tiros": "salva"}, {"fleet": "cuaderno"}, {}])
def test_the_hints_play_a_whole_partida(options):
    game, (a, b) = table(HUMAN, HUMAN, placed=False, assisted=True, **options)
    for token in (a, b):
        c = game.partida.config
        ships = [ship_model(s) for s in draw_fleet(c.fleet, c.touching, game.rng)]
        game.play(token, NavalPlay(kind="colocar", ships=ships))
    view = game.view(a)
    while not view.finished:
        token, other = (a, b) if view.to_act == 0 else (b, a)
        hint = game.view(token).hint
        assert len(hint) == view.volley and game.view(token).hint == hint
        assert game.view(other).hint == [] and game.view().hint == []
        view = game.play(token, NavalPlay(kind="tirar", cells=hint))
    assert view.winners and view.to_act is None and view.hint == []
    assert view.events[-1].kind == "resultado"
    # N6.3: now both fleets are there for everyone.
    assert all(s.ships for s in game.view().seats)


def test_giving_up_shows_the_fleets_too():
    game, (a, b) = table(HUMAN, HUMAN)
    view = game.forfeit(a)
    assert view.finished and all(s.ships for s in view.seats)


def test_a_stored_partida_goes_on_and_keeps_few_steps():
    game, (a, b) = table(HUMAN, HUMAN, tiros="uno", touching=True)
    for i in range(20):
        game.play(a, NavalPlay(kind="tirar", cells=[i]))
        game.play(b, NavalPlay(kind="tirar", cells=[i]))
    data = pickle.dumps(game)
    assert len(data) < 30_000
    again = pickle.loads(data)  # noqa: S301 (our own)
    assert again.deal_step == again.next_step - 24
    assert "turn 40" in again.describe() and "portaaviones" in again.describe()
    assert again.play(a, fire("J10")).to_act == 1


def test_bad_tables_are_refused():
    body = NavalCreate(seats=[HUMAN, HUMAN])
    with pytest.raises(GameError, match="seats"):
        NavalSession("g", config(body), seats(body)[:1])
    odd = seats(NavalCreate(seats=[HUMAN, BOT]))
    odd[1].bot = "facil?"
    with pytest.raises(GameError, match="level"):
        NavalSession("g", config(body), odd)
