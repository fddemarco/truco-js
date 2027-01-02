"""Canasta's server bots."""

import random
from collections import Counter

import pytest

from app.canasta import bots
from app.canasta.bots import CanastaLevel, choose
from app.canasta.game import CanastaFormat, Config, Hand, Move, Phase
from app.canasta.melds import Meld
from tests.canasta.test_game import c, cs, lay, table, turn

EASY, NORMAL, HARD = CanastaLevel


def play(fmt: CanastaFormat, levels, hands: int, seed: int) -> list[int]:
    """The points each level's side scores over some hands, the sides taking turns."""
    rng = random.Random(seed)
    config = Config(fmt)
    points = [0] * config.teams
    for i in range(hands):
        hand = Hand(config, rng)
        while hand.to_act is not None:
            side = (config.team_of(hand.to_act) + i) % config.teams
            hand.play(hand.to_act, choose(hand, hand.to_act, levels[side], rng))
        assert hand.result is not None
        for t, count in enumerate(hand.result.counts):
            points[(t + i) % config.teams] += count.points
    return points


def said(hand: Hand, level: CanastaLevel, seed: int = 1) -> Move:
    assert hand.to_act is not None
    return choose(hand, hand.to_act, level, random.Random(seed))


@pytest.mark.parametrize("fmt", [CanastaFormat.PAIRS, CanastaFormat.HEADS_UP])
def test_normal_beats_easy(fmt):
    normal, easy = play(fmt, [NORMAL, EASY], 60, 1)
    assert normal > easy + 60 * 150


@pytest.mark.parametrize("fmt", list(CanastaFormat))
def test_every_level_plays_every_format(fmt, monkeypatch):
    monkeypatch.setattr(bots, "WORLDS", 2)  # whether its moves are legal, not how good
    play(fmt, [HARD, NORMAL, EASY][: Config(fmt).teams], 3, 2)


def test_the_bots_only_know_what_they_saw(monkeypatch):
    """The same table with the hidden cards dealt again gives the same move."""
    monkeypatch.setattr(bots, "WORLDS", 2)
    rng, checked = random.Random(5), 0
    hand = Hand(Config(), rng)
    while hand.to_act is not None:
        seat = hand.to_act
        if hand.phase != Phase.ANSWER:
            other = bots._deal_hidden(hand, seat, rng)
            assert other.hands[seat] == hand.hands[seat]
            assert [len(x) for x in other.hands] == [len(x) for x in hand.hands]
            everything = lambda h: Counter(x for cards in (*h.hands, h.stock) for x in cards)  # noqa: E731
            assert everything(other) == everything(hand)
            assert all(not Counter(hand.known[s]) - Counter(other.hands[s]) for s in range(4))
            for level in (NORMAL, EASY):
                assert said(other, level) == said(hand, level)
                checked += 1
        hand.play(seat, said(hand, NORMAL))
    assert checked > 40


def test_easy_only_wants_a_big_pile_and_wastes_jokers():
    small = table("Kp Kc 5p 6c 8d", pile="4c 4d Kd", down={9: "9p 9c 9d"})
    assert said(small, EASY).kind == "draw"
    assert said(small, NORMAL) == Move("take", (lay(13, "Kp Kc"),))
    mine = turn("5p 6c 8d Jt 2c", down={9: "9p 9c 9d"})
    assert said(mine, EASY) == Move("lay", (lay(9, "2c"),))
    assert said(mine, NORMAL).kind == "discard"


def test_a_joker_finishes_a_canasta():
    hand = turn("5p 6c 8d Jt 2c", down={9: "9p 9c 9d 9t 9p 9c"})
    assert said(hand, NORMAL) == Move("lay", (lay(9, "2c"),))


def test_normal_keeps_pairs_and_what_the_next_player_waits_for():
    hand = turn("Kp Kc 9d 5p 5c 6t", down={8: "8p 8c 8d"})
    hand.melds[1] = {9: Meld(9, cs("9p 9c 9t"))}
    assert {said(hand, NORMAL, seed) for seed in range(10)} == {Move("discard", card=c("6t"))}


def test_hard_stops_a_big_pile_with_a_black_three():
    hand = turn("3p Kp Kc 9d 5p 5c 6t", pile="4c Jd Qc Ap Kd 8t Qp")
    hand.melds[1] = {9: Meld(9, cs("9p 9c 9t"))}
    assert bots._throws(hand, 0, bots.STYLES[HARD], random.Random(1))[0] == c("3p")


def test_asks_a_partner_who_holds_many_cards():
    down = {9: "9p 9c 9d 9t 9p 9c 9d"}
    hand = turn("9t 5p", down=down)
    hand.hands[2] = cs("4p 4c 5c 6d 7t 8p Jc Qd")
    assert said(hand, NORMAL).kind == "ask"
    hand.play(0, Move("ask"))
    assert said(hand, NORMAL) == Move("answer", yes=True)  # 60 points: a yes
    assert said(hand, HARD).kind == "answer"  # which weighs the no too
    hand.hands[2] = cs("Ap Ac Ad * 7t 8p Jc Qd")
    assert said(hand, NORMAL) == Move("answer", yes=False)
    hand = turn("9t 5p", down=down)
    hand.hands[2] = cs("4p 4c")
    assert said(hand, NORMAL).kind == "cut"


def test_ends_the_hand_when_there_is_no_stock_and_nothing_to_take():
    hand = table("5p 6c 8d Jt", stock="")
    assert said(hand, NORMAL).kind == "finish"
