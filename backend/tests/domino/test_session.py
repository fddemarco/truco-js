"""Dominó at the table (app/games/domino/session.py)."""

import pickle
import random

import pytest

from app.domino.bots import DominoLevel
from app.domino.game import Config, DominoFormat
from app.games import platform
from app.games.domino import session as module
from app.games.domino.schemas import DominoCreate, DominoPlay
from app.games.domino.session import DEAL_WAIT_MS, SHOW_END_MS, SHOW_MS, DominoSession, seats
from app.games.platform import GameError, Seat
from tests.domino.test_game import tiles

NOW = 2_000_000_000_000


@pytest.fixture(autouse=True)
def clock(monkeypatch):
    now = [NOW]
    monkeypatch.setattr(platform, "now_ms", lambda: now[0])
    return now


def table(fmt="mano_a_mano", humans=1, seed=1, **options):
    config = Config(DominoFormat(fmt))
    sitting = [
        Seat("human", f"P{i}", "roca")
        if i < humans
        else Seat("bot", f"B{i}", "sombra", DominoLevel.NORMAL)
        for i in range(config.players)
    ]
    game = DominoSession("g", config, sitting, random.Random(seed), "instant", **options)
    tokens = [game.join(i, f"P{i}") for i in range(humans)]
    return game, tokens


def deal(game, clock):
    clock[0] = game.deal_at
    assert game.tick(clock[0])


def body(move, since=None):
    return DominoPlay(kind=move.kind, tile=move.tile, side=move.side or "derecha", since=since)


def test_a_partida_against_bots_to_the_end(clock):
    game, (token,) = table("parejas", assisted=True)
    while not game.finished:
        deal(game, clock)
        while (view := game.view(token)).to_act is not None:
            assert view.to_act == 0 and view.hint in view.moves
            game.play(token, body(view.hint))
        assert view.last_hand is not None and view.my_tiles == view.last_hand.left[0]
    assert view.winner is not None and max(view.score) >= 100
    assert view.events[-1].kind == "resultado" and view.events[-1].points == view.score
    assert game.deal_at is None


def test_nobody_sees_anothers_tiles(clock):
    game, tokens = table("tres", humans=2)
    deal(game, clock)
    game.partida.hand.to_act = 1
    spectator = game.view()
    assert spectator.my_tiles == [] and spectator.moves == [] and spectator.salida is not None
    assert game.view(tokens[0]).moves == [] and game.view(tokens[1]).moves
    mine = game.view(tokens[0]).my_tiles
    shown = game.view(tokens[1]).model_dump_json()
    assert all(f'{{"a":{t.a},"b":{t.b}}}' not in shown for t in mine)


def test_a_draw_is_private_and_a_forced_pass_is_the_tables(clock):
    game, tokens = table(humans=2)
    deal(game, clock)
    h = game.partida.hand
    h.salida, h.line = None, [(6, 6)]
    h.hands, h.pozo, h.to_act = [tiles("55 22"), tiles("61 32 10")], tiles("00 40 54"), 0
    since = game.view(tokens[1]).step
    view = game.play(tokens[0], DominoPlay(kind="robar"))
    # It drew the last it could, still has no six, and the table passed for it.
    assert view.to_act == 1 and view.drawable == 0 and view.pozo == 2
    assert view.seats[0].lacks == [6] and len(view.my_tiles) == 3
    seen = game.view(tokens[1], since=since)
    assert [[e.kind for e in s.events] for s in seen.steps] == [["robar"], ["pasar"]]
    assert all(e.tile is None for s in seen.steps for e in s.events)


def test_the_salida_has_no_sides_and_bad_moves_are_refused(clock):
    game, tokens = table(humans=2)
    with pytest.raises(GameError):
        game.play(tokens[0], DominoPlay(kind="robar"))
    deal(game, clock)
    opener = game.partida.hand.opener
    salida = game.view().salida
    with pytest.raises(GameError, match="needs the tile"):
        game.play(tokens[opener], DominoPlay(kind="jugar"))
    with pytest.raises(GameError, match="tile to play"):
        game.play(tokens[opener], DominoPlay(kind="robar"))
    view = game.play(tokens[opener], DominoPlay(kind="jugar", tile=salida, side="izquierda"))
    assert view.line == [salida] and view.salida is None


def test_a_bot_that_fails_plays_its_first_legal_move(clock, monkeypatch):
    def broken(*_):
        raise RuntimeError("no idea")

    monkeypatch.setattr(module, "choose", broken)
    game, (token,) = table()
    deal(game, clock)
    game.partida.hand.finished or game.play(token, body(game.view(token).moves[0]))
    assert game.view(token).line


def test_it_survives_storage_and_describes_itself(clock):
    game, (token,) = table()
    deal(game, clock)
    again = pickle.loads(pickle.dumps(game))  # noqa: S301
    assert again.view(token).my_tiles == game.view(token).my_tiles
    assert "seat 0 holds" in game.describe() and "score [0, 0]" in game.describe()


def test_the_seats_match_the_format():
    human, bot = {"kind": "human"}, {"kind": "bot"}
    with pytest.raises(GameError):
        seats(DominoCreate(format="tres", seats=[human, bot]))
    made = seats(DominoCreate(seats=[human, {**bot, "level": "dificil", "marker": "escudo"}]))
    assert made[0].name == "Jugador 1" and made[1].bot == DominoLevel.DIFICIL
    assert made[1].name and made[1].marker == "escudo"
    with pytest.raises(GameError):
        DominoSession("g", Config(DominoFormat.TRES), made)
    made[1].bot = "?"
    with pytest.raises(GameError):
        DominoSession("g", Config(), made)


def test_the_deal_waits_for_the_moves_still_to_be_shown(clock):
    """The bots can play out a hand after a person's last move, passes included: the points
    are on screen for the whole wait, not covered by the moves that led to them."""
    longest = 0
    for seed in range(12):
        game, (token,) = table("parejas", seed=seed)
        deal(game, clock)
        game.speed = "normal"
        while (view := game.view(token)).to_act is not None:
            last = view.step
            game.play(token, body(view.moves[0]))
        after = [s for s in game.steps if s.index > last + 1]
        shown = SHOW_END_MS + sum(SHOW_MS[s.events[0].kind] for s in after)
        assert game.deal_at == clock[0] + DEAL_WAIT_MS["normal"] + shown
        longest = max(longest, shown)
    assert longest > DEAL_WAIT_MS["normal"]
