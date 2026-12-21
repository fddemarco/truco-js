"""Chinchón's rules (`app/chinchon/`), cited as (C5.2) from docs/reglamento-chinchon.md."""

import random

import pytest

from app.cards import Suit
from app.chinchon.cards import Card, Comodin, deck, order, points
from app.chinchon.game import (
    MENOS_DIEZ,
    ChinchonError,
    Config,
    Hand,
    Move,
    Partida,
    Phase,
)
from app.chinchon.melds import arrange, is_chinchon, is_escalera, is_pierna, lay_down, lay_off

N48 = order(48)
N40 = order(40)
J1, J2 = Comodin(1), Comodin(2)


def c(text: str) -> Card:
    """`"7o"` is the 7 de oro: e(spada), b(asto), o(ro), c(opa)."""
    suits = {"e": Suit.ESPADA, "b": Suit.BASTO, "o": Suit.ORO, "c": Suit.COPA}
    return Card(int(text[:-1]), suits[text[-1]])


def cs(text: str) -> list[Card]:
    return [c(t) for t in text.split()]


def test_the_decks():
    """(C1.1) 48 cards and two comodines, or 48, or 40 without 8s and 9s."""
    assert len(deck(50)) == 50 and deck(50).count(J1) == 1
    assert len(deck(48)) == 48 and not any(isinstance(x, Comodin) for x in deck(48))
    assert len(deck(40)) == 40 and all(x.number not in (8, 9) for x in deck(40))  # type: ignore[union-attr]


def test_card_points():
    """(C1.3) A loose card adds its number; a comodín 20."""
    assert points(c("12o")) == 12 and points(c("1e")) == 1 and points(J2) == 20


def test_piernas():
    """(C5.3, C5.4) Three or four of a number, one comodín at most."""
    assert is_pierna(cs("5o 5c 5e"))
    assert is_pierna([*cs("5o 5c 5e"), J1])
    assert is_pierna([*cs("5o 5c"), J1])
    assert not is_pierna([c("5o"), J1, J2])
    assert not is_pierna(cs("5o 5c"))
    assert not is_pierna(cs("5o 5c 6e"))


def test_escaleras():
    """(C5.2, C1.2, C5.4) In a row of one suit, the ace only at the bottom, one comodín."""
    assert is_escalera(cs("1o 2o 3o"), N48)
    assert is_escalera(cs("10o 11o 12o"), N48)
    assert not is_escalera(cs("11o 12o 1o"), N48)  # no wrap past the rey (C1.2)
    assert not is_escalera(cs("4o 5o 6c"), N48)
    assert is_escalera([c("4o"), J1, c("6o")], N48)  # a comodín in the gap
    assert is_escalera([c("11o"), c("12o"), J1], N48)  # at the bottom end: the 10
    assert not is_escalera([c("4o"), J1, J2, c("7o")], N48)
    assert not is_escalera([c("4o"), J1, c("7o")], N48)


def test_in_the_40_card_deck_the_10_follows_the_7():
    """(C1.2)"""
    assert is_escalera(cs("6b 7b 10b"), N40)
    assert not is_escalera(cs("6b 7b 10b"), N48)


def test_arrange_leaves_the_fewest_points():
    """(C6.2) The app lays a hand down the way that leaves the fewest points."""
    hand = cs("3o 4o 5o 5c 5e 12b 1c")
    laid = arrange(hand, N48)
    # The 5 de oro goes in the escalera or the pierna, not both: 3-4-5 oro and the 5s can't
    # both stand, so the best keeps one juego and leaves 12 + 1 + the other two.
    assert laid.points == min(12 + 1 + 5 + 5, 12 + 1 + 3 + 4)
    hand = cs("3o 4o 5o 6o 6c 6e 1c")
    assert arrange(hand, N48).points == 1


def test_arrange_uses_a_comodin_where_it_saves_most():
    laid = arrange([*cs("12o 12c 7b 9b 1e 2e"), J1], N48)
    # 12-12-comodín or 7-comodín-9: the pierna of reyes saves more.
    assert laid.points == 7 + 9 + 1 + 2


def test_chinchon():
    """(C7.3) Seven in one escalera without a comodín."""
    assert is_chinchon(cs("3c 4c 5c 6c 7c 8c 9c"), N48)
    assert not is_chinchon([*cs("3c 4c 5c 6c 7c 8c"), J1], N48)


def test_lay_off_on_other_juegos():
    """(C6.3) Cards go on juegos already down, escaleras growing a card at a time."""
    table = [cs("4o 5o 6o"), cs("9c 9e 9b")]
    laid = lay_off(table, cs("7o 8o 9o 2c"), N48)
    assert set(laid) == set(cs("7o 8o 9o"))
    assert table[0] == cs("4o 5o 6o 7o 8o 9o") or c("9o") in table[1]
    assert lay_off([cs("4o 5o 6o")], [J1], N48) == []  # never a comodín (C5.4)


def test_lay_down_combines_own_juegos_and_lay_offs():
    table = [cs("4o 5o 6o")]
    laid = lay_down(cs("7o 2b 2c 2e 11c 1b 3e"), table, N48)
    assert c("7o") in laid.laid_off
    assert laid.melds == [cs("2b 2c 2e")] or sorted(map(str, laid.melds[0])) == sorted(
        map(str, cs("2b 2c 2e"))
    )
    assert laid.points == 11 + 1 + 3
    assert len(table) == 2  # their pierna joined the table


def rigged(seed: int = 1, **config) -> Hand:
    return Hand(Config(**config), list(range(config.get("players", 2))), 1, random.Random(seed))


def test_the_deal():
    """(C3.1) Seven each, one card up as the pozo, the one after the dealer starts."""
    hand = rigged(players=3)
    assert [len(hand.hands[s]) for s in range(3)] == [7, 7, 7]
    assert len(hand.pozo) == 1 and len(hand.stock) == 50 - 21 - 1
    assert hand.to_act == 2 and hand.phase == Phase.DRAW


def test_draw_then_throw():
    """(C4.1, C4.2, C4.3) Draw from the mazo or the pozo, then throw another card."""
    hand = rigged()
    top = hand.pozo[-1]
    seat = hand.to_act
    assert seat is not None
    with pytest.raises(ChinchonError, match="draw a card first"):
        hand.play(seat, Move("tirar", card=hand.hands[seat][0]))
    hand.play(seat, Move("robar", "pozo"))
    assert top in hand.hands[seat] and len(hand.hands[seat]) == 8
    with pytest.raises(ChinchonError, match="took from the pozo"):
        hand.play(seat, Move("tirar", card=top))
    throw = next(x for x in hand.hands[seat] if hand.can_throw(x))
    hand.play(seat, Move("tirar", card=throw))
    assert hand.pozo[-1] == throw and hand.to_act != seat and hand.phase == Phase.DRAW


def test_a_comodin_is_never_thrown():
    """(C4.4)"""
    hand = rigged()
    seat = hand.to_act
    assert seat is not None
    hand.play(seat, Move("robar", "mazo"))
    hand.hands[seat][0] = J1
    assert Move("tirar", card=J1) not in hand.legal(seat)
    with pytest.raises(ChinchonError, match="comodín"):
        hand.play(seat, Move("tirar", card=J1))


def set_hand(hand: Hand, seat: int, cards) -> None:
    hand.hands[seat] = list(cards)
    hand.phase = Phase.DISCARD
    hand.to_act = seat


def test_a_cut_needs_five_points_or_less():
    """(C6.1)"""
    hand = rigged(deck=48)
    set_hand(hand, 0, cs("3o 4o 5o 7c 7e 7b 4b 12c"))
    assert hand.cut_with(0, c("12c")) is not None  # 4 loose
    assert hand.cut_with(0, c("4b")) is None  # 12 loose
    with pytest.raises(ChinchonError, match="too many"):
        hand.play(0, Move("cortar", card=c("4b")))


def test_a_cut_counts_everyone():
    """(C6.3, C7.1) The cutter's loose points, the others' after laying down and off."""
    hand = rigged(deck=48)
    set_hand(hand, 0, cs("3o 4o 5o 7c 7e 7b 4b 12c"))
    hand.hands[1] = cs("6o 7o 2c 9e 10e 11e 1b")
    hand.play(0, Move("cortar", card=c("12c")))
    assert hand.finished and hand.cutter == 0
    assert hand.points[0] == 4
    # Seat 1 lays 6-7 oro on the cutter's escalera and its 9-10-11 de espada down.
    assert hand.points[1] == 2 + 1


def test_menos_diez_and_its_option():
    """(C7.2) All seven in juegos: minus ten, or zero without the option."""
    for menos, expected in ((True, MENOS_DIEZ), (False, 0)):
        hand = rigged(deck=48, menos_diez=menos)
        set_hand(hand, 0, cs("3o 4o 5o 7c 7e 7b 7o 12c"))
        hand.play(0, Move("cortar", card=c("12c")))
        assert hand.points[0] == expected and not hand.chinchon


def test_chinchon_wins_the_partida():
    """(C7.3)"""
    p = Partida(Config(players=3, deck=48), random.Random(3))
    hand = p.deal()
    seat = hand.to_act
    assert seat is not None
    set_hand(hand, seat, cs("3c 4c 5c 6c 7c 8c 9c 1e"))
    hand.play(seat, Move("cortar", card=c("1e")))
    assert hand.chinchon
    p.close()
    assert p.finished and p.winner == seat


def test_a_chinchon_with_a_comodin_is_menos_diez():
    """(C7.3)"""
    hand = rigged()
    set_hand(hand, 0, [*cs("3c 4c 5c 6c 7c 8c 1e"), J1])
    hand.play(0, Move("cortar", card=c("1e")))
    assert not hand.chinchon and hand.points[0] == MENOS_DIEZ


def test_the_mazo_runs_out_twice():
    """(C7.4) The pozo becomes the mazo once; the second time the hand ends uncut."""
    hand = rigged(seed=5)
    rebuilt = False
    for _ in range(400):
        if hand.finished:
            break
        seat = hand.to_act
        assert seat is not None
        hand.play(seat, Move("robar", "mazo"))
        throw = next(x for x in hand.hands[seat] if hand.can_throw(x))
        hand.play(seat, Move("tirar", card=throw))
        rebuilt = rebuilt or hand.rebuilt
    assert rebuilt and hand.finished and hand.cutter is None
    assert set(hand.points) == {0, 1}


def closed(p: Partida, points: dict[int, int], cutter: int | None = None) -> None:
    hand = p.deal()
    hand.points = points
    hand.cutter = cutter
    hand.phase = Phase.OVER
    p.close()


def test_passing_the_limit_puts_a_player_out():
    """(C8.1, C9.1)"""
    p = Partida(Config(players=3, limit=100), random.Random(1))
    closed(p, {0: 100, 1: 30, 2: 0})
    assert not p.out  # 100 doesn't pass 100
    closed(p, {0: 1, 1: 30, 2: 0})
    assert p.out == {0} and not p.finished
    assert p.deal().seats == [1, 2]
    p.hand.points, p.hand.phase = {1: 80, 2: 0}, Phase.OVER  # type: ignore[union-attr]
    p.close()
    assert p.winner == 2


def test_reenganche_brings_a_player_back_once():
    """(C8.2) Back with the highest score of those still in, once."""
    p = Partida(Config(players=3, reenganche=True), random.Random(1))
    closed(p, {0: 101, 1: 40, 2: 70})
    assert not p.out and p.scores[0] == 70 and 0 in p.rejoined
    closed(p, {0: 40, 1: 0, 2: 0})
    assert p.out == {0}


def test_everyone_out_at_once_goes_to_the_fewest_points():
    """(C9.2)"""
    p = Partida(Config(players=2), random.Random(1))
    closed(p, {0: 120, 1: 110}, cutter=None)
    assert p.winner == 1


@pytest.mark.parametrize("players", [2, 3, 4])
@pytest.mark.parametrize("size", [40, 48, 50])
def test_whole_partidas_end(players, size):
    from app.chinchon.bots import ChinchonLevel, choose

    rng = random.Random(players * 100 + size)
    p = Partida(Config(players=players, deck=size), rng)
    for _ in range(60):
        if p.finished:
            break
        hand = p.deal()
        for _ in range(2000):
            if hand.finished:
                break
            seat = hand.to_act
            assert seat is not None
            hand.play(seat, choose(hand, seat, ChinchonLevel.NORMAL, rng))
        assert hand.finished
        p.close()
    assert p.finished and p.winner is not None
