"""Chinchón at the table (`app/games/chinchon/session.py`): seats, deals, moves, views and
steps, on the platform's `TableGame`. Rules cited as (C6.3) are in
docs/reglamento-chinchon.md."""

import pickle
import random

import pytest

from app.cards import Suit
from app.chinchon.bots import ChinchonLevel
from app.chinchon.cards import Card, Comodin
from app.chinchon.game import Config
from app.games.characters import Character
from app.games.chinchon.schemas import (
    ChinchonCardIn,
    ChinchonCreate,
    ChinchonPlay,
    ChinchonSeatSetup,
    ChinchonView,
)
from app.games.chinchon.session import ChinchonSession, card_model, seats, to_card
from app.games.platform import GameError, Seat

CHARACTERS = list(Character)


def table(players: int = 2, humans: int = 2, seed: int = 1, **options) -> ChinchonSession:
    config = Config(players, **options)
    out = [
        Seat("human", f"H{i}", CHARACTERS[i])
        if i < humans
        else Seat("bot", f"B{i}", CHARACTERS[i], ChinchonLevel.NORMAL)
        for i in range(players)
    ]
    return ChinchonSession("c1", config, out, rng=random.Random(seed), speed="instant")


def start(game: ChinchonSession) -> list[str]:
    tokens = [game.join(i) for i, s in enumerate(game.seats) if s.kind == "human"]
    assert game.deal_at is not None  # the table deals the first hand at once
    assert game.tick(game.deal_at)
    return tokens


def card_in(c) -> ChinchonCardIn:
    return ChinchonCardIn(number=c.number, suit=c.suit)


def move(game: ChinchonSession, token: str, view: ChinchonView, pick=0) -> ChinchonView:
    """Plays the view's `pick`th legal move, a cut first when there is one."""
    cut = next((m for m in view.moves if m.kind == "cortar"), None)
    m = cut or view.moves[pick]
    card = card_in(m.card) if m.card is not None else None
    return game.play(token, ChinchonPlay(kind=m.kind, source=m.source, card=card, since=view.step))


def act(game: ChinchonSession, token: str, **move) -> ChinchonView:
    """A move sent with the step the seat has, so the answer carries it."""
    return game.play(token, ChinchonPlay(**move, since=game.view(token).step))


def rig(game: ChinchonSession, seat: int, cards: list) -> None:
    hand = game.partida.hand
    hand.hands[seat] = list(cards)


def test_the_first_hand_is_dealt_once_everyone_sat():
    """(C3.1) Seven cards each, one to the pozo; the seat after the dealer draws first."""
    game = table()
    assert not game.started and game.deal_at is None
    tokens = start(game)
    view = game.view(tokens[0])
    hand = game.partida.hand
    assert view.game == "chinchon" and view.hand_number == 1
    assert len(view.my_cards) == 7 and [s.cards for s in view.seats] == [7, 7]
    assert view.stock == 50 - 15 and view.pozo_size == 1 and view.pozo is not None
    assert view.phase == "robar" and view.to_act == hand.to_act != view.dealer
    assert view.events[0].kind == "reparto" and view.events[0].card == view.pozo
    assert view.arrangement is not None
    assert view.arrangement.points == sum(
        20 if c.suit == "comodin" else c.number for c in view.arrangement.loose
    )


def test_a_seat_sees_its_own_cards_and_moves_only_on_its_turn():
    game = table(3, humans=3)
    tokens = start(game)
    hand = game.partida.hand
    for seat, token in enumerate(tokens):
        view = game.view(token)
        assert view.my_cards == [card_model(c) for c in hand.hands[seat]]
        if seat == hand.to_act:
            assert [(m.kind, m.source) for m in view.moves] == [
                ("robar", "mazo"),
                ("robar", "pozo"),
            ]
        else:
            assert view.moves == []
    spectator = game.view()
    assert spectator.my_cards == [] and spectator.moves == [] and spectator.arrangement is None


def test_a_draw_from_the_mazo_is_hidden_and_one_from_the_pozo_is_not():
    game = table()
    tokens = start(game)
    hand = game.partida.hand
    turn = hand.to_act
    top = hand.pozo[-1]
    view = act(game, tokens[turn], kind="robar", source="pozo")
    drew = view.steps[-1].events[0]
    assert drew.kind == "robar" and drew.source == "pozo" and drew.card == card_model(top)
    assert view.drawn == card_model(top) and view.phase == "tirar"
    # (C4.3) the card just taken from the pozo can't go back
    assert card_model(top) not in [m.card for m in view.moves if m.kind == "tirar"]
    with pytest.raises(GameError, match="took from the pozo"):
        act(game, tokens[turn], kind="tirar", card=card_in(card_model(top)))
    throw = next(m for m in view.moves if m.kind == "tirar")
    view = act(game, tokens[turn], kind="tirar", card=card_in(throw.card))
    other = 1 - turn
    view = act(game, tokens[other], kind="robar", source="mazo")
    drew = view.steps[-1].events[0]
    assert drew.source == "mazo" and drew.card is None
    assert game.view(tokens[turn]).events[-1].card is None  # nor in the shared log


def test_moves_are_checked_by_the_rules():
    game = table()
    tokens = start(game)
    hand = game.partida.hand
    turn, other = hand.to_act, 1 - hand.to_act
    with pytest.raises(GameError, match="not your turn"):
        act(game, tokens[other], kind="robar", source="mazo")
    with pytest.raises(GameError, match="draw a card first"):
        act(game, tokens[turn], kind="tirar", card=card_in(hand.hands[turn][0]))
    act(game, tokens[turn], kind="robar", source="mazo")
    missing = next(c for c in hand.stock if isinstance(c, Card))
    with pytest.raises(GameError, match="don't have"):
        act(game, tokens[turn], kind="tirar", card=card_in(card_model(missing)))
    with pytest.raises(GameError, match="a comodín is number 1 or 2"):
        act(game, tokens[turn], kind="tirar", card={"number": 3, "suit": "comodin"})


def test_cards_in_and_out():
    assert to_card(ChinchonCardIn(number=2, suit="comodin")) == Comodin(2)
    assert to_card(ChinchonCardIn(number=7, suit="oro")) == Card(7, Suit.ORO)
    assert card_model(Comodin(1)).suit == "comodin"


def test_a_cut_shows_its_points_and_ends_the_hand_with_everyones_juegos():
    """(C6.1) A cut with 5 or fewer loose points; (C6.3) everyone lays down; (C7) the count."""
    game = table()
    tokens = start(game)
    hand = game.partida.hand
    turn, other = hand.to_act, 1 - hand.to_act
    rig(
        game,
        turn,
        [Card(n, Suit.ORO) for n in (1, 2, 3)]
        + [Card(5, s) for s in (Suit.ESPADA, Suit.BASTO, Suit.COPA)]
        + [Card(2, Suit.COPA)],
    )
    view = act(game, tokens[turn], kind="robar", source="mazo")
    cuts = [m for m in view.moves if m.kind == "cortar"]
    assert cuts and all(m.points is not None and m.points <= 5 for m in cuts)
    best = min(cuts, key=lambda m: m.points or 0)
    view = act(game, tokens[turn], kind="cortar", card=card_in(best.card))
    kinds = [e.kind for e in view.steps[-1].events]
    assert kinds[:2] == ["cortar", "fin_mano"]
    assert view.steps[-1].events[0].card is None  # the face-down card stays hidden
    result = view.last_hand
    assert result is not None and result.cutter == turn and not result.chinchon
    mine = next(s for s in result.seats if s.seat == turn)
    assert len(mine.melds) == 2
    assert {s.seat for s in result.seats} == {0, 1}
    assert view.score[other] == next(s for s in result.seats if s.seat == other).points
    assert view.phase == "terminada" and view.my_cards == [] and view.moves == []
    assert game.tick(game.deal_at)
    assert game.view(tokens[0]).hand_number == 2


def test_a_chinchon_wins_the_partida():
    """(C7.3) A seven-card escalera with no comodín wins at once."""
    game = table()
    tokens = start(game)
    hand = game.partida.hand
    turn = hand.to_act
    rig(game, turn, [Card(n, Suit.COPA) for n in (1, 2, 3, 4, 5, 6, 7)])
    view = act(game, tokens[turn], kind="robar", source="mazo")
    drawn = view.drawn
    assert drawn is not None
    chinchon = [m for m in view.moves if m.chinchon]
    assert [m.card for m in chinchon] == [drawn] or drawn.suit == "copa"
    view = act(game, tokens[turn], kind="cortar", card=card_in(chinchon[0].card))
    kinds = [e.kind for e in view.events]
    assert "chinchon" in kinds and kinds[-1] == "resultado"
    assert view.finished and view.winner == turn
    assert view.events[-1].seat == turn
    assert not game._can_deal()


def test_bots_draw_and_throw_a_step_each():
    game = table(4, humans=1)
    (token,) = start(game)
    hand = game.partida.hand
    assert hand.to_act == 0 or hand.finished  # the bots played until the human's turn
    view = game.view(token)
    view = move(game, token, view)  # draw
    assert view.steps[0].seat == 0 and view.steps[0].events[0].kind == "robar"
    view = move(game, token, view)  # throw (or cut)
    if not game.partida.hand.finished:
        seats = [s.seat for s in view.steps[1:]]
        assert seats[:6] == [1, 1, 2, 2, 3, 3]


def test_arriving_replays_the_moves_since_the_seat_last_played():
    game = table(3, humans=1)
    (token,) = start(game)
    view = move(game, token, game.view(token))
    view = move(game, token, view)
    if game.partida.hand.finished:
        return
    arrived = game.view(token)  # no since: arriving at the table
    assert arrived.base is not None
    assert [s.seat for s in arrived.steps] == [s.seat for s in view.steps[1:]]


@pytest.mark.parametrize(
    "options",
    [{}, {"deck": 40, "limit": 101}, {"deck": 48, "reenganche": True, "menos_diez": False}],
)
def test_a_partida_plays_to_the_end(options):
    """(C8, C9) Hands are counted until one player is left."""
    game = table(3, humans=3, seed=4, **options)
    tokens = dict(enumerate(game.join(i) for i in range(3)))
    game.tick(game.deal_at)
    hands = 0
    for _ in range(20000):
        if game.finished:
            break
        hand = game.partida.hand
        if hand.finished:
            assert game.view(tokens[0]).last_hand is not None
            hands += 1
            game.tick(game.deal_at)
            continue
        token = tokens[hand.to_act]
        view = game.view(token)
        move(game, token, view, pick=game.rng.randrange(len(view.moves)))
    view = game.view(tokens[0])
    assert view.finished and view.winner is not None
    assert view.events[-1].kind == "resultado" and view.events[-1].seat == view.winner
    assert hands + 1 == len(game.partida.history)
    out = [s for s in view.seats if s.out]
    assert all(s.score > view.limit for s in out)


def test_seats_from_a_create_request():
    body = ChinchonCreate(
        seats=[
            ChinchonSeatSetup(kind="human", name=" Ana "),
            ChinchonSeatSetup(kind="bot", level=ChinchonLevel.DIFICIL),
            ChinchonSeatSetup(kind="bot"),
        ],
    )
    human, bot, other = seats(body)
    assert human.name == "Ana" and human.kind == "human"
    assert (
        bot.kind == "bot" and bot.bot == ChinchonLevel.DIFICIL and bot.character != human.character
    )
    assert other.bot == ChinchonLevel.NORMAL


def test_a_session_needs_one_seat_per_player_and_bot_levels():
    with pytest.raises(GameError, match="needs 3 seats"):
        ChinchonSession("c", Config(3), [Seat("human", "A", CHARACTERS[0])] * 2)
    with pytest.raises(GameError, match="level"):
        ChinchonSession(
            "c", Config(2), [Seat("human", "A", CHARACTERS[0]), Seat("bot", "B", CHARACTERS[1])]
        )


def test_the_table_describes_itself_for_a_bug_report():
    game = table(2, humans=1)
    start(game)
    text = game.describe()
    assert "chinchon" in text and "seat 0 holds" in text and "pozo" in text


def test_a_finished_partida_says_what_each_seat_did():
    """(C7) The cuts, the menos diez and the loose points of every hand, seat by seat."""
    game = table(players=3, humans=1, seed=5)
    token = start(game)[0]
    view = game.view(token)
    hands = []
    while not view.finished:
        assert view.player_stats == []  # only once it is over
        if view.to_act == 0:
            view = move(game, token, view)
        else:
            assert game.deal_at is not None
            game.tick(game.deal_at)
            view = game.view(token)
        if len(game.partida.history) > len(hands):
            hands.append(view.last_hand)
    cuts = [sum(h.cutter == seat for h in hands) for seat in range(3)]
    assert [s.cuts for s in view.player_stats] == cuts and sum(cuts) > 0
    for s in view.player_stats:
        mine = [x for h in hands for x in h.seats if x.seat == s.seat]
        assert s.points == sum(max(0, x.points) for x in mine)
        assert s.menos_diez == sum(x.points < 0 for x in mine)
    assert sum(s.chinchones for s in view.player_stats) == sum(h.chinchon for h in hands)


def test_a_partida_saved_before_the_stats_goes_on_without_them():
    game = table(humans=1)
    token = start(game)[0]
    del game.__dict__["_stats"]
    game = pickle.loads(pickle.dumps(game))  # noqa: S301
    view = game.view(token)
    while not view.finished:
        if view.to_act == 0:
            view = move(game, token, view)
        else:
            assert game.deal_at is not None
            game.tick(game.deal_at)
            view = game.view(token)
    assert view.player_stats == []
