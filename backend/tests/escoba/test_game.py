"""Escoba de 15's engine, by rule (docs/reglamento-escoba-15.md)."""

import random

import pytest

from app.cards import Suit
from app.escoba.cards import SIETE_DE_ORO, Card, setenta, value
from app.escoba.game import (
    Config,
    Count,
    EscobaError,
    EscobaFormat,
    Hand,
    Move,
    Partida,
    captures,
    count,
)

ORO = Suit.ORO


def card(text: str) -> Card:
    n, s = text.split("-")
    return Card(int(n), Suit(s))


def cards(*texts: str) -> list[Card]:
    return [card(t) for t in texts]


def hand_with(table: list[Card], hands: list[list[Card]], fmt=EscobaFormat.MANO_A_MANO) -> Hand:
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
    """(E1.2) sota 8, caballo 9, rey 10; the others their number."""
    assert [value(Card(n, ORO)) for n in (1, 7, 10, 11, 12)] == [1, 7, 8, 9, 10]


def test_captures_find_every_set_that_makes_15():
    """(E5.2) every combination of table cards that sums 15 with the card played."""
    table = cards("5-oro", "3-copa", "2-basto", "7-espada")
    found = captures(card("10-oro"), table)  # the sota is 8: needs 7
    assert {frozenset(f) for f in found} == {
        frozenset(cards("7-espada")),
        frozenset(cards("5-oro", "2-basto")),
    }
    assert captures(card("1-oro"), cards("1-copa", "2-copa")) == []


def test_the_deal_gives_three_each_and_four_to_the_table():
    """(E3.1) three cards each, four face up; the mano (right of the dealer) plays first."""
    h = Hand(Config(EscobaFormat.CUATRO), dealer=2, rng=random.Random(5))
    assert [len(x) for x in h.hands] == [3, 3, 3, 3]
    assert len(h.table) + len(h.piles[2]) == 4  # unless the muestra lifted them (E4)
    assert len(h.stock) == 40 - 12 - 4
    assert h.to_act == 3


def test_a_card_that_can_lift_must_lift():
    """(E5.2) a card that makes 15 must take; (E5.3) one that can't stays on the table."""
    h = hand_with(cards("7-oro", "4-copa"), [cards("10-oro", "1-copa", "3-oro"), cards("2-oro")])
    legal = h.legal(0)
    assert Move(card("10-oro"), (card("7-oro"),)) in legal
    assert Move(card("10-oro")) not in legal
    assert Move(card("1-copa")) in legal
    with pytest.raises(EscobaError, match="must take"):
        h.play(0, Move(card("10-oro")))
    with pytest.raises(EscobaError, match="15"):
        h.play(0, Move(card("3-oro"), (card("4-copa"),)))
    h.play(0, Move(card("1-copa")))
    assert card("1-copa") in h.table and h.to_act == 1


def test_clearing_the_table_is_an_escoba():
    """(E6.1) lifting every table card scores an escoba."""
    h = hand_with(cards("5-oro", "3-copa"), [cards("7-oro", "1-copa", "2-oro"), cards("2-copa")])
    h.play(0, Move(card("7-oro"), (card("5-oro"), card("3-copa"))))
    assert h.table == [] and h.escobas == [1, 0]
    assert h.events[-1].escoba and h.last_taker == 0


@pytest.mark.parametrize(("table", "escoba"), [(("1-oro", "2-copa", "5-oro", "7-espada"), 1)])
def test_a_muestra_of_15_is_the_dealers_escoba(table, escoba):
    """(E4.1) four table cards that make 15 go to the dealer as an escoba."""
    rng = random.Random(0)
    h = Hand(Config(EscobaFormat.MANO_A_MANO), dealer=1, rng=rng)
    h.table, h.piles, h.escobas = cards(*table), [[], []], [0, 0]
    h._muestra()
    assert h.table == [] and h.escobas == [0, escoba] and len(h.piles[1]) == 4


def test_a_muestra_of_30_goes_to_the_dealer_without_escoba():
    """(E4.2) a double 15 «no tendrá valor»: the dealer lifts it, no escoba."""
    h = Hand(Config(EscobaFormat.MANO_A_MANO), dealer=0, rng=random.Random(0))
    h.table, h.piles, h.escobas = cards("12-oro", "12-copa", "5-oro", "5-copa"), [[], []], [0, 0]
    h._muestra()
    assert h.table == [] and h.escobas == [0, 0] and len(h.piles[0]) == 4
    assert h.events[-1].kind == "muestra" and not h.events[-1].escoba


def test_the_rest_goes_to_the_last_taker():
    """(E7.2) the cards left on the table go to whoever lifted last; not an escoba."""
    h = hand_with(cards("7-oro", "4-copa"), [cards("10-oro"), cards("2-oro")])
    h.stock = []
    h.play(0, Move(card("10-oro"), (card("7-oro"),)))
    h.play(1, Move(card("2-oro")))
    assert h.finished
    assert sorted(h.piles[0], key=str) == sorted(
        cards("10-oro", "7-oro", "4-copa", "2-oro"), key=str
    )
    assert h.escobas == [0, 0]
    assert [e.kind for e in h.events[-2:]] == ["resto", "fin_mano"]


def test_setenta_takes_the_best_card_of_each_suit():
    """(E8.4) 7 = 21, 6 = 18, as = 16 ... figures 10; a suit missing: no setenta."""
    assert setenta(cards("7-oro", "7-copa", "7-espada", "12-basto")) == 73
    assert setenta(cards("6-oro", "6-copa", "6-espada", "7-basto")) == 75
    assert setenta(cards("7-oro", "7-copa", "1-copa")) is None


def test_the_count():
    """(E8.1-E8.6) cartas, oros, siete de oro, setenta and escobas; ties score nothing."""
    a = cards("7-oro", "6-oro", "5-oro", "4-oro", "3-oro", "2-oro", "1-copa", "1-espada", "1-basto")
    b = cards("7-copa", "7-espada", "7-basto", "1-oro", "10-oro")
    assert count([a, b], [2, 0]) == [
        Count(cartas=1, oros=1, siete=1, setenta=0, escobas=2),
        Count(cartas=0, oros=0, siete=0, setenta=1, escobas=0),
    ]  # setenta: a has 21 + 16 + 16 + 16 = 69, b has 16 + 21 + 21 + 21 = 79
    four_sevens = cards("7-oro", "7-copa", "7-espada", "7-basto")
    assert (
        count([four_sevens, cards("6-oro", "6-copa", "6-espada", "6-basto", "1-oro")], [0, 0])[
            0
        ].setenta
        == 1
    )  # all four sevens take it outright (E8.4)
    assert count([cards("1-oro"), cards("1-copa")], [0, 0])[0].cartas == 0  # a tie (E8.6)


def test_four_players_in_pairs_share_a_pile():
    """(E2.1) partners across: seats 0 and 2 lift into one pile."""
    cfg = Config(EscobaFormat.PAREJAS)
    assert [cfg.team_of(s) for s in range(4)] == [0, 1, 0, 1]
    assert Config(EscobaFormat.TRES).teams == 3


def test_targets_are_15_21_or_30():
    """(E9.1)"""
    with pytest.raises(ValueError):
        Config(target=20)


def play_out(p: Partida, rng: random.Random) -> None:
    h = p.deal()
    while not h.finished:
        assert h.to_act is not None
        h.play(h.to_act, rng.choice(h.legal(h.to_act)))
    p.close()


@pytest.mark.parametrize("fmt", list(EscobaFormat))
def test_whole_partidas_deal_every_card_and_reach_the_target(fmt):
    """(E3.2) every card is dealt and ends in a pile; (E9.2) the partida ends at the target
    with one winner; (E3.3) the deal moves to the right."""
    for seed in range(5):
        rng = random.Random(seed)
        p = Partida(Config(fmt, target=15), rng)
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
    p = Partida(Config(EscobaFormat.MANO_A_MANO, target=15), random.Random(1))
    p.hand = Hand(p.config, 0, random.Random(1))
    p.hand.result = [Count(escobas=15), Count(escobas=15)]
    p.close()
    assert p.score == [15, 15] and not p.finished


def test_the_siete_de_oro():
    assert Card(7, ORO) == SIETE_DE_ORO
