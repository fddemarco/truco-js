"""Burako's server bots."""

import random
from collections import Counter

import pytest

from app.burako import bots
from app.burako.bots import BurakoLevel, choose
from app.burako.game import BurakoFormat, Config, Hand, Move, Phase
from app.burako.melds import Meld
from tests.burako.test_game import lay, t, table, ts, turn

EASY, NORMAL, HARD = BurakoLevel


def play(fmt, levels, hands: int, seed: int) -> list[int]:
    """The points each level's side scores over some hands, the sides taking turns."""
    rng = random.Random(seed)
    config = Config(fmt)
    points = [0, 0]
    for i in range(hands):
        hand, moves = Hand(config, rng), 0
        while hand.to_act is not None:
            side = (config.team_of(hand.to_act) + i) % 2
            hand.play(hand.to_act, choose(hand, hand.to_act, levels[side], rng))
            moves += 1
            assert moves < 1500, "the hand doesn't end"
        for team, count in enumerate(hand.result.counts):
            points[(team + i) % 2] += count.points
    return points


def said(hand: Hand, level: BurakoLevel, seed: int = 1) -> Move:
    return choose(hand, hand.to_act, level, random.Random(seed))


@pytest.mark.parametrize("fmt", list(BurakoFormat))
def test_normal_beats_easy(fmt):
    normal, easy = play(fmt, [NORMAL, EASY], 120, 1)
    assert normal > easy + 120 * 80


@pytest.mark.parametrize("fmt", list(BurakoFormat))
def test_hard_plays_every_format(fmt, monkeypatch):
    monkeypatch.setattr(bots, "WORLDS", 2)  # whether its moves are legal, not how good
    play(fmt, [HARD, EASY], 4, 2)


def test_the_bots_only_know_what_they_saw():
    """The same table with the hidden tiles dealt again gives the same move."""
    rng, checked = random.Random(5), 0
    hand = Hand(Config(), rng)
    while hand.to_act is not None:
        seat = hand.to_act
        other = bots._deal_hidden(hand, seat, rng)
        assert other.hands[seat] == hand.hands[seat]
        assert [len(x) for x in other.hands] == [len(x) for x in hand.hands]
        everything = lambda h: Counter(x for x in (*sum(h.hands, []), *sum(h.pots, []), *h.stock))  # noqa: E731
        assert everything(other) == everything(hand)
        assert all(not Counter(hand.known[s]) - Counter(other.hands[s]) for s in range(4))
        for level in (NORMAL, EASY):
            assert said(other, level) == said(hand, level)
            checked += 1
        hand.play(seat, said(hand, NORMAL))
    assert checked > 40


def test_everything_that_makes_a_meld_goes_down():
    hand = turn("3n 4n 5n 6n 9a 9r 9m 9n 12a 7r 1m", down=["10n 11n 12n"])
    move = said(hand, NORMAL)
    assert move.kind == "lay"
    hand.play(0, move)
    assert hand.hands[0] == ts("12a 7r 1m")


def test_normal_keeps_a_joker_and_easy_spends_it():
    mine = turn("* 5n 9r 13a 11m 7a 1r", down=["9n 9a 9m 9n"])
    mine.stock = ts("3a") * 20  # far from the last turns
    assert said(mine, NORMAL) == Move("lay", (lay("9r", 0),))
    assert any(t("*") in x.tiles for x in said(mine, EASY).lays)


def test_a_joker_finishes_a_canasta_or_the_hand():
    down = ["9n 9a 9m 9n 9r 9a"]
    hand = turn("* 5n 7r 13a 11m 1r", down=down)
    assert said(hand, NORMAL) == Move("lay", (lay("*", 0),))
    hand = turn("* 5n 6n 13a", down=["3r 4r 5r 6r 7r 8r 9r"], bought=True)
    hand.play(0, said(hand, NORMAL))
    assert hand.hands[0] == ts("13a")
    hand.play(0, said(hand, NORMAL))
    assert hand.result.closer == 0


def test_the_pile_is_taken_for_what_goes_down():
    assert said(table("3n 4n 8a 13r", pile="5n"), NORMAL).kind == "take"
    assert said(table("3n 4n 8a 13r", pile="10m"), NORMAL).kind == "draw"
    junk = "10m 1a 5n 12r 7m 3r 13a"
    assert said(table("3n 4n 8a 13r", pile=junk), NORMAL).kind == "draw"


def test_two_bots_do_not_trade_a_tile_for_ever():
    """A two alone is worth having, but taking it over and over never ends the hand."""
    assert said(table("2r", pile="2n", bought=True), NORMAL).kind == "draw"


def test_normal_does_not_throw_what_the_next_player_waits_for():
    hand = turn("12r 9m 5a 5r 8n 9n")
    hand.melds[1] = [Meld(ts("9r 10r 11r 13r *"))]
    thrown = {said(hand, NORMAL, seed).tile for seed in range(10)}
    assert thrown and t("12r") not in thrown


def test_the_first_tile_is_changed_when_it_is_no_use():
    hand = Hand(Config(), random.Random(2), 0)
    hand.hands[0] = ts("3n 4n 8a 9a 12r 12m 5r 5a")
    hand.stock[-1] = t("7m")
    hand.play(0, Move("draw"))
    assert said(hand, NORMAL).kind == "swap"
    assert hand.phase == Phase.PLAY and said(hand, EASY).kind == "discard"
