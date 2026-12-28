"""Burako at the table (app/games/burako/session.py)."""

import pickle
import random

import pytest

from app.burako.bots import BurakoLevel
from app.burako.game import BurakoFormat, Config, Phase
from app.burako.melds import Meld
from app.games import platform
from app.games.burako import session as module
from app.games.burako.schemas import BurakoCreate, BurakoPlay
from app.games.burako.session import DEAL_WAIT_MS, SHOW_END_MS, SHOW_MS, BurakoSession, seats
from app.games.platform import GameError, Seat
from tests.burako.test_game import PURE, ts

NOW = 2_000_000_000_000


@pytest.fixture(autouse=True)
def clock(monkeypatch):
    now = [NOW]
    monkeypatch.setattr(platform, "now_ms", lambda: now[0])
    return now


def table(fmt="mano_a_mano", humans=1, seed=1, target=1500, **options):
    config = Config(BurakoFormat(fmt), target)
    sitting = [
        Seat("human", f"P{i}", "roca")
        if i < humans
        else Seat("bot", f"B{i}", "sombra", BurakoLevel.NORMAL)
        for i in range(config.players)
    ]
    game = BurakoSession("g", config, sitting, random.Random(seed), "instant", **options)
    tokens = [game.join(i, f"P{i}") for i in range(humans)]
    return game, tokens


def deal(game, clock):
    clock[0] = game.deal_at
    assert game.tick(clock[0])


def play(game, token, kind, **more):
    return game.play(token, BurakoPlay(kind=kind, **more))


def tile(model):
    return model.model_dump(include={"number", "suit"})


def set_turn(game, mine, down=PURE, bought=True):
    """Seat 0 to put tiles down, with a juego on the table."""
    hand = game.partida.hand
    hand.hands[0], hand.to_act, hand.phase = ts(mine), 0, Phase.JUGAR
    hand.melds[0], hand.bought[0], hand.drawn = [Meld(ts(down))], bought, []
    return hand


def test_a_partida_against_bots_with_the_hints(clock, monkeypatch):
    monkeypatch.setattr("app.burako.bots.WORLDS", 2)  # a hint worked out sooner, good or not
    game, (token,) = table(assisted=True, seed=4)
    for _ in range(40):
        if game.finished:
            break
        deal(game, clock)
        while (view := game.view(token)).to_act is not None:
            assert view.to_act == 0 and view.hint is not None
            assert game.view(token).hint == view.hint  # the same table, the same hint
            game.play(token, BurakoPlay(**view.hint.model_dump()))
        assert view.last_hand is not None and view.phase == Phase.TERMINADA
        assert view.my_tiles == view.last_hand.left[0] and view.hint is None
    assert view.winner is not None and max(view.score) >= 1500
    assert view.events[-1].kind == "resultado" and view.events[-1].points == view.score
    assert game.deal_at is None


def test_nobody_sees_anothers_tiles(clock):
    game, tokens = table("parejas", humans=4)
    deal(game, clock)
    game.partida.hand.to_act = 1
    game.partida.hand.pozo = ts("9m 3r")
    spectator = game.view()
    assert spectator.my_tiles == [] and spectator.mazo == 40
    assert [t.number for t in spectator.pozo] == [9, 3]  # the pozo is in sight
    assert len(game.view(tokens[0]).my_tiles) == 11
    seen = game.view(tokens[1]).step
    play(game, tokens[1], "robar")
    mine = game.view(tokens[1], since=seen).steps[0]
    assert len(mine.view.drawn) == 1 and len(mine.view.my_tiles) == 12
    for token in (tokens[0], None):
        step = game.view(token, since=seen).steps[0]
        assert step.view.drawn == [] and step.view.seats[1].tiles == 12
        assert [(e.kind, e.card, e.cards) for e in step.events] == [("robar", None, None)]


def test_what_the_view_says_of_a_turn(clock):
    game, tokens = table(humans=2)
    deal(game, clock)
    first = game.partida.hand.to_act
    view = play(game, tokens[first], "robar")
    assert view.can_swap and not game.view(tokens[1 - first]).can_swap
    view = play(game, tokens[first], "cambiar")
    assert not view.can_swap and len(view.pozo) == 1 and len(view.drawn) == 1
    view = play(game, tokens[first], "tirar", tile=tile(view.my_tiles[0]))
    assert len(view.pozo) == 2 and view.to_act == 1 - first
    game.partida.hand.pozo = ts("9m")
    view = play(game, tokens[1 - first], "levantar")
    assert (view.barred.number, view.barred.suit) == (9, "amarillo")
    set_turn(game, "10r 4n 6m", "3r 4r 5r * 7r 8r 9r")
    view = game.view(tokens[0])
    meld = view.sides[0].melds[0]
    assert (meld.kind, meld.wild, meld.number) == ("escalera", 3, 3)
    assert (
        meld.canasta
        and not meld.pure
        and (meld.tiles[3].number, meld.tiles[3].suit)
        == (
            0,
            "comodin",
        )
    )
    assert (view.sides[0].canastas, view.sides[0].muerto) == (1, True)
    ten = [{"meld": 0, "tiles": [{"number": 10, "suit": "rojo"}]}]
    view = play(game, tokens[0], "bajar", lays=ten)
    assert len(view.sides[0].melds[0].tiles) == 8
    assert (view.events[-1].kind, view.events[-1].meld) == ("bajar", 0)


def test_closing_counts_the_hand(clock):
    game, tokens = table(humans=2)
    deal(game, clock)
    hand = set_turn(game, "9a")
    hand.hands[1] = ts("1r 4m")
    view = play(game, tokens[0], "tirar", tile={"number": 9, "suit": "azul"})
    result = view.last_hand
    assert result.closer == 0 and not result.void
    ours, theirs = result.counts
    assert (ours.tiles, ours.canastas, ours.close, ours.muerto, ours.left) == (45, 200, 100, 0, 0)
    assert (theirs.muerto, theirs.left, theirs.points) == (-100, 20, -120)
    assert view.score == [345, -120] and [len(x) for x in result.left] == [0, 2]
    assert view.can_deal and view.deal_at is not None


def test_bad_moves_are_refused(clock):
    game, tokens = table(humans=2)
    with pytest.raises(GameError, match="no hand"):
        play(game, tokens[0], "robar")
    deal(game, clock)
    game.partida.hand.to_act = 0
    with pytest.raises(GameError, match="not your turn"):
        play(game, tokens[1], "robar")
    with pytest.raises(GameError, match="invalid tile"):
        play(game, tokens[0], "tirar", tile={"number": 0, "suit": "rojo"})
    with pytest.raises(GameError, match="can't tirar"):
        play(game, tokens[0], "tirar", tile={"number": 5, "suit": "rojo"})


@pytest.mark.parametrize("seed", range(3))
def test_a_bot_that_fails_makes_a_simple_move(clock, monkeypatch, seed):
    def broken(*_):
        raise RuntimeError("no idea")

    monkeypatch.setattr(module, "choose", broken)
    game, (token,) = table("parejas", seed=seed)
    deal(game, clock)
    play(game, token, "robar")
    view = play(game, token, "tirar", tile=tile(game.view(token).my_tiles[0]))
    assert view.to_act == 0


def test_it_survives_storage_and_describes_itself(clock):
    game, (token,) = table()
    deal(game, clock)
    set_turn(game, "3n 4n")
    again = pickle.loads(pickle.dumps(game))  # noqa: S301
    assert again.view(token).my_tiles == game.view(token).my_tiles
    assert "seat 0 holds ['3 negro', '4 negro']" in game.describe()
    assert "score [0, 0]" in game.describe()


def test_the_seats_match_the_format():
    human, bot = {"kind": "human"}, {"kind": "bot"}
    with pytest.raises(GameError):
        seats(BurakoCreate(format="parejas", seats=[human, bot]))
    two = [human, {**bot, "level": "dificil", "marker": "escudo"}]
    made = seats(BurakoCreate(format="mano_a_mano", seats=two))
    assert made[0].name == "Jugador 1" and made[1].bot == BurakoLevel.DIFICIL
    assert made[1].name and made[1].marker == "escudo"
    with pytest.raises(GameError):
        BurakoSession("g", Config(), made)
    made[1].bot = "?"
    with pytest.raises(GameError):
        BurakoSession("g", Config(BurakoFormat.MANO_A_MANO), made)


def test_the_deal_waits_for_the_moves_still_to_be_shown(clock):
    """The bots can end a hand after a person's last move: the count is on screen for the
    whole wait, not covered by the moves that led to it."""
    waits = set()
    for seed in range(8):
        game, (token,) = table("parejas", seed=seed, target=3000)
        deal(game, clock)
        game.speed = "normal"
        while (view := game.view(token)).to_act is not None:
            last = view.step
            if view.phase == Phase.JUGAR:
                play(game, token, "tirar", tile=tile(view.drawn[0]))
            else:
                play(game, token, "robar")
        after = [s for s in game.steps if s.index > last + 1]
        shown = sum(
            next((ms for k, ms in SHOW_MS.items() if k in {e.kind for e in s.events}), 0)
            for s in after
        )
        assert game.deal_at == clock[0] + DEAL_WAIT_MS["normal"] + SHOW_END_MS + shown
        waits.add(shown)
    assert max(waits) > 2000
