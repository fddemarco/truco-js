"""Escoba de 15's engine, by rule (docs/rulebook-escoba-15.md)."""

import random

import pytest

from app.cards import Suit
from app.escoba.cards import SEVEN_OF_COINS, Card, seventy, value
from app.escoba.game import (
    Config,
    Count,
    EscobaError,
    EscobaFormat,
    Hand,
    Match,
    Move,
    captures,
    count,
)

COIN = Suit.COIN


def card(text: str) -> Card:
    n, s = text.split("-")
    return Card(int(n), Suit(s))


def cards(*texts: str) -> list[Card]:
    return [card(t) for t in texts]


def hand_with(table: list[Card], hands: list[list[Card]], fmt=EscobaFormat.HEADS_UP) -> Hand:
    """A hand mid-deal with a set table and hands; the stock is whatever is left."""
    h = Hand(Config(fmt), dealer=len(hands) - 1, rng=random.Random(0))
    used = set(table) | {c for hh in hands for c in hh}
    h.stock = [c for c in h.stock + h.table + [c for hh in h.hands for c in hh] if c not in used]
    h.table, h.hands = list(table), [list(x) for x in hands]
    h.piles = [[] for _ in range(h.config.teams)]
    h.escobas = [0] * h.config.teams
    h.events, h.last_taker, h.to_act = [], None, 0
    return h


def test_values_add_figures_as_8_9_10():
    """(E1.2) jack 8, knight 9, king 10; the others their number."""
    assert [value(Card(n, COIN)) for n in (1, 7, 10, 11, 12)] == [1, 7, 8, 9, 10]


def test_captures_find_every_set_that_makes_15():
    """(E5.2) every combination of table cards that sums 15 with the card played."""
    table = cards("5-coin", "3-cup", "2-club", "7-sword")
    found = captures(card("10-coin"), table)  # the jack is 8: needs 7
    assert {frozenset(f) for f in found} == {
        frozenset(cards("7-sword")),
        frozenset(cards("5-coin", "2-club")),
    }
    assert captures(card("1-coin"), cards("1-cup", "2-cup")) == []


def test_the_deal_gives_three_each_and_four_to_the_table():
    """(E3.1) three cards each, four face up; the hand (right of the dealer) plays first."""
    h = Hand(Config(EscobaFormat.FOUR), dealer=2, rng=random.Random(5))
    assert [len(x) for x in h.hands] == [3, 3, 3, 3]
    assert len(h.table) + len(h.piles[2]) == 4  # unless the opening cards lifted them (E4)
    assert len(h.stock) == 40 - 12 - 4
    assert h.to_act == 3


def test_a_card_that_can_lift_must_lift():
    """(E5.2) a card that makes 15 must take; (E5.3) one that can't stays on the table."""
    h = hand_with(cards("7-coin", "4-cup"), [cards("10-coin", "1-cup", "3-coin"), cards("2-coin")])
    legal = h.legal(0)
    assert Move(card("10-coin"), (card("7-coin"),)) in legal
    assert Move(card("10-coin")) not in legal
    assert Move(card("1-cup")) in legal
    with pytest.raises(EscobaError, match="must take"):
        h.play(0, Move(card("10-coin")))
    with pytest.raises(EscobaError, match="15"):
        h.play(0, Move(card("3-coin"), (card("4-cup"),)))
    h.play(0, Move(card("1-cup")))
    assert card("1-cup") in h.table and h.to_act == 1


def test_clearing_the_table_is_an_escoba():
    """(E6.1) lifting every table card scores an escoba."""
    h = hand_with(cards("5-coin", "3-cup"), [cards("7-coin", "1-cup", "2-coin"), cards("2-cup")])
    h.play(0, Move(card("7-coin"), (card("5-coin"), card("3-cup"))))
    assert h.table == [] and h.escobas == [1, 0]
    assert h.events[-1].escoba and h.last_taker == 0


@pytest.mark.parametrize(("table", "escoba"), [(("1-coin", "2-cup", "5-coin", "7-sword"), 1)])
def test_a_opening_cards_of_15_is_the_dealers_escoba(table, escoba):
    """(E4.1) four table cards that make 15 go to the dealer as an escoba."""
    rng = random.Random(0)
    h = Hand(Config(EscobaFormat.HEADS_UP), dealer=1, rng=rng)
    h.table, h.piles, h.escobas = cards(*table), [[], []], [0, 0]
    h._opening_cards()
    assert h.table == [] and h.escobas == [0, escoba] and len(h.piles[1]) == 4


def test_a_opening_cards_of_30_goes_to_the_dealer_without_escoba():
    """(E4.2) a double 15 «no tendrá value»: the dealer lifts it, no escoba."""
    h = Hand(Config(EscobaFormat.HEADS_UP), dealer=0, rng=random.Random(0))
    h.table, h.piles, h.escobas = cards("12-coin", "12-cup", "5-coin", "5-cup"), [[], []], [0, 0]
    h._opening_cards()
    assert h.table == [] and h.escobas == [0, 0] and len(h.piles[0]) == 4
    assert h.events[-1].kind == "opening_cards" and not h.events[-1].escoba


def test_the_rest_goes_to_the_last_taker():
    """(E7.2) the cards left on the table go to whoever lifted last; not an escoba."""
    h = hand_with(cards("7-coin", "4-cup"), [cards("10-coin"), cards("2-coin")])
    h.stock = []
    h.play(0, Move(card("10-coin"), (card("7-coin"),)))
    h.play(1, Move(card("2-coin")))
    assert h.finished
    assert sorted(h.piles[0], key=str) == sorted(
        cards("10-coin", "7-coin", "4-cup", "2-coin"), key=str
    )
    assert h.escobas == [0, 0]
    assert [e.kind for e in h.events[-2:]] == ["rest", "hand_end"]


def test_seventy_takes_the_best_card_of_each_suit():
    """(E8.4) 7 = 21, 6 = 18, as = 16 ... figures 10; a suit missing: no seventy."""
    assert seventy(cards("7-coin", "7-cup", "7-sword", "12-club")) == 73
    assert seventy(cards("6-coin", "6-cup", "6-sword", "7-club")) == 75
    assert seventy(cards("7-coin", "7-cup", "1-cup")) is None


def test_the_count():
    """(E8.1-E8.6) cards, coins, the seven of coins, the setenta and escobas; ties score nothing."""
    a = cards(
        "7-coin", "6-coin", "5-coin", "4-coin", "3-coin", "2-coin", "1-cup", "1-sword", "1-club"
    )
    b = cards("7-cup", "7-sword", "7-club", "1-coin", "10-coin")
    assert count([a, b], [2, 0]) == [
        Count(cards=1, coins=1, seven=1, seventy=0, escobas=2),
        Count(cards=0, coins=0, seven=0, seventy=1, escobas=0),
    ]  # seventy: a has 21 + 16 + 16 + 16 = 69, b has 16 + 21 + 21 + 21 = 79
    four_sevens = cards("7-coin", "7-cup", "7-sword", "7-club")
    assert (
        count([four_sevens, cards("6-coin", "6-cup", "6-sword", "6-club", "1-coin")], [0, 0])[
            0
        ].seventy
        == 1
    )  # all four sevens take it outright (E8.4)
    assert count([cards("1-coin"), cards("1-cup")], [0, 0])[0].cards == 0  # a tie (E8.6)


def test_four_players_in_pairs_share_a_pile():
    """(E2.1) partners across: seats 0 and 2 lift into one pile."""
    cfg = Config(EscobaFormat.PAIRS)
    assert [cfg.team_of(s) for s in range(4)] == [0, 1, 0, 1]
    assert Config(EscobaFormat.THREE).teams == 3


def test_targets_are_15_21_or_30():
    """(E9.1)"""
    with pytest.raises(ValueError):
        Config(target=20)


def play_out(p: Match, rng: random.Random) -> None:
    h = p.deal()
    while not h.finished:
        assert h.to_act is not None
        h.play(h.to_act, rng.choice(h.legal(h.to_act)))
    p.close()


@pytest.mark.parametrize("fmt", list(EscobaFormat))
def test_whole_matches_deal_every_card_and_reach_the_target(fmt):
    """(E3.2) every card is dealt and ends in a pile; (E9.2) the match ends at the target
    with one winner; (E3.3) the deal moves to the right."""
    for seed in range(5):
        rng = random.Random(seed)
        p = Match(Config(fmt, target=15), rng)
        dealers = []
        while not p.finished:
            play_out(p, rng)
            dealers.append(p.dealer)
            h = p.hand
            assert h is not None
            assert sum(len(x) for x in h.piles) == 40 and not h.table
        assert max(p.score) >= 15 and p.score.count(max(p.score)) == 1
        assert p.winner == p.score.index(max(p.score))
        n = Config(fmt).players
        assert all((b - a) % n == 1 for a, b in zip(dealers, dealers[1:], strict=False))


def test_a_tie_at_the_top_plays_another_hand():
    """(E9.3) both at the target with equal points: no winner yet."""
    p = Match(Config(EscobaFormat.HEADS_UP, target=15), random.Random(1))
    p.hand = Hand(p.config, 0, random.Random(1))
    p.hand.result = [Count(escobas=15), Count(escobas=15)]
    p.close()
    assert p.score == [15, 15] and not p.finished


def test_the_seven_of_coins():
    assert Card(7, COIN) == SEVEN_OF_COINS
