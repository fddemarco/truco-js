"""Dominó's server bots."""

import random

import pytest

from app.domino.bots import DominoLevel, choose, deal_hidden
from app.domino.game import Config, DominoFormat, Hand, Side
from app.domino.tiles import tile
from tests.domino.test_game import hand, jugar

FACIL, NORMAL, DIFICIL = DominoLevel


def play(config: Config, levels, hands: int, seed: int) -> list[int]:
    """The points each level's side scores over some hands, the sides taking turns."""
    rng = random.Random(seed)
    total = [0] * config.teams
    for i in range(hands):
        h = Hand(config, rng)
        while not h.finished:
            side = (config.team_of(h.to_act) + i) % config.teams
            move = choose(h, h.to_act, levels[side], rng)
            assert move in h.legal(h.to_act)
            h.play(h.to_act, move)
        for t, points in enumerate(h.result.points):
            total[(t + i) % config.teams] += points
    return total


@pytest.mark.parametrize("fmt", [DominoFormat.MANO_A_MANO, DominoFormat.PAREJAS])
def test_each_level_beats_the_one_below(fmt):
    normal, facil = play(Config(fmt), [NORMAL, FACIL], 500, 1)
    assert normal > facil * 1.2
    dificil, normal = play(Config(fmt), [DIFICIL, NORMAL], 100, 1)
    assert dificil > normal


@pytest.mark.parametrize("fmt", [DominoFormat.TRES, DominoFormat.CUATRO])
def test_every_level_plays_every_format(fmt):
    config = Config(fmt)
    play(config, [DIFICIL, NORMAL, FACIL, NORMAL][: config.teams], 12, 2)


def test_normal_gets_rid_of_the_heavy_tile_and_both_ends_the_same_is_one_move():
    h = hand("mano_a_mano", ["66 61 20", "00 11"], "22 44 33", [(6, 4), (4, 6)])
    assert choose(h, 0, NORMAL, random.Random(1)) == jugar("66")
    assert {choose(h, 0, FACIL, random.Random(i)).side for i in range(20)} == {Side.DERECHA}


def test_dificil_blocks_the_seat_that_lacks_a_number():
    """The rival showed no fives: leaving fives at both ends makes it pass."""
    h = hand("mano_a_mano", ["54 51 20", "31 32 21"], "00 11", [(5, 5), (5, 4)])
    h.lacks[1] = {5}
    assert choose(h, 0, DIFICIL, random.Random(1)) == jugar("54")


def test_the_hidden_tiles_fit_what_was_seen():
    rng = random.Random(4)
    for seed in range(30):
        h = Hand(Config(DominoFormat.PAREJAS), random.Random(seed))
        for _ in range(14):
            if h.finished:
                break
            h.play(h.to_act, choose(h, h.to_act, NORMAL, rng))
        if h.finished:
            continue
        hands, pozo = deal_hidden(h, 0, rng)
        assert hands[0] == h.hands[0] and pozo == []
        assert [len(x) for x in hands] == [len(x) for x in h.hands]
        assert len({*(t for x in hands for t in x), *(tile(*t) for t in h.line)}) == 28


def test_a_bot_needs_the_turn():
    h = Hand(Config(), random.Random(1))
    with pytest.raises(ValueError):
        choose(h, 1 - h.to_act, FACIL, random.Random(1))
