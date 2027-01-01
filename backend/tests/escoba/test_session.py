"""Escoba at the table (`app/games/escoba/session.py`): seats, deals, moves, views and
steps, on the platform's `TableGame`. Rules cited as (E5.2) are in
docs/reglamento-escoba-15.md."""

import pickle
import random

import pytest

from app.escoba.bots import EscobaLevel
from app.escoba.game import Config, EscobaFormat
from app.games.characters import Character
from app.games.escoba.schemas import EscobaCardIn, EscobaCreate, EscobaSeatSetup, EscobaView
from app.games.escoba.session import EscobaSession, seats
from app.games.platform import GameError, Seat

CHARACTERS = list(Character)


def table(fmt: EscobaFormat, humans: int = 1, target: int = 15, seed: int = 1) -> EscobaSession:
    config = Config(fmt, target)
    out = [
        Seat("human", f"H{i}", CHARACTERS[i])
        if i < humans
        else Seat("bot", f"B{i}", CHARACTERS[i], EscobaLevel.NORMAL)
        for i in range(config.players)
    ]
    return EscobaSession("e1", config, out, rng=random.Random(seed), speed="instant")


def start(game: EscobaSession) -> list[str]:
    tokens = [game.join(i) for i, s in enumerate(game.seats) if s.kind == "human"]
    assert game.deal_at is not None  # the table deals the first hand at once
    assert game.tick(game.deal_at)
    return tokens


def card_in(c) -> EscobaCardIn:
    return EscobaCardIn(number=c.number, suit=c.suit)


def play_first(game: EscobaSession, token: str, view: EscobaView) -> EscobaView:
    move = view.moves[0]
    return game.play(token, card_in(move.card), [card_in(c) for c in move.take], view.step)


def test_the_first_hand_is_dealt_once_everyone_sat():
    game = table(EscobaFormat.MANO_A_MANO, humans=2)
    assert not game.started and game.deal_at is None
    token, _ = start(game)
    view = game.view(token)
    assert view.game == "escoba" and view.hand_number == 1
    # (E3.1) three cards each and four on the table, unless the dealer lifted them (E4)
    assert len(view.table) + sum(view.piles) == 4
    assert view.stock == 40 - 4 - 6
    assert [s.cards for s in view.seats] == [len(game.partida.hand.hands[i]) for i in (0, 1)]
    assert view.dealer == game.partida.dealer
    assert view.events[0].kind == "reparto"
    assert view.events[0].cards or view.events[1].kind == "muestra"


def test_a_seat_sees_its_own_cards_and_moves_only_on_its_turn():
    game = table(EscobaFormat.TRES, humans=3)
    tokens = start(game)
    hand = game.partida.hand
    for seat, token in enumerate(tokens):
        view = game.view(token)
        assert [(c.number, c.suit) for c in view.my_cards] == [
            (c.number, str(c.suit)) for c in hand.hands[seat]
        ]
        assert bool(view.moves) == (seat == hand.to_act)
    spectator = game.view()
    assert spectator.my_cards == [] and spectator.moves == []


def test_moves_are_checked_by_the_rules():
    game = table(EscobaFormat.MANO_A_MANO, humans=2)
    tokens = start(game)
    hand = game.partida.hand
    turn, other = hand.to_act, 1 - hand.to_act
    with pytest.raises(GameError, match="not your turn"):
        game.play(tokens[other], card_in(hand.hands[other][0]), [])
    bad = EscobaCardIn(number=hand.hands[other][0].number, suit=hand.hands[other][0].suit)
    with pytest.raises(GameError, match="don't have"):
        game.play(tokens[turn], bad, [])
    with pytest.raises(GameError, match="no such card"):
        game.play(tokens[turn], EscobaCardIn(number=8, suit="oro"), [])


def test_a_card_that_can_lift_must_lift():
    """(E5.2) A card that makes 15 with table cards takes them."""
    game = table(EscobaFormat.MANO_A_MANO, humans=2, seed=3)
    tokens = start(game)
    for _ in range(40):
        hand = game.partida.hand
        token = tokens[hand.to_act]
        view = game.view(token)
        lifting = next((m for m in view.moves if m.take), None)
        if lifting is not None:
            with pytest.raises(GameError, match="must take"):
                game.play(token, card_in(lifting.card), [])
            return
        play_first(game, token, view)
    pytest.fail("no lifting move came up")


def test_a_move_answers_with_its_step_and_the_bots_after_it():
    game = table(EscobaFormat.CUATRO)
    (token,) = start(game)
    view = game.view(token)
    assert game.partida.hand.to_act == 0  # the bots played until the human's turn
    after = play_first(game, token, view)
    assert after.steps[0].seat == 0
    assert after.steps[0].events[0].kind == "jugar"
    # the three bots played next, a step each (and maybe a re-deal), back to us
    assert {s.seat for s in after.steps[1:4]} == {1, 2, 3}
    assert after.to_act == 0 or after.hand_number > view.hand_number


def test_arriving_replays_the_moves_since_the_seat_last_played():
    game = table(EscobaFormat.TRES)
    (token,) = start(game)
    view = play_first(game, token, game.view(token))
    arrived = game.view(token)  # no since: arriving at the table
    assert arrived.base is not None
    assert [s.seat for s in arrived.steps] == [s.seat for s in view.steps[1:]]


def test_a_partida_plays_to_its_target_with_counts_between_hands():
    """(E8, E9) Hands are counted and added up until a team reaches the target alone."""
    game = table(EscobaFormat.PAREJAS, humans=2, target=15)
    tokens = dict(enumerate(game.join(i) for i in (0, 1)))
    game.tick(game.deal_at)
    counted = 0
    for _ in range(2000):
        if game.finished:
            break
        hand = game.partida.hand
        if hand.finished:
            assert game.view(tokens[0]).last_count is not None
            counted += 1
            game.tick(game.deal_at)
            continue
        token = tokens[hand.to_act]
        play_first(game, token, game.view(token))
    view = game.view(tokens[0])
    assert view.finished and view.winner is not None
    assert max(view.score) >= 15 and view.score.count(max(view.score)) == 1
    assert view.events[-1].kind == "resultado" and view.events[-1].team == view.winner
    assert sum(c.total for c in view.last_count) == sum(c.total for c in game.partida.history[-1])
    assert counted + 1 == len(game.partida.history)
    assert not game._can_deal()


def test_an_escoba_is_its_own_event():
    """(E6.1) Clearing the table is an escoba, shown after the play that made it."""
    game = table(EscobaFormat.MANO_A_MANO, humans=2, seed=5)
    tokens = start(game)
    for _ in range(400):
        if game.finished:
            game = table(EscobaFormat.MANO_A_MANO, humans=2, seed=game.partida.dealer + 7)
            tokens = start(game)
        hand = game.partida.hand
        if hand.finished:
            game.tick(game.deal_at)
            continue
        token = tokens[hand.to_act]
        view = game.view(token)
        sweep = next((m for m in view.moves if m.escoba), None)
        if sweep is not None:
            after = game.play(token, card_in(sweep.card), [card_in(c) for c in sweep.take])
            kinds = [e.kind for e in after.events[-3:]]
            assert "escoba" in kinds
            assert kinds[kinds.index("escoba") - 1] in ("jugar", "reparto")
            return
        play_first(game, token, view)
    pytest.fail("no escoba came up")


def test_seats_from_a_create_request():
    body = EscobaCreate(
        format=EscobaFormat.MANO_A_MANO,
        seats=[
            EscobaSeatSetup(kind="human", name=" Ana "),
            EscobaSeatSetup(kind="bot", level=EscobaLevel.DIFICIL),
        ],
    )
    human, bot = seats(body)
    assert human.name == "Ana" and human.kind == "human"
    assert bot.kind == "bot" and bot.bot == EscobaLevel.DIFICIL and bot.character != human.character
    with pytest.raises(GameError, match="needs 2 seats"):
        seats(body.model_copy(update={"seats": body.seats * 2}))


def test_the_table_describes_itself_for_a_bug_report():
    game = table(EscobaFormat.MANO_A_MANO)
    start(game)
    text = game.describe()
    assert "escoba" in text and "seat 0 holds" in text and "to act" in text


def test_hints_leave_the_deals_alone():
    """A hint has its own dice: an assisted table deals and plays as an unassisted one."""
    plain = table(EscobaFormat.MANO_A_MANO, humans=1)
    helped = table(EscobaFormat.MANO_A_MANO, humans=1)
    helped.assisted = True
    for game in (plain, helped):
        (token,) = start(game)
        for _ in range(12):
            view = game.view(token)
            if view.finished or view.to_act != view.me:
                break
            assert (view.hint is not None) == game.assisted
            play_first(game, token, view)
    assert plain.partida.hand.hands == helped.partida.hand.hands
    assert plain.partida.hand.table == helped.partida.hand.table


def test_old_saved_tables_have_no_hints():
    game = table(EscobaFormat.MANO_A_MANO, humans=1)
    del game.__dict__["assisted"]  # pickled before hints existed
    (token,) = start(game)
    assert game.view(token).hint is None


def test_a_finished_partida_says_what_each_seat_did():
    """(E6, E7.2, E8) The seats' numbers add up to what the teams were counted."""
    game = table(EscobaFormat.PAREJAS, humans=1, seed=3)
    token = start(game)[0]
    view = game.view(token)
    full = [0, 0]
    escobas = [0, 0]
    hand = None
    while not view.finished:
        assert view.player_stats == []  # only once it is over
        if view.to_act == 0:
            view = play_first(game, token, view)
        else:
            assert game.deal_at is not None
            game.tick(game.deal_at)
            view = game.view(token)
        if view.last_count is not None and len(game.partida.history) != hand:
            hand = len(game.partida.history)
            for c in view.last_count:
                escobas[c.team] += c.escobas
                points = (c.points_cartas, c.points_oros, c.points_siete, c.points_setenta)
                full[c.team] += all(points)
    stats = view.player_stats
    assert [s.seat for s in stats] == [0, 1, 2, 3]
    assert sum(s.cards for s in stats) == 40 * len(game.partida.history)
    assert [stats[t].escobas + stats[t + 2].escobas for t in (0, 1)] == escobas
    assert sum(s.sietes for s in stats) == len(game.partida.history)
    assert all(s.best_escobas <= s.escobas for s in stats)
    assert view.full_hands == full


def test_a_partida_saved_before_the_stats_goes_on_without_them():
    game = table(EscobaFormat.MANO_A_MANO)
    token = start(game)[0]
    for new in ("_stats", "_full_hands", "_hand_escobas"):
        del game.__dict__[new]
    game = pickle.loads(pickle.dumps(game))  # noqa: S301
    view = game.view(token)
    while not view.finished:
        if view.to_act == 0:
            view = play_first(game, token, view)
        else:
            assert game.deal_at is not None
            game.tick(game.deal_at)
            view = game.view(token)
    assert view.player_stats == [] and view.full_hands == []
