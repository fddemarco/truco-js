"""Escoba's bots: always legal, and each level plays its rule."""

import random

import pytest

from app.escoba.bots import EscobaLevel, choose
from app.escoba.game import Config, EscobaFormat, Move, Partida
from tests.escoba.test_game import card, cards, hand_with


@pytest.mark.parametrize("level", list(EscobaLevel))
@pytest.mark.parametrize("fmt", list(EscobaFormat))
def test_bots_play_whole_partidas_with_legal_moves(level, fmt):
    rng = random.Random(3)
    p = Partida(Config(fmt, target=15), rng)
    while not p.finished:
        h = p.deal()
        while not h.finished:
            seat = h.to_act
            assert seat is not None
            move = choose(h, seat, level, rng)
            assert move in h.legal(seat)
            h.play(seat, move)
        p.close()


def test_normal_takes_the_escoba_over_more_cards():
    h = hand_with(cards("5-oro", "3-copa"), [cards("7-copa", "10-oro"), cards("2-copa")])
    move = choose(h, 0, EscobaLevel.NORMAL, random.Random(0))
    assert move == Move(card("7-copa"), (card("5-oro"), card("3-copa")))


def test_dificil_avoids_leaving_an_escoba():
    """Neither card lifts (4 + 3 on the table). Dropping the 2 leaves 9, which one card
    sweeps; dropping the rey leaves 17, which none does. The normal bot keeps its rey."""
    h = hand_with(cards("4-oro", "3-copa"), [cards("2-espada", "12-basto"), cards("2-copa")])
    assert choose(h, 0, EscobaLevel.DIFICIL, random.Random(0)) == Move(card("12-basto"))
    assert choose(h, 0, EscobaLevel.NORMAL, random.Random(0)) == Move(card("2-espada"))
