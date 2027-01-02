"""Escoba's bots: always legal, and each level plays its rule."""

import random

import pytest

from app.escoba.bots import EscobaLevel, choose
from app.escoba.game import Config, EscobaFormat, Match, Move
from tests.escoba.test_game import card, cards, hand_with


@pytest.mark.parametrize("level", list(EscobaLevel))
@pytest.mark.parametrize("fmt", list(EscobaFormat))
def test_bots_play_whole_matches_with_legal_moves(level, fmt):
    rng = random.Random(3)
    p = Match(Config(fmt, target=15), rng)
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
    h = hand_with(cards("5-coin", "3-cup"), [cards("7-cup", "10-coin"), cards("2-cup")])
    move = choose(h, 0, EscobaLevel.NORMAL, random.Random(0))
    assert move == Move(card("7-cup"), (card("5-coin"), card("3-cup")))


def test_hard_avoids_leaving_an_escoba():
    """Neither card lifts (4 + 3 on the table). Dropping the 2 leaves 9, which one card
    sweeps; dropping the rey leaves 17, which none does. The normal bot keeps its rey."""
    h = hand_with(cards("4-coin", "3-cup"), [cards("2-sword", "12-club"), cards("2-cup")])
    assert choose(h, 0, EscobaLevel.HARD, random.Random(0)) == Move(card("12-club"))
    assert choose(h, 0, EscobaLevel.NORMAL, random.Random(0)) == Move(card("2-sword"))
