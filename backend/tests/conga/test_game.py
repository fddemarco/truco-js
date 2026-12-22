"""Conga's rules (`app/conga/`), cited as (K6.2) from docs/reglamento-conga.md: what it
changes of chinchón, whose own rules are tested in tests/chinchon/."""

import random

import pytest

from app.chinchon.cards import Comodin, order, points
from app.chinchon.game import ChinchonError, Event, Move, Phase
from app.chinchon.melds import arrange, is_chinchon, is_escalera
from app.conga.game import AS_DE_OROS, LIMITS, Config, Hand, Partida
from tests.chinchon.test_game import c, cs

AS = AS_DE_OROS
J1, J2 = Comodin(1, 25), Comodin(2, 25)


def deal(players: int = 2, seed: int = 1, scores=None, **options) -> Hand:
    seats = list(range(players))
    config = Config(players=players, **options)
    return Hand(config, seats, players - 1, random.Random(seed), scores=scores or {})


def ready(cards: list, scores=None, **options) -> Hand:
    """Two players, past the first round: seat 0 holds these eight cards and may cut."""
    hand = deal(scores=scores, **options)
    hand.events += [Event("tirar", s) for s in hand.seats]
    hand.hands[0], hand.to_act, hand.phase = list(cards), 0, Phase.DISCARD
    hand.pozo = [c("12b")]
    return hand


def test_the_as_de_oros_is_the_comodin():
    """(K1.1, K5.3) In 40 and 48 cards; with 50 it is a plain card beside two comodines."""
    for size in (40, 48):
        cards = Config(deck=size).cards()
        assert len(cards) == size and cards.count(AS) == 1 and c("1o") not in cards
    cards = Config(deck=50).cards()
    assert len(cards) == 50 and c("1o") in cards and cards[-2:] == [J1, J2]
    assert is_escalera([AS, *cs("6b 10b")], order(40))
    assert not is_chinchon([AS, *cs("2o 3o 4o 5o 6o 7o")], order(40))


def test_a_loose_comodin_counts_25():
    """(K1.3)"""
    assert points(AS) == points(J1) == 25
    assert arrange([AS, *cs("2c 12e")], order(40)).points == 39
    assert str(AS) == str(c("1o"))


@pytest.mark.parametrize("players", [2, 3, 4])
def test_the_mano_opens_with_eight_cards(players):
    """(K3.2) No card is turned up: the mano's throw starts the pozo."""
    hand = deal(players)
    assert [len(hand.hands[s]) for s in hand.seats] == [8] + [7] * (players - 1)
    assert hand.pozo == [] and len(hand.stock) == 40 - 7 * players - 1
    assert hand.to_act == 0 and hand.opening
    assert {m.kind for m in hand.legal(0)} == {"tirar"}
    with pytest.raises(ChinchonError, match="already drew"):
        hand.play(0, Move("robar", "mazo"))
    thrown = next(x for x in hand.hands[0] if hand.can_throw(x))
    hand.play(0, Move("tirar", card=thrown))
    assert hand.pozo == [thrown] and hand.to_act == 1 and not hand.opening
    assert hand.legal(1) == [Move("robar", "mazo"), Move("robar", "pozo")]


CUTTABLE = "2c 3c 4c 7e 7b 7c 1e 12e"  # the rey face down leaves the ace: 1 point


def test_nobody_cuts_in_the_first_round():
    """(K6.2) Not before everyone has thrown a card."""
    hand = deal()
    hand.hands[0] = cs(CUTTABLE)
    assert hand.no_cut(0) == "vuelta" and hand.cut_with(0, c("12e")) is None
    with pytest.raises(ChinchonError, match="first round"):
        hand.play(0, Move("cortar", card=c("12e")))
    hand.play(0, Move("tirar", card=c("12e")))
    hand.hands[1] = cs("2b 3b 4b 6e 6b 6c 1b")
    hand.play(1, Move("robar", "pozo"))
    assert hand.no_cut(1) == "vuelta"  # seat 1 has yet to throw its first
    hand.stock[-1] = c("11e")
    hand.play(1, Move("tirar", card=c("1b")))
    hand.play(0, Move("robar", "mazo"))
    assert hand.no_cut(0) is None
    hand.play(0, Move("cortar", card=c("11e")))
    assert hand.points[0] == 1


def test_no_cut_holding_both_comodines():
    """(K6.3)"""
    hand = ready([J1, J2, *cs("2c 3c 7e 7b 1e 12e")], deck=50)
    assert hand.no_cut(0) == "comodines"
    with pytest.raises(ChinchonError, match="both comodines"):
        hand.play(0, Move("cortar", card=c("12e")))
    hand = ready([J1, *cs("4c 2c 3c 7e 7b 1e 12e")], deck=50)
    assert hand.no_cut(0) is None and Move("cortar", card=c("12e")) in hand.legal(0)


def test_no_cut_that_ends_over_the_limit():
    """(K6.4) At 100 one point is too many, and a menos diez isn't."""
    hand = ready(cs(CUTTABLE), scores={0: 100, 1: 0})
    assert hand.no_cut(0) == "limite"
    with pytest.raises(ChinchonError, match="over the limit"):
        hand.play(0, Move("cortar", card=c("12e")))
    assert ready(cs(CUTTABLE), scores={0: 99, 1: 0}).no_cut(0) is None
    clean = ready(cs("2c 3c 4c 5c 7e 7b 7c 12e"), scores={0: 100, 1: 0})
    assert clean.no_cut(0) is None
    clean.play(0, Move("cortar", card=c("12e")))
    assert clean.points[0] == -10


def test_too_many_points_is_chinchons_own_refusal():
    """(K6.1)"""
    hand = ready(cs("2c 3c 4c 7e 7b 10c 6e 12e"))
    assert hand.no_cut(0) is None
    with pytest.raises(ChinchonError, match="too many points"):
        hand.play(0, Move("cortar", card=c("12e")))


def test_cards_are_laid_off_after_a_cut_with_something_loose():
    """(K6.5) The 5 grows the cutter's escalera."""
    hand = ready(cs(CUTTABLE))
    hand.hands[1] = cs("5c 12b 2e 3e 4e 5e 6e")
    hand.play(0, Move("cortar", card=c("12e")))
    assert hand.laid[1].laid_off == cs("5c") and hand.points == {0: 1, 1: 12}


def test_nothing_is_laid_off_after_a_menos_diez():
    """(K6.6) The others only lay down their own juegos."""
    hand = ready(cs("2c 3c 4c 7e 7b 7c 7o 12e"))
    hand.hands[1] = cs("5c 12b 2e 3e 4e 5e 6e")
    hand.play(0, Move("cortar", card=c("12e")))
    assert hand.points == {0: -10, 1: 17}  # (K7.2)
    assert hand.laid[1].laid_off == [] and hand.laid[1].loose == cs("5c 12b")


def partida_with(cards: list, scores: list[int]) -> Partida:
    p = Partida(Config(players=len(scores)), random.Random(3), dealer=len(scores) - 1)
    p.scores = list(scores)
    hand = p.deal()
    assert isinstance(hand, Hand)
    hand.events += [Event("tirar", s) for s in hand.seats]
    hand.hands[0] = list(cards)
    return p


def test_a_conga_wins_the_partida():
    """(K7.3) From any score; with the comodín it is a menos diez."""
    p = partida_with(cs("2c 3c 4c 5c 6c 7c 10c 12e"), [90, 0])
    assert p.hand is not None
    p.hand.play(0, Move("cortar", card=c("12e")))
    p.close()
    assert p.hand.chinchon and p.winner == 0
    p = partida_with([AS, *cs("3c 4c 5c 6c 7c 10c 12e")], [90, 0])
    assert p.hand is not None
    p.hand.play(0, Move("cortar", card=c("12e")))
    p.close()
    assert not p.hand.chinchon and p.scores[0] == 80 and p.winner is None


def test_reenganche_is_the_usual_and_needs_two_still_in():
    """(K8.2)"""
    three = partida_with(cs(CUTTABLE), [50, 99, 0])
    assert three.hand is not None
    three.hand.hands.update({1: cs("12b 11e 2e 4e 6b 10o 5e"), 2: cs("2b 3b 4b 5b 6e 6o 6c")})
    three.hand.play(0, Move("cortar", card=c("12e")))
    three.close()
    assert three.winner is None and three.rejoined == {1} and three.scores[1] == 51
    two = partida_with(cs(CUTTABLE), [50, 99])
    assert two.hand is not None
    two.hand.hands[1] = cs("12b 11e 2e 4e 6b 10o 5e")
    two.hand.play(0, Move("cortar", card=c("12e")))
    two.close()
    assert two.winner == 0


def test_the_limits():
    """(K8.1)"""
    assert Config().limit == 100 and LIMITS == (70, 100, 150)
    for limit in LIMITS:
        Config(limit=limit)
    with pytest.raises(ValueError, match="limit"):
        Config(limit=101)


def test_the_hand_knows_the_scores_it_starts_with():
    p = Partida(Config(players=2), random.Random(1))
    p.scores = [30, 98]
    hand = p.deal()
    assert isinstance(hand, Hand) and hand.scores == {0: 30, 1: 98}
