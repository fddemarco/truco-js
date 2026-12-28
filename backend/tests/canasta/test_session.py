"""Canasta at the table (app/games/canasta/session.py)."""

import pickle
import random

import pytest

from app.canasta.bots import CanastaLevel
from app.canasta.game import CanastaFormat, Config, Phase
from app.canasta.melds import Meld
from app.games import platform
from app.games.canasta import session as module
from app.games.canasta.schemas import CanastaCreate, CanastaPlay
from app.games.canasta.session import DEAL_WAIT_MS, SHOW_END_MS, SHOW_MS, CanastaSession, seats
from app.games.platform import GameError, Seat
from tests.canasta.test_game import cs

NOW = 2_000_000_000_000


@pytest.fixture(autouse=True)
def clock(monkeypatch):
    now = [NOW]
    monkeypatch.setattr(platform, "now_ms", lambda: now[0])
    return now


def table(fmt="mano_a_mano", humans=1, seed=1, target=1500, **options):
    config = Config(CanastaFormat(fmt), target)
    sitting = [
        Seat("human", f"P{i}", "roca")
        if i < humans
        else Seat("bot", f"B{i}", "sombra", CanastaLevel.NORMAL)
        for i in range(config.players)
    ]
    game = CanastaSession("g", config, sitting, random.Random(seed), "instant", **options)
    tokens = [game.join(i, f"P{i}") for i in range(humans)]
    return game, tokens


def deal(game, clock):
    clock[0] = game.deal_at
    assert game.tick(clock[0])


def body(move, **more):
    """A move of a view (the hint) as the client sends it back."""
    return CanastaPlay(**move.model_dump(), **more)


def play(game, token, kind, **more):
    return game.play(token, CanastaPlay(kind=kind, **more))


def set_turn(game, mine, down="Kp Kc Kd Kt Kp Kc Kd"):
    """Seat 0 to put cards down, with a canasta on the table."""
    hand = game.partida.hand
    hand.hands[0], hand.to_act, hand.phase = cs(mine), 0, Phase.JUGAR
    hand.melds[0] = {13: Meld(13, cs(down))}
    return hand


def test_a_partida_against_bots_with_the_hints(clock, monkeypatch):
    monkeypatch.setattr("app.canasta.bots.WORLDS", 2)  # a hint worked out sooner, good or not
    game, (token,) = table("parejas", assisted=True, seed=4)
    for _ in range(30):
        if game.finished:
            break
        deal(game, clock)
        while (view := game.view(token)).to_act is not None:
            assert view.to_act == 0 and view.hint is not None
            assert game.view(token).hint == view.hint  # the same table, the same hint
            game.play(token, body(view.hint))
        assert view.last_hand is not None and view.phase == Phase.TERMINADA
        assert view.my_cards == view.last_hand.left[0] and view.hint is None
    assert view.winner is not None and max(view.score) >= 1500
    assert view.events[-1].kind == "resultado" and view.events[-1].points == view.score
    assert game.deal_at is None


def test_nobody_sees_anothers_cards(clock):
    game, tokens = table("tres", humans=3)
    deal(game, clock)
    game.partida.hand.to_act = 1
    spectator = game.view()
    assert spectator.my_cards == [] and spectator.takes == [] and spectator.mazo > 50
    view = game.view(tokens[0])
    assert len(view.my_cards) == 13 and view.drawn == []
    seen = game.view(tokens[1]).step
    play(game, tokens[1], "robar")
    mine = game.view(tokens[1], since=seen).steps[0]
    assert len(mine.view.drawn) == 2 and len(mine.view.my_cards) == 15
    for token in (tokens[0], None):
        step = game.view(token, since=seen).steps[0]
        assert step.view.drawn == [] and step.view.seats[1].cards == 15
        assert [(e.number, e.card, e.cards) for e in step.events if e.kind == "robar"] == [
            (2, None, None)
        ]


def test_what_the_view_says_of_a_turn(clock):
    game, (token, partner, *_) = table("parejas", humans=4)
    partner = game.seats[2].token
    deal(game, clock)
    set_turn(game, "Qp Qc Qd 5p")
    view = game.view(token)
    assert view.can_ask and view.answer is None
    assert [x.number for x in view.way_out.lays] == [12]
    assert view.way_out.discard.number == 5
    side = view.sides[0]
    assert (side.canastas, side.opened, side.minimum) == (1, True, 50)
    assert side.melds[0].canasta and side.melds[0].clean and view.canastas_to_cut == 1
    assert game.view(partner).way_out is None
    play(game, token, "preguntar")
    assert game.view(partner).phase == Phase.RESPONDER and game.view(partner).to_act == 2
    view = play(game, partner, "responder", yes=False)
    assert game.view(token).answer is False and game.view(token).way_out is None
    view = play(game, token, "tirar", card={"number": 5, "suit": "spade"})
    assert view.to_act == 1 and view.pozo_top.number == 5


def test_cutting_counts_the_hand(clock):
    game, tokens = table("mano_a_mano", humans=2)
    deal(game, clock)
    hand = set_turn(game, "Qt 5p")
    hand.melds[0][12] = Meld(12, cs("Qp Qc Qd * 2p Qp"))
    hand.hands[1] = cs("Ap 4c")
    hand.red_threes = [cs("3c"), []]
    view = play(game, tokens[0], "cortar")
    result = view.last_hand
    assert result.cutter == 0 and not result.hidden
    ours, theirs = result.counts
    assert (ours.cards, ours.canastas, ours.red_threes, ours.cut, ours.left) == (
        70 + 50 + 70,
        800,
        100,
        100,
        0,
    )
    assert view.score == [ours.points, theirs.points] and theirs.points == -25
    assert view.can_deal and view.deal_at is not None


def test_bad_moves_are_refused(clock):
    game, tokens = table(humans=2)
    with pytest.raises(GameError, match="no hand"):
        play(game, tokens[0], "robar")
    deal(game, clock)
    game.partida.hand.to_act = 0
    with pytest.raises(GameError, match="not your turn"):
        play(game, tokens[1], "robar")
    with pytest.raises(GameError, match="invalid joker"):
        play(game, tokens[0], "tirar", card={"number": 5, "suit": "joker"})
    with pytest.raises(GameError, match="can't tirar"):
        play(game, tokens[0], "tirar", card={"number": 5, "suit": "club"})


@pytest.mark.parametrize("seed", range(3))
def test_a_bot_that_fails_makes_a_simple_move(clock, monkeypatch, seed):
    def broken(*_):
        raise RuntimeError("no idea")

    monkeypatch.setattr(module, "choose", broken)
    game, (token,) = table("parejas", seed=seed)
    deal(game, clock)
    play(game, token, "robar")
    card = game.view(token).my_cards[0]
    view = play(game, token, "tirar", card=card.model_dump(include={"number", "suit"}))
    assert view.to_act == 0
    hand = set_turn(game, "Qp Qc Qd 5p")
    play(game, token, "preguntar")
    assert hand.result.cutter == 0  # and says yes


def test_a_bot_with_no_mazo_and_no_idea_ends_the_hand(clock):
    game, _ = table()
    deal(game, clock)
    hand = game.partida.hand
    hand.mazo, hand.phase = [], Phase.ROBAR
    assert module._simplest(hand, 1).kind == "terminar"


def test_it_survives_storage_and_describes_itself(clock):
    game, (token,) = table()
    deal(game, clock)
    again = pickle.loads(pickle.dumps(game))  # noqa: S301
    assert again.view(token).my_cards == game.view(token).my_cards
    assert "seat 0 holds" in game.describe() and "score [0, 0]" in game.describe()


def test_the_seats_match_the_format():
    human, bot = {"kind": "human"}, {"kind": "bot"}
    with pytest.raises(GameError):
        seats(CanastaCreate(format="tres", seats=[human, bot]))
    two = [human, {**bot, "level": "dificil", "marker": "escudo"}]
    made = seats(CanastaCreate(format="mano_a_mano", seats=two))
    assert made[0].name == "Jugador 1" and made[1].bot == CanastaLevel.DIFICIL
    assert made[1].name and made[1].marker == "escudo"
    with pytest.raises(GameError):
        CanastaSession("g", Config(CanastaFormat.TRES), made)
    made[1].bot = "?"
    with pytest.raises(GameError):
        CanastaSession("g", Config(CanastaFormat.MANO_A_MANO), made)


def test_the_deal_waits_for_the_moves_still_to_be_shown(clock):
    """The bots can end a hand after a person's last move: the count is on screen for the
    whole wait, not covered by the moves that led to it."""
    waits = set()
    for seed in range(12):
        game, (token,) = table("parejas", seed=seed, target=5000)
        deal(game, clock)
        game.speed = "normal"
        while (view := game.view(token)).to_act is not None:
            last = view.step
            if view.phase == Phase.JUGAR:
                card = view.my_cards[-1].model_dump(include={"number", "suit"})
                play(game, token, "tirar", card=card)
            else:
                play(game, token, "robar" if view.phase == Phase.ROBAR else "responder", yes=True)
        after = [s for s in game.steps if s.index > last + 1]
        shown = sum(
            next((ms for k, ms in SHOW_MS.items() if k in {e.kind for e in s.events}), 0)
            for s in after
        )
        assert game.deal_at == clock[0] + DEAL_WAIT_MS["normal"] + SHOW_END_MS + shown
        waits.add(shown)
    assert max(waits) > 2000
