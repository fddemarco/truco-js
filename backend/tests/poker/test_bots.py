"""Hold'em's server bots (`app/poker/bots.py`): legal, blind to what they can't see, and each
level stronger than the one below."""

import random
from copy import deepcopy

import pytest

from app.cards.english import english_deck
from app.poker.bots import ANYTHING, PokerLevel, Range, chance, choose, equity, ranges, strength
from app.poker.game import IGUALAR, IRSE, PASAR, Config, Partida
from app.poker.hands import index
from app.poker.preflop import STRENGTH
from tests.poker.test_game import deal, play, to
from tests.poker.test_hands import cards


def partida(levels, seed) -> int:
    """Who wins a partida between these levels."""
    rng = random.Random(seed)
    p = Partida(Config(len(levels), 1000, 4), rng)
    while not p.finished:
        hand = p.deal()
        while not hand.finished:
            if hand.due:
                hand.advance()
            else:
                hand.play(hand.to_act, choose(hand, hand.to_act, levels[hand.to_act], rng))
        p.close()
    assert p.winner is not None
    return p.winner


def test_every_level_plays_whole_partidas():
    """The engine refuses anything illegal, so finishing is the test."""
    for seed in range(6):
        partida([*PokerLevel, *PokerLevel][: 2 + seed % 5], seed)


@pytest.mark.parametrize(
    ("better", "worse"),
    [(PokerLevel.NORMAL, PokerLevel.FACIL), (PokerLevel.DIFICIL, PokerLevel.NORMAL)],
)
def test_each_level_beats_the_one_below(better, worse):
    games = 60
    won = sum(partida([better, worse], s) == 0 for s in range(games // 2))
    won += sum(partida([worse, better], s) == 1 for s in range(games // 2))
    assert won > 0.55 * games


@pytest.mark.parametrize("level", PokerLevel)
def test_a_bot_only_knows_what_its_seat_sees(level):
    """The same choice whatever the others hold and whatever comes next."""
    for seed in range(12):
        hand = deal([1000] * 3)
        rng = random.Random(seed)
        play(hand, to(60), IGUALAR, IGUALAR)
        other = deepcopy(hand)
        seat = other.to_act
        assert seat is not None
        hidden = [c for c in english_deck() if c not in (*other.holes[seat], *other.board)]
        rng.shuffle(hidden)
        for s in other.holes:
            if s != seat:
                other.holes[s] = (hidden.pop(), hidden.pop())
        other.deck = hidden
        pair = [choose(h, seat, level, random.Random(seed)) for h in (hand, other)]
        assert pair[0] == pair[1]


def test_the_starting_hands():
    assert len(STRENGTH) == 169 and max(STRENGTH.values()) == 1.0
    aces, suited, off = (
        strength(*(index(c) for c in cards(codes))) for codes in ("As Ah", "Kh Ah", "Kd Ah")
    )
    assert aces < suited < off < 0.06 < strength(*(index(c) for c in cards("7s 2h")))


def test_equity():
    rng = random.Random(2)
    aces = tuple(cards("As Ah"))
    alone = equity(aces, [], [ANYTHING], rng, 1500)
    assert 0.81 < alone < 0.89  # 85% against one unknown hand
    assert equity(aces, [], [ANYTHING] * 4, rng, 1500) < alone - 0.2
    nuts = cards("Ks Qs Js Ts 2h")
    assert equity(aces, nuts, [ANYTHING], rng, 50) == 1.0
    kings = tuple(cards("Kd Kc"))
    assert equity(kings, [], [Range(0.03)], rng, 1500) < equity(kings, [], [ANYTHING], rng, 1500)


def test_a_dificil_bot_reads_the_bets():
    hand = deal([1000] * 4)
    play(hand, to(60), IRSE, IGUALAR, IGUALAR)
    assert hand.street == "flop"
    before = ranges(hand, 1)
    # 3 raised, 2 called: both hold something, the one who raised something better
    assert [r.picks for r in before] == [1, 1]
    assert before[1].share < before[0].share < 1
    play(hand, PASAR, PASAR, to(100))
    after = ranges(hand, 1)
    assert after[1].picks > 1 and after[0] == before[0]


def test_a_bet_makes_the_same_hand_worth_less():
    board = "9h 6d 2c Ks 4h"
    checked = deal([1000] * 2, ["8s 9s", "As Ah"], board)
    play(checked, IGUALAR, PASAR, PASAR)
    bet = deal([1000] * 2, ["8s 9s", "As Ah"], board)
    play(bet, IGUALAR, PASAR, to(40))
    after, before = (chance(h, 0, random.Random(1), 4000) for h in (bet, checked))
    assert after < before - 0.03


@pytest.mark.parametrize("level", [PokerLevel.NORMAL, PokerLevel.DIFICIL])
def test_the_obvious_moves(level):
    aces = deal([1000] * 3, ["8d 3c", "9d 2c", "As Ah"])
    assert choose(aces, 0, level, random.Random(1)).kind == "apostar"
    junk = deal([1000] * 6, ["As Ah", "Ks Kh", "7d 2c", "Qs Qh", "Js Jh", "Ts Th"])
    assert junk.to_act == 3 and choose(junk, 3, level, random.Random(1)) == IRSE
    # The best hand there is, on the river, against a bet: it never folds.
    nuts = deal([1000] * 2, ["Ah Kh", "8d 3c"], "Qh Jh Th 2c 2d")
    play(nuts, IGUALAR, PASAR, PASAR, PASAR, PASAR, PASAR, to(200))
    assert choose(nuts, 0, level, random.Random(1)).kind == "apostar"
