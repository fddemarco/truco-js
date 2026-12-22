"""Casita robada's server bots."""

import random

import pytest

from app.cards import new_deck
from app.casita.bots import CasitaLevel, choose
from app.casita.game import Card, Config, Hand, Move, MoveKind
from tests.casita.test_game import card, hand

FACIL, NORMAL, DIFICIL = CasitaLevel


def play(levels, h: Hand, rng: random.Random) -> Hand:
    while not h.finished:
        seat = h.to_act
        move = choose(h, seat, levels[seat], rng)
        assert move in h.legal(seat)
        h.play(seat, move)
    return h


def cards_ahead(level, other, deals: int) -> int:
    """The cards `level` ends ahead of `other` over some deals, each played from both seats:
    the luck of the cards is the same for the two."""
    ahead = 0
    for i in range(deals):
        for levels in ((level, other), (other, level)):
            cards = play(levels, Hand(Config(), i % 2, random.Random(i)), random.Random(i)).result
            mine = levels.index(level)
            ahead += cards.cards[mine] - cards.cards[1 - mine]
    return ahead


def test_each_level_beats_the_one_below():
    assert cards_ahead(NORMAL, FACIL, 600) > 600
    assert cards_ahead(DIFICIL, NORMAL, 50) > 100


@pytest.mark.parametrize("players", [3, 4])
def test_every_level_plays_with_more_people(players):
    levels = [DIFICIL, NORMAL, FACIL, NORMAL][:players]
    for i in range(4):
        play(levels, Hand(Config(players), i % players, random.Random(i)), random.Random(i))


@pytest.mark.parametrize("level", [NORMAL, DIFICIL])
def test_they_steal_a_big_casita_rather_than_take_one_card(level):
    h = hand(["7o 4c 1b", "2c 2e 6e"], "7e 5b", ["", "3o 3c 3b 3e 12o 12c 12e 4o"])
    assert choose(h, 0, level, random.Random(1)) == Move(MoveKind.ROBAR, card("4c"), 1)


def test_dificil_hides_its_casita_under_a_number_nobody_can_have():
    """The last deal, and both cards take one. The other sevens went by, so nobody can steal a
    casita under a seven; one rey didn't, so the rival may have it."""
    h = hand(["7o 12o", "12b 2c"], "7e 12e 1o")
    held = {*h.table, *h.hands[0], *h.hands[1]}
    gone = sorted((c for c in new_deck(Card) if c not in held), key=lambda c: c.number)
    h.casitas = [gone[:18], gone[18:]]
    h.seen = [*h.table, *gone]
    assert choose(h, 0, DIFICIL, random.Random(1)).card == card("7o")


def test_a_bot_never_looks_at_what_it_cant_see():
    """The same table with other hidden cards gives the same move."""
    h = Hand(Config(3), 0, random.Random(4))
    rng = random.Random(9)
    for _ in range(4):
        h.play(h.to_act, h.legal(h.to_act)[0])
    seat = h.to_act
    before = choose(h, seat, DIFICIL, random.Random(1))
    others = [i for i in range(3) if i != seat]
    hidden = [*h.stock, *(c for i in others for c in h.hands[i])]
    rng.shuffle(hidden)
    for i in others:
        h.hands[i] = [hidden.pop() for _ in h.hands[i]]
    h.stock = hidden
    assert choose(h, seat, DIFICIL, random.Random(1)) == before


def test_a_bot_needs_the_turn():
    h = Hand(Config(), 0, random.Random(1))
    with pytest.raises(ValueError):
        choose(h, 0, FACIL, random.Random(1))
