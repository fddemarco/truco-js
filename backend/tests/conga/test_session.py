"""Conga at the table (`app/games/conga/session.py`): what its view adds to chinchón's. Rules
cited as (K3.2) are in docs/rulebook-conga.md."""

import pickle
import random

import pytest

from app.chinchon.bots import ChinchonLevel
from app.chinchon.game import Event, Phase
from app.conga.game import ACE_OF_COINS, Config
from app.games.characters import Character
from app.games.chinchon.schemas import ChinchonCardIn, ChinchonPlay
from app.games.conga.schemas import CongaCreate, CongaSeatSetup
from app.games.conga.session import CongaSession, config, seats
from app.games.platform import GameError, Seat
from tests.chinchon.test_game import c, cs

CHARACTERS = list(Character)
AS = ChinchonCardIn(number=1, suit="coin")


def table(bots: int = 0, assisted: bool = False, **options) -> tuple[CongaSession, list[str]]:
    """Two seats, the first hand dealt with seat 0 as the hand."""
    people = [Seat("human", f"H{i}", CHARACTERS[i]) for i in range(2 - bots)]
    rest = [Seat("bot", "B", CHARACTERS[5], ChinchonLevel.HARD) for _ in range(bots)]
    setup = Config(2, **options)
    game = CongaSession("k1", setup, people + rest, random.Random(1), "instant", assisted)
    game.match.dealer = 1
    tokens = [game.join(i) for i in range(2 - bots)]
    assert game.deal_at is not None and game.tick(game.deal_at)
    return game, tokens


def test_the_hand_opens_the_hand():
    """(K3.2) Eight cards, none of them drawn, no pile yet, and only throws."""
    game, (ana, beto) = table()
    view = game.view(ana)
    assert view.game == "conga" and view.phase == "discard" and view.to_act == 0
    assert len(view.my_cards) == 8 and view.drawn is None and view.pile is None
    assert [s.cards for s in view.seats] == [8, 7]
    assert view.events[-1].kind == "deal" and view.events[-1].card is None
    assert {m.kind for m in view.moves} == {"discard"}
    card = view.moves[0].card
    assert card is not None
    game.play(ana, ChinchonPlay(kind="discard", card=ChinchonCardIn(**card.model_dump())))
    view = game.view(beto)
    assert view.pile == card and view.phase == "draw"
    view = game.play(beto, ChinchonPlay(kind="draw", source="stock"))
    assert view.drawn == view.my_cards[-1]


def test_the_ace_of_coins_travels_as_the_card_it_is():
    """(K1.1) And comes back as the joker, which isn't thrown (K4.3)."""
    game, (ana, _) = table()
    hand = game.match.hand
    assert hand is not None
    hand.hands[0][0] = ACE_OF_COINS
    view = game.view(ana)
    assert (view.my_cards[0].number, view.my_cards[0].suit) == (1, "coin")
    with pytest.raises(GameError, match="joker"):
        game.play(ana, ChinchonPlay(kind="discard", card=AS))
    game, (ana, _) = table(deck=50)
    hand = game.match.hand
    assert hand is not None
    hand.hands[0][0] = c("1o")
    game.play(ana, ChinchonPlay(kind="discard", card=AS))
    assert hand.pile == [c("1o")]


def test_the_view_says_why_a_cut_is_refused():
    """(K6.2) and only to the seat to play, when its cards would allow it."""
    game, (ana, beto) = table()
    hand = game.match.hand
    assert hand is not None
    hand.hands[0] = cs("2c 3c 4c 7e 7b 7c 1e 12e")
    assert game.view(ana).cut_blocked == "first_round" and game.view(beto).cut_blocked is None
    hand.events += [Event("discard", 0), Event("discard", 1)]
    view = game.view(ana)
    assert view.cut_blocked is None and any(m.kind == "cut" for m in view.moves)
    hand.hands[0] = cs("2c 3c 5c 7e 7b 10c 1e 12e")
    assert game.view(ana).cut_blocked is None


def test_a_conga_ends_the_match():
    """(K7.3)"""
    game, (ana, _) = table()
    hand = game.match.hand
    assert hand is not None
    hand.hands[0] = cs("2c 3c 4c 5c 6c 7c 10c 12e")
    hand.events += [Event("discard", 0), Event("discard", 1)]
    game._shown = len(hand.events)
    cut = ChinchonPlay(kind="cut", card=ChinchonCardIn(number=12, suit="sword"))
    view = game.play(ana, cut)
    assert view.finished and view.winner == 0
    assert view.last_hand is not None and view.last_hand.chinchon
    assert [e.kind for e in view.events][-4:] == ["cut", "chinchon", "hand_end", "result"]


def test_hints_are_a_hard_bots_move():
    game, (ana,) = table(bots=1, assisted=True)
    view = game.view(ana)
    assert view.assisted and view.hint in view.moves
    assert view.hint == game.view(ana).hint


def test_bots_play_and_a_saved_game_goes_on():
    game, (ana,) = table(bots=1)
    game = pickle.loads(pickle.dumps(game))  # noqa: S301  (kept as the server keeps it)
    view = game.view(ana)
    for _ in range(3):
        if view.phase == Phase.OVER or view.finished:
            break
        m = view.moves[0]
        card = ChinchonCardIn(**m.card.model_dump()) if m.card else None
        view = game.play(ana, ChinchonPlay(kind=m.kind, source=m.source, card=card))
    assert any(e.seat == 1 for e in view.events)


def test_the_seats_of_a_create_request():
    body = CongaCreate(
        deck=48,
        limit=70,
        rejoin=False,
        seats=[CongaSeatSetup(kind="human"), CongaSeatSetup(kind="bot", level=ChinchonLevel.EASY)],
    )
    made = config(body)
    assert (made.players, made.deck, made.limit, made.rejoin) == (2, 48, 70, False)
    assert made.minus_ten
    person, bot = seats(body)
    assert person.name == "Jugador 1" and bot.bot == ChinchonLevel.EASY and bot.name
