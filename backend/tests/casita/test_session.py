"""Casita robada at the table (app/games/casita/session.py)."""

import pickle
import random

import pytest

from app.casita.bots import CasitaLevel
from app.casita.game import Config
from app.games import platform
from app.games.casita import session as module
from app.games.casita.schemas import CasitaCreate, CasitaPlay
from app.games.casita.session import DEAL_WAIT_MS, SHOW_MS, CasitaSession, seats
from app.games.platform import GameError, Seat
from tests.casita.test_game import card, cards

NOW = 2_000_000_000_000


@pytest.fixture(autouse=True)
def clock(monkeypatch):
    now = [NOW]
    monkeypatch.setattr(platform, "now_ms", lambda: now[0])
    return now


def table(players=2, humans=1, seed=1, target=1, **options):
    sitting = [
        Seat("human", f"P{i}", "roca")
        if i < humans
        else Seat("bot", f"B{i}", "sombra", CasitaLevel.NORMAL)
        for i in range(players)
    ]
    config = Config(players, target)
    game = CasitaSession("g", config, sitting, random.Random(seed), "instant", **options)
    return game, [game.join(i, f"P{i}") for i in range(humans)]


def deal(game, clock):
    clock[0] = game.deal_at
    assert game.tick(clock[0])


def body(move, since=None):
    return CasitaPlay(**move.model_dump(exclude={"card"}), card=_card(move.card), since=since)


def _card(c):
    return {"number": c.number, "suit": str(c.suit)}


def test_a_partida_against_bots_to_the_end(clock):
    game, (token,) = table(3, assisted=True, target=2)
    while not game.finished:
        deal(game, clock)
        while (view := game.view(token)).to_act is not None:
            assert view.to_act == 0 and view.hint in view.moves
            game.play(token, body(view.hint))
        assert view.last_hand is not None
        assert view.last_hand.cards == [s.casita for s in view.seats]
    assert view.score[view.winner] == 2 and view.events[-1].kind == "resultado"
    assert game.deal_at is None


def test_a_hint_is_worked_out_once_a_turn(clock, monkeypatch):
    calls = []
    real = module.choose
    monkeypatch.setattr(module, "choose", lambda *a: calls.append(a[2]) or real(*a))
    game, tokens = table(humans=2, assisted=True)
    deal(game, clock)
    game.partida.hand.to_act = 0
    game._hint = None
    calls.clear()
    assert game.view(tokens[0]).hint == game.view(tokens[0]).hint
    assert game.view(tokens[1]).hint is None and game.view().hint is None
    assert calls == [CasitaLevel.DIFICIL]


def test_nobody_sees_anothers_cards(clock):
    game, tokens = table(3, humans=2)
    deal(game, clock)
    game.partida.hand.to_act = 1
    spectator = game.view()
    assert spectator.my_cards == [] and spectator.moves == [] and len(spectator.table) == 4
    assert game.view(tokens[0]).moves == [] and game.view(tokens[1]).moves
    shown = game.view(tokens[1]).model_dump_json()
    for c in game.view(tokens[0]).my_cards:
        assert f'"number":{c.number},"suit":"{c.suit}"' not in shown


def test_a_robbery_seen_from_across_the_table(clock):
    game, tokens = table(humans=2)
    deal(game, clock)
    h = game.partida.hand
    h.hands, h.table, h.to_act = [cards("12o 1c"), cards("5c 4c")], cards("2b"), 0
    h.casitas = [[], cards("3o 3c 12e 12b")]
    seen = game.view(tokens[1])
    assert seen.seats[1].casita == 4 and seen.seats[1].top.number == 12
    assert seen.seats[0].top is None
    move = {"kind": "robar", "card": {"number": 12, "suit": "oro"}, "target": 1}
    view = game.play(tokens[0], CasitaPlay(**move))
    assert [(s.casita, s.cards) for s in view.seats] == [(5, 1), (0, 2)]
    (step,) = game.view(tokens[1], since=seen.step).steps
    (event,) = step.events
    assert (event.kind, event.seat, event.target, event.number) == ("robar", 0, 1, 4)


def test_bad_moves_are_refused(clock):
    game, tokens = table(humans=2)
    tirar = CasitaPlay(kind="tirar", card={"number": 1, "suit": "oro"})
    with pytest.raises(GameError):
        game.play(tokens[0], tirar)
    deal(game, clock)
    game.partida.hand.to_act = 0
    game.partida.hand.hands[0] = [card("2o")]
    with pytest.raises(GameError, match="don't have"):
        game.play(tokens[0], tirar)
    with pytest.raises(GameError, match="no such card"):
        game.play(tokens[0], CasitaPlay(kind="tirar", card={"number": 8, "suit": "oro"}))
    with pytest.raises(GameError, match="not your turn"):
        game.play(tokens[1], tirar)


def test_a_bot_that_fails_plays_its_first_legal_move(clock, monkeypatch):
    def broken(*_):
        raise RuntimeError("no idea")

    monkeypatch.setattr(module, "choose", broken)
    game, (token,) = table()
    deal(game, clock)
    game.play(token, body(game.view(token).moves[0]))
    assert game.view(token).to_act == 0


def test_it_survives_storage_and_describes_itself(clock):
    game, (token,) = table()
    deal(game, clock)
    again = pickle.loads(pickle.dumps(game))  # noqa: S301
    assert again.view(token).my_cards == game.view(token).my_cards
    assert "seat 0 holds" in game.describe() and "score [0, 0]" in game.describe()


def test_the_seats_match_the_players():
    human, bot = {"kind": "human"}, {"kind": "bot"}
    made = seats(CasitaCreate(seats=[human, {**bot, "level": "dificil", "marker": "escudo"}]))
    assert made[0].name == "Jugador 1" and made[1].bot == CasitaLevel.DIFICIL
    assert made[1].name and made[1].marker == "escudo"
    with pytest.raises(GameError):
        CasitaSession("g", Config(3), made)
    made[1].bot = "?"
    with pytest.raises(GameError):
        CasitaSession("g", Config(2), made)


def test_the_deal_waits_for_the_moves_still_to_be_shown(clock):
    """The bots play their last cards in the request of the person's last one."""
    waits = set()
    for seed in range(12):
        game, (token,) = table(4, seed=seed, target=3)
        deal(game, clock)
        game.speed = "normal"
        while (view := game.view(token)).to_act is not None:
            last = view.step
            game.play(token, body(view.moves[0]))
        shown = game.steps[-1].index - last
        assert game.deal_at == clock[0] + DEAL_WAIT_MS["normal"] + shown * SHOW_MS
        waits.add(shown)
    assert waits == {1, 2, 3, 4}
