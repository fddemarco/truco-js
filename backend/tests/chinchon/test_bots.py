"""Chinchón's server bots (`app/chinchon/bots.py`): always legal, and each level's habits."""

import random

import pytest

from app.chinchon.bots import ChinchonLevel, choose
from app.chinchon.game import Config, Hand, Move, Partida, Phase
from tests.chinchon.test_game import c, cs, set_hand


@pytest.mark.parametrize("level", list(ChinchonLevel))
@pytest.mark.parametrize("players", [2, 4])
def test_bots_only_make_legal_moves(level, players):
    rng = random.Random(7)
    p = Partida(Config(players=players), rng)
    for _ in range(8):
        if p.finished:
            break
        hand = p.deal()
        while not hand.finished:
            seat = hand.to_act
            assert seat is not None
            move = choose(hand, seat, level, rng)
            assert move in hand.legal(seat)
            hand.play(seat, move)
        p.close()


def drawing(seat_cards: str, top: str) -> Hand:
    hand = Hand(Config(players=2, deck=48), [0, 1], 1, random.Random(1))
    hand.hands[0] = cs(seat_cards)
    hand.pozo = [c(top)]
    hand.to_act, hand.phase = 0, Phase.DRAW
    return hand


@pytest.mark.parametrize("level", list(ChinchonLevel))
def test_every_level_takes_a_pozo_card_that_makes_a_juego(level):
    hand = drawing("5o 6o 11c 12e 2b 3c 9b", "7o")
    assert choose(hand, 0, level, random.Random(1)) == Move("robar", "pozo")


@pytest.mark.parametrize("level", [ChinchonLevel.NORMAL, ChinchonLevel.DIFICIL])
def test_a_useless_pozo_card_is_left(level):
    hand = drawing("5o 6o 7o 11c 11e 11b 2b", "12c")
    assert choose(hand, 0, level, random.Random(1)) == Move("robar", "mazo")


def test_normal_cuts_as_soon_as_it_can_and_throws_its_worst_card():
    hand = Hand(Config(players=2, deck=48), [0, 1], 1, random.Random(1))
    set_hand(hand, 0, cs("3o 4o 5o 7c 7e 7b 4b 12c"))
    assert choose(hand, 0, ChinchonLevel.NORMAL, random.Random(1)) == Move("cortar", card=c("12c"))
    set_hand(hand, 0, cs("3o 4o 5o 7c 7e 11b 4b 12c"))
    move = choose(hand, 0, ChinchonLevel.NORMAL, random.Random(1))
    assert move == Move("tirar", card=c("12c"))


def test_dificil_keeps_a_card_one_away_from_a_juego():
    hand = Hand(Config(players=2, deck=48), [0, 1], 1, random.Random(1))
    # 11 de basto alone or the 10 de copa next to the 11 de copa: dificil throws the lone one.
    set_hand(hand, 0, cs("3o 4o 5o 7c 7e 7b 10c 11c"))
    hand.hands[0][-1] = c("12b")
    hand.hands[0].append(c("11c"))
    hand.hands[0].remove(c("7b"))
    move = choose(hand, 0, ChinchonLevel.DIFICIL, random.Random(1))
    assert move.kind == "tirar" and move.card == c("12b")
