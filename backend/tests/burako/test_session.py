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


def table(fmt="heads_up", humans=1, seed=1, target=1500, **options):
    config = Config(BurakoFormat(fmt), target)
    sitting = [
        Seat("human", f"P{i}", "rock")
        if i < humans
        else Seat("bot", f"B{i}", "shadow", BurakoLevel.NORMAL)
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
    """Seat 0 to put tiles down, with a meld on the table."""
    hand = game.match.hand
    hand.hands[0], hand.to_act, hand.phase = ts(mine), 0, Phase.PLAY
    hand.melds[0], hand.bought[0], hand.drawn = [Meld(ts(down))], bought, []
    return hand


def test_a_match_against_bots_with_the_hints(clock, monkeypatch):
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
        assert view.last_hand is not None and view.phase == Phase.OVER
        assert view.my_tiles == view.last_hand.left[0] and view.hint is None
    assert view.winner is not None and max(view.score) >= 1500
    assert view.events[-1].kind == "result" and view.events[-1].points == view.score
    assert game.deal_at is None


def test_nobody_sees_anothers_tiles(clock):
    game, tokens = table("pairs", humans=4)
    deal(game, clock)
    game.match.hand.to_act = 1
    game.match.hand.pile = ts("9m 3r")
    spectator = game.view()
    assert spectator.my_tiles == [] and spectator.stock == 40
    assert [t.number for t in spectator.pile] == [9, 3]  # the pile is in sight
    assert len(game.view(tokens[0]).my_tiles) == 11
    seen = game.view(tokens[1]).step
    play(game, tokens[1], "draw")
    mine = game.view(tokens[1], since=seen).steps[0]
    assert len(mine.view.drawn) == 1 and len(mine.view.my_tiles) == 12
    for token in (tokens[0], None):
        step = game.view(token, since=seen).steps[0]
        assert step.view.drawn == [] and step.view.seats[1].tiles == 12
        assert [(e.kind, e.card, e.cards) for e in step.events] == [("draw", None, None)]


def test_what_the_view_says_of_a_turn(clock):
    game, tokens = table(humans=2)
    deal(game, clock)
    first = game.match.hand.to_act
    view = play(game, tokens[first], "draw")
    assert view.can_swap and not game.view(tokens[1 - first]).can_swap
    view = play(game, tokens[first], "swap")
    assert not view.can_swap and len(view.pile) == 1 and len(view.drawn) == 1
    view = play(game, tokens[first], "discard", tile=tile(view.my_tiles[0]))
    assert len(view.pile) == 2 and view.to_act == 1 - first
    game.match.hand.pile = ts("9m")
    view = play(game, tokens[1 - first], "take")
    assert (view.barred.number, view.barred.suit) == (9, "yellow")
    set_turn(game, "10r 4n 6m", "3r 4r 5r * 7r 8r 9r")
    view = game.view(tokens[0])
    meld = view.sides[0].melds[0]
    assert (meld.kind, meld.wild, meld.number) == ("run", 3, 3)
    assert (
        meld.canasta
        and not meld.pure
        and (meld.tiles[3].number, meld.tiles[3].suit)
        == (
            0,
            "joker",
        )
    )
    assert (view.sides[0].canastas, view.sides[0].pot) == (1, True)
    ten = [{"meld": 0, "tiles": [{"number": 10, "suit": "red"}]}]
    view = play(game, tokens[0], "lay", lays=ten)
    assert len(view.sides[0].melds[0].tiles) == 8
    assert (view.events[-1].kind, view.events[-1].meld) == ("lay", 0)


def test_closing_counts_the_hand(clock):
    game, tokens = table(humans=2)
    deal(game, clock)
    hand = set_turn(game, "9a")
    hand.hands[1] = ts("1r 4m")
    view = play(game, tokens[0], "discard", tile={"number": 9, "suit": "blue"})
    result = view.last_hand
    assert result.closer == 0 and not result.void
    ours, theirs = result.counts
    assert (ours.tiles, ours.canastas, ours.close, ours.pot, ours.left) == (45, 200, 100, 0, 0)
    assert (theirs.pot, theirs.left, theirs.points) == (-100, 20, -120)
    assert view.score == [345, -120] and [len(x) for x in result.left] == [0, 2]
    assert view.can_deal and view.deal_at is not None


def test_bad_moves_are_refused(clock):
    game, tokens = table(humans=2)
    with pytest.raises(GameError, match="no hand"):
        play(game, tokens[0], "draw")
    deal(game, clock)
    game.match.hand.to_act = 0
    with pytest.raises(GameError, match="not your turn"):
        play(game, tokens[1], "draw")
    with pytest.raises(GameError, match="invalid tile"):
        play(game, tokens[0], "discard", tile={"number": 0, "suit": "red"})
    with pytest.raises(GameError, match="can't discard"):
        play(game, tokens[0], "discard", tile={"number": 5, "suit": "red"})


@pytest.mark.parametrize("seed", range(3))
def test_a_bot_that_fails_makes_a_simple_move(clock, monkeypatch, seed):
    def broken(*_):
        raise RuntimeError("no idea")

    monkeypatch.setattr(module, "choose", broken)
    game, (token,) = table("pairs", seed=seed)
    deal(game, clock)
    play(game, token, "draw")
    view = play(game, token, "discard", tile=tile(game.view(token).my_tiles[0]))
    assert view.to_act == 0


def test_it_survives_storage_and_describes_itself(clock):
    game, (token,) = table()
    deal(game, clock)
    set_turn(game, "3n 4n")
    again = pickle.loads(pickle.dumps(game))  # noqa: S301
    assert again.view(token).my_tiles == game.view(token).my_tiles
    assert "seat 0 holds ['3 black', '4 black']" in game.describe()
    assert "score [0, 0]" in game.describe()


def test_the_seats_match_the_format():
    human, bot = {"kind": "human"}, {"kind": "bot"}
    with pytest.raises(GameError):
        seats(BurakoCreate(format="pairs", seats=[human, bot]))
    two = [human, {**bot, "level": "hard", "marker": "shield"}]
    made = seats(BurakoCreate(format="heads_up", seats=two))
    assert made[0].name == "Jugador 1" and made[1].bot == BurakoLevel.HARD
    assert made[1].name and made[1].marker == "shield"
    with pytest.raises(GameError):
        BurakoSession("g", Config(), made)
    made[1].bot = "?"
    with pytest.raises(GameError):
        BurakoSession("g", Config(BurakoFormat.HEADS_UP), made)


def test_the_deal_waits_for_the_moves_still_to_be_shown(clock):
    """The bots can end a hand after a person's last move: the count is on screen for the
    whole wait, not covered by the moves that led to it."""
    waits = set()
    for seed in range(8):
        game, (token,) = table("pairs", seed=seed, target=3000)
        deal(game, clock)
        game.speed = "normal"
        while (view := game.view(token)).to_act is not None:
            last = view.step
            if view.phase == Phase.PLAY:
                play(game, token, "discard", tile=tile(view.drawn[0]))
            else:
                play(game, token, "draw")
        after = [s for s in game.steps if s.index > last + 1]
        shown = sum(
            next((ms for k, ms in SHOW_MS.items() if k in {e.kind for e in s.events}), 0)
            for s in after
        )
        assert game.deal_at == clock[0] + DEAL_WAIT_MS["normal"] + SHOW_END_MS + shown
        waits.add(shown)
    assert max(waits) > 2000
