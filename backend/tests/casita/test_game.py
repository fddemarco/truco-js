"""Casita robada's rules (docs/reglamento-casita-robada.md)."""

import random

import pytest

from app.cards import Suit
from app.casita.game import (
    TARGETS,
    Card,
    CasitaError,
    Config,
    Event,
    Hand,
    Move,
    MoveKind,
    Partida,
    most,
)

LEVANTAR, ROBAR, AGREGAR, TIRAR = MoveKind
SUITS = {"o": Suit.ORO, "c": Suit.COPA, "e": Suit.ESPADA, "b": Suit.BASTO}


def cards(codes: str) -> list[Card]:
    return [Card(int(c[:-1]), SUITS[c[-1]]) for c in codes.split()]


def card(code: str) -> Card:
    return cards(code)[0]


def hand(hands, table="", casitas=(), stock="", to_act=0) -> Hand:
    """A hand set as wanted, dealt by the last seat; a casita's last card is its top."""
    n = len(hands)
    h = Hand(Config(n), n - 1, random.Random(1))
    h.hands = [cards(x) for x in hands]
    h.table = cards(table)
    h.casitas = [cards(x) for x in casitas] or [[] for _ in range(n)]
    h.stock = cards(stock)
    h.seen = [*h.table, *(c for casita in h.casitas for c in casita)]
    h.to_act, h.events = to_act, []
    return h


def play_out(h: Hand, rng: random.Random) -> None:
    while not h.finished:
        h.play(h.to_act, rng.choice(h.legal(h.to_act)))


@pytest.mark.parametrize(("players", "deals"), [(2, 6), (3, 4), (4, 3)])
def test_the_deck_and_the_deals(players, deals):
    """(R1.1, R3.1, R3.2, R3.4)"""
    h = Hand(Config(players), 0, random.Random(3))
    assert [len(x) for x in h.hands] == [3] * players and len(h.table) == 4
    assert h.to_act == 1  # the one after the dealer
    everything = [*h.stock, *h.table, *(c for x in h.hands for c in x)]
    assert len(set(everything)) == 40 and {c.number for c in everything}.isdisjoint({8, 9})
    play_out(h, random.Random(1))
    reparto = [e for e in h.events if e.kind == "reparto"]
    assert len(reparto) == deals and [bool(e.cards) for e in reparto] == [True] + [False] * (
        deals - 1
    )
    assert h.stock == []


def test_a_card_takes_every_card_of_its_number():
    """(R4.1, R5.2, R1.2)"""
    h = hand(["7o 1c", "2c"], "7e 4b 7b")
    assert h.legal(0) == [Move(LEVANTAR, card("7o"))]
    h.play(0, Move(LEVANTAR, card("7o")))
    assert h.table == [card("4b")] and h.casitas[0] == cards("7e 7b 7o")
    assert h.top(0) == card("7o") and h.last_taker == 0 and h.to_act == 1
    assert h.events == [Event("levantar", 0, card("7o"), tuple(cards("7e 7b")))]


def test_a_card_steals_a_whole_casita():
    """(R4.2, R5.3)"""
    h = hand(["12o 1c", "2c"], "4b", ["5o 5c", "3o 3c 12e 12b"])
    h.play(0, Move(ROBAR, card("12o"), 1))
    assert h.casitas == [cards("5o 5c 3o 3c 12e 12b 12o"), []]
    assert h.top(1) is None and h.top(0) == card("12o") and h.last_taker == 0
    assert h.events[-1] == Event("robar", 0, card("12o"), target=1, number=4)


def test_only_the_top_can_be_stolen():
    """(R4.2, R5.2)"""
    h = hand(["3e 1c", "2c"], "4b", ["", "3o 3c 12e 12b"])
    assert {m.kind for m in h.legal(0)} == {TIRAR}


def test_a_card_can_go_on_ones_own_casita():
    """(R4.3): and it isn't taking, for the rest of the table (R6.2)."""
    h = hand(["5e 1c", "2c"], "4b", ["5o 5c", "3o 3c"])
    h.last_taker = 1
    assert h.legal(0) == [Move(AGREGAR, card("5e"))]
    h.play(0, Move(AGREGAR, card("5e")))
    assert h.casitas[0] == cards("5o 5c 5e") and h.last_taker == 1


def test_a_card_that_serves_for_more_does_one_thing():
    """(R4.5)"""
    h = hand(["5e", "2c", "3c"], "5b", ["5o", "", "5c"])
    e = card("5e")
    assert set(h.legal(0)) == {Move(LEVANTAR, e), Move(AGREGAR, e), Move(ROBAR, e, 2)}
    h.play(0, Move(ROBAR, e, 2))
    assert h.table == [card("5b")] and h.casitas == [cards("5o 5c 5e"), [], []]


def test_a_card_stays_on_the_table_only_when_nothing_can_be_taken():
    """(R4.4)"""
    h = hand(["7o 1c", "2c"], "7e")
    with pytest.raises(CasitaError, match="you must"):
        h.play(0, Move(TIRAR, card("1c")))
    h = hand(["6o 1c", "2c"], "7e")
    assert h.legal(0) == [Move(TIRAR, card("6o")), Move(TIRAR, card("1c"))]
    h.play(0, Move(TIRAR, card("1c")))
    assert h.table == cards("7e 1c") and h.last_taker is None


def test_moves_that_are_refused():
    h = hand(["7o 1c", "2c"], "7e", ["", "3c"])
    for seat, move, why in [
        (1, Move(TIRAR, card("2c")), "not your turn"),
        (0, Move(TIRAR, card("2c")), "don't have"),
        (0, Move(LEVANTAR, card("1c")), "doesn't match"),
        (0, Move(ROBAR, card("7o"), 1), "doesn't match"),
    ]:
        with pytest.raises(CasitaError, match=why):
            h.play(seat, move)
    assert h.legal(1) == []


def test_the_rest_goes_to_the_last_taker_and_the_most_cards_win():
    """(R6.1, R6.2, R6.3)"""
    h = hand(["7o", "2c"], "7e 4b 1o", ["", "3c 3o"])
    h.play(0, Move(LEVANTAR, card("7o")))
    h.play(1, Move(TIRAR, card("2c")))
    assert h.finished and h.to_act is None and h.table == []
    assert h.result.cards == (5, 2) and h.result.winner == 0 and h.top(0) == card("7o")
    resto, fin = h.events[-2:]
    assert resto == Event("resto", 0, cards=tuple(cards("4b 1o 2c")))
    assert fin == Event("fin_mano", points=(5, 2), winner=0)
    with pytest.raises(CasitaError, match="over"):
        h.play(0, Move(TIRAR, card("2c")))


def test_if_nobody_took_the_rest_is_nobodys():
    """(R6.2, R6.4)"""
    h = hand(["7o", "2c"], "4b")
    play_out(h, random.Random(1))
    assert h.result.cards == (0, 0) and h.result.winner is None and len(h.table) == 3


def test_a_tie_for_the_most_is_nobodys():
    """(R6.4)"""
    assert most([14, 14, 12]) is None and most([10, 14, 12]) == 1


def test_no_card_is_lost():
    for seed in range(60):
        rng = random.Random(seed)
        h = Hand(Config(2 + seed % 3), 0, rng)
        play_out(h, rng)
        assert sum(h.result.cards) + len(h.table) == 40 and len(set(h.seen)) == 40


@pytest.mark.parametrize("target", TARGETS)
def test_a_partida_is_won_by_hands(target):
    """(R7.1, R3.3, R6.4)"""
    rng = random.Random(5)
    p = Partida(Config(3, target), rng)
    dealers = []
    while not p.finished:
        play_out(p.deal(), rng)
        dealers.append(p.dealer)
        with_ties = sum(r.winner is not None for r in p.history)
        p.close()
        p.close()  # once is enough
        assert sum(p.score) == with_ties + (p.history[-1].winner is not None)
    assert p.score[p.winner] == target == max(p.score)
    assert all(b == (a + 1) % 3 for a, b in zip(dealers, dealers[1:], strict=False))
    with pytest.raises(CasitaError):
        p.deal()


def test_a_tied_hand_scores_nobody():
    """(R6.4)"""
    p = Partida(Config(2), random.Random(1), dealer=0)
    with pytest.raises(CasitaError, match="no finished"):
        p.close()
    p.deal()
    with pytest.raises(CasitaError, match="still"):
        p.deal()
    p.hand.hands, p.hand.table, p.hand.stock = [[], cards("6o")], [], []
    play_out(p.hand, random.Random(1))
    p.close()
    assert p.score == [0, 0] and not p.finished and p.deal()


@pytest.mark.parametrize("bad", [{"players": 1}, {"players": 5}, {"target": 4}])
def test_what_it_cant_be_played_with(bad):
    with pytest.raises(ValueError):
        Config(**bad)
