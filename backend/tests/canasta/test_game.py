"""Canasta's rules (docs/reglamento-canasta.md, cited as (T5.2))."""

import random
from collections import Counter

import pytest

from app.canasta.cards import Joker, card, full_deck, is_red_three, is_wild, value
from app.canasta.game import (
    CanastaError,
    CanastaFormat,
    Config,
    Hand,
    Move,
    Partida,
    Phase,
    minimum,
)
from app.canasta.melds import Lay, Meld, opening, way_out

SUITS = {"p": "spade", "c": "heart", "d": "diamond", "t": "club"}
FACES = {"A": 1, "J": 11, "Q": 12, "K": 13}


def c(code):
    """`Kp`: the K of picas (spades); c hearts, d diamonds, t clubs; `*`: a joker."""
    if code == "*":
        return Joker(1)
    return card(FACES.get(code[:-1]) or int(code[:-1]), SUITS[code[-1]])


def cs(codes):
    return [c(x) for x in codes.split()]


def lay(number, codes):
    return Lay(number, tuple(cs(codes)))


def table(mine, fmt="parejas", pozo="9p", mazo="4p 5p 6p 7p 8p Jp", down=None, score=None):
    """Seat 0 to act with the cards `mine`; the others hold black threes and fours, and
    `down` are its side's juegos."""
    config = Config(CanastaFormat(fmt))
    hand = Hand(config, random.Random(1), 0, score or [0] * config.teams)
    hand.hands = [cs(mine), *(cs("3p 4c 4t") for _ in range(config.players - 1))]
    hand.pozo, hand.mazo = cs(pozo), cs(mazo)[::-1]
    hand.red_threes = [[] for _ in range(config.teams)]
    hand.melds[0] = {n: Meld(n, cs(codes)) for n, codes in (down or {}).items()}
    hand.events = []
    return hand


def turn(mine, **options):
    """The same after drawing, before anything goes down."""
    hand = table(mine, **options)
    hand.phase = Phase.JUGAR
    return hand


def kinds(hand):
    return [e.kind for e in hand.events]


# --- T1: the cards ------------------------------------------------------------------------


def test_the_deck_and_what_each_card_is_worth():
    deck = full_deck()
    assert len(deck) == 108 and sum(map(is_wild, deck)) == 12  # (T1.1, T1.2)
    assert sum(map(is_red_three, deck)) == 4
    worth = {"*": 50, "2p": 20, "Ac": 20, "Kd": 10, "8t": 10, "7p": 5, "4c": 5, "3p": 5}
    assert {code: value(c(code)) for code in worth} == worth  # (T1.3)
    with pytest.raises(ValueError, match="joker"):
        card(3, "joker")


# --- T3, T4: the deal and the red threes ----------------------------------------------------


@pytest.mark.parametrize(
    ("fmt", "players", "size", "draws"),
    [("parejas", 4, 11, 1), ("mano_a_mano", 2, 15, 2), ("tres", 3, 13, 2)],
)
def test_the_deal(fmt, players, size, draws):
    for seed in range(40):
        hand = Hand(Config(CanastaFormat(fmt)), random.Random(seed))
        assert [len(h) for h in hand.hands] == [size] * players  # (T3.1)
        assert not any(is_red_three(x) for h in hand.hands for x in h)  # (T4.1)
        assert not is_wild(hand.pozo[-1]) and not is_red_three(hand.pozo[-1])
        assert hand.frozen == (len(hand.pozo) > 1)  # (T3.3)
        everything = [*hand.mazo, *hand.pozo, *sum(hand.hands, []), *sum(hand.red_threes, [])]
        assert Counter(everything) == Counter(full_deck())
        before = len(hand.mazo)
        hand.play(0, Move("robar"))
        assert len(hand.hands[0]) == size + draws  # (T5.1)
        assert before - len(hand.mazo) >= draws


def test_a_red_three_drawn_is_put_down_and_changed():
    hand = table("4p 5p", mazo="3c 9d 8p")
    hand.play(0, Move("robar"))
    assert hand.red_threes[0] == cs("3c") and hand.drawn == cs("9d")
    assert kinds(hand) == ["tres_rojo", "robar"]


@pytest.mark.parametrize(
    ("reds", "opened", "points"),
    [("3c", True, 100), ("3c 3d 3c 3d", True, 800), ("3c 3d", False, -200)],
)
def test_what_red_threes_are_worth(reds, opened, points):
    down = {13: "Kp Kc Kd"} if opened else {}
    hand = turn("4p 5p", down=down)
    hand.red_threes[0] = cs(reds)
    hand.end(None)
    assert hand.result.counts[0].red_threes == points  # (T4.2, T4.3)


# --- T5: the turn ---------------------------------------------------------------------------


def test_a_turn_in_order():
    hand = table("Kp Kc Kd Ap Ac 5p 6p")
    with pytest.raises(CanastaError, match="not your turn"):
        hand.play(1, Move("robar"))
    with pytest.raises(CanastaError, match="tirar now"):
        hand.play(0, Move("tirar", card=c("5p")))
    hand.play(0, Move("robar"))
    with pytest.raises(CanastaError, match="don't have"):
        hand.play(0, Move("tirar", card=c("Qp")))
    hand.play(0, Move("tirar", card=c("5p")))
    assert hand.to_act == 1 and hand.phase == Phase.ROBAR and hand.pozo == cs("9p 5p")


def test_a_card_has_to_stay_to_go_on():
    hand = turn("Kp Kc Kd Qp", down={12: "Qc Qd Qt"})
    with pytest.raises(CanastaError, match="canasta to cut"):
        hand.play(0, Move("bajar", (lay(13, "Kp Kc Kd"),)))  # (T5.4)
    hand = turn("Qp", down={12: "Qc Qd Qt"})
    with pytest.raises(CanastaError, match="can't cut"):
        hand.play(0, Move("tirar", card=c("Qp")))


# --- T6: juegos, canastas and opening -------------------------------------------------------


@pytest.mark.parametrize(
    ("number", "codes", "why"),
    [
        (13, "Kp Kc", "three cards"),
        (13, "Kp * 2p", "two natural"),
        (13, "Kp Kc * * 2p 2c", "three comodines"),
        (13, "Kp Kc Qd", "same number"),
        (2, "2p 2c 2d", "from 4 to the ace"),
        (3, "3p 3t *", "without comodines"),
        (3, "3p 3t", "three cards"),
    ],
)
def test_what_is_not_a_juego(number, codes, why):
    hand = turn(codes + " 9c 9d 9t")
    with pytest.raises(CanastaError, match=why):
        hand.play(0, Move("bajar", (lay(number, codes),)))


def test_bad_lays_are_refused():
    hand = turn("Kp Kc Kd Kt 5p 5c", down={13: "Kp Kc Kd"})
    for lays, why in [
        ((), "nothing"),
        ((Lay(13, ()),), "nothing"),
        ((lay(13, "Kp"), lay(13, "Kc")), "one juego of each"),
        ((lay(13, "Kp Kp"),), "don't have"),
    ]:
        with pytest.raises(CanastaError, match=why):
            hand.play(0, Move("bajar", lays))


def test_a_side_has_one_juego_of_each_number():
    hand = turn("Kp Kt 5p 5c 6p", down={13: "Kp Kc Kd"})
    hand.play(0, Move("bajar", (lay(13, "Kp Kt"),)))
    assert len(hand.melds[0][13].cards) == 5  # (T6.3)


def test_a_clean_canasta_becomes_dirty():
    hand = turn("Kt * 5p 6p 7p", down={13: "Kp Kc Kd Kp Kc Kd"})
    hand.play(0, Move("bajar", (lay(13, "Kt"),)))
    assert hand.melds[0][13].bonus == 500 and hand.events[-1].clean  # (T6.4, T10.2)
    hand.play(0, Move("bajar", (lay(13, "*"),)))
    assert hand.melds[0][13].bonus == 300 and kinds(hand).count("canasta") == 1


@pytest.mark.parametrize(
    ("score", "points"),
    [(-5, 15), (0, 50), (1495, 50), (1500, 90), (2995, 90), (3000, 120), (4995, 120)],
)
def test_the_minimum_to_open(score, points):
    assert minimum(score) == points  # (T6.5)


def test_opening_takes_its_points():
    hand = turn("Kp Kc Kd 6p 6c 6d * 9c 9d")
    with pytest.raises(CanastaError, match="50 points"):
        hand.play(0, Move("bajar", (lay(13, "Kp Kc Kd"),)))
    with pytest.raises(CanastaError, match="50 points"):
        hand.play(0, Move("bajar", (lay(13, "Kp Kc Kd"), lay(6, "6p 6c 6d"))))
    hand.play(0, Move("bajar", (lay(13, "Kp Kc Kd"), lay(9, "9c 9d *"))))  # 100 (T6.6)
    assert hand.to_open(0) == 0
    assert hand.opened(0) and not hand.opened(1)


# --- T7: the pozo ---------------------------------------------------------------------------


def take(hand, number, codes="", *others):
    hand.play(0, Move("levantar", (lay(number, codes), *others)))


def test_the_pozo_joins_a_juego_of_the_side():
    hand = table("5p 6p", pozo="8p 7p Kt", down={13: "Kp Kc Kd"})
    assert hand.takes(0) == [(Lay(13, ()),)]
    take(hand, 13)
    assert len(hand.melds[0][13].cards) == 4 and hand.pozo == []  # (T7.1, T7.2)
    assert Counter(hand.hands[0]) == Counter(cs("5p 6p 8p 7p"))
    assert hand.known[0] == cs("8p 7p") and hand.phase == Phase.JUGAR
    hand.play(0, Move("tirar", card=c("8p")))
    assert hand.known[0] == cs("7p")


def test_the_pozo_with_a_natural_card_and_a_comodin():
    hand = table("9c * 5p 6p", pozo="8p 9p", down={13: "Kp Kc Kd"})
    assert hand.takes(0) == [(lay(9, "9c *"),)]
    take(hand, 9, "9c *")
    assert len(hand.melds[0][9].cards) == 3


def test_a_frozen_pozo_takes_two_natural_cards():
    down = {13: "Kp Kc Kd", 9: "9c 9d 9t"}
    hand = table("9c * 5p 6p", pozo="2p 9p", down=down)
    assert hand.frozen and hand.takes(0) == []  # (T7.3)
    for codes in ("", "9c *"):
        with pytest.raises(CanastaError, match="frozen"):
            take(hand, 9, codes)
    hand = table("9c 9p 5p 6p", pozo="2p 9p", down=down)
    take(hand, 9, "9c 9p")
    assert len(hand.melds[0][9].cards) == 6 and c("2p") in hand.hands[0]


def test_it_is_frozen_for_a_side_that_has_not_opened():
    hand = table("9c * Kp Kc Kd 5p 6p", pozo="8p 9p")
    with pytest.raises(CanastaError, match="frozen"):
        take(hand, 9, "9c *", lay(13, "Kp Kc Kd"))


@pytest.mark.parametrize("top", ["2p", "*", "3p"])
def test_a_comodin_or_a_black_three_stops_it(top):
    hand = table("3p 3t 5p 6p", pozo=f"8p {top}", down={13: "Kp Kc Kd"})
    assert hand.takes(0) == []
    with pytest.raises(CanastaError, match="can't be taken"):
        take(hand, 3, "3p 3t")  # (T7.4)


def test_opening_with_the_pozo_counts_its_top_card_only():
    # 9 9 and the 9 on top are 30; the kings under it don't count (T7.5).
    hand = table("9c 9d Kp Kc 5p 6p", pozo="Kt Kd 9p")
    with pytest.raises(CanastaError, match="50 points"):
        take(hand, 9, "9c 9d")
    with pytest.raises(CanastaError, match="don't have"):
        take(hand, 9, "9c 9d", lay(13, "Kp Kc Kd"))
    hand = table("9c 9d Kp Kc 2p 5p 6p", pozo="Kt Kd 9p")
    assert [x.number for x in hand.takes(0)[0]] == [9]  # 9 9 9 and the two: 50
    take(hand, 9, "9c 9d 2p")
    assert hand.opened(0)
    hand = table("9c 9d Kp Kc * 5p 6p", pozo="Kt 9p", score=[1500, 0])
    take(hand, 9, "9c 9d", lay(13, "Kp Kc *"))  # 30 + 70
    assert hand.opened(0)


def test_the_first_lay_is_the_top_cards():
    hand = table("9c 9d 5p 6p", pozo="8p 9p", down={13: "Kp Kc Kd"})
    for lays in ((), (lay(5, "5p"),)):
        with pytest.raises(CanastaError, match="top card"):
            hand.play(0, Move("levantar", lays))
    hand.pozo = []
    with pytest.raises(CanastaError, match="empty"):
        take(hand, 9, "9c 9d")


def test_one_card_does_not_take_one_card():
    hand = table("5p", pozo="Kt", down={13: "Kp Kc Kd Kp Kc Kd Kp"})
    assert hand.takes(0) == []
    with pytest.raises(CanastaError, match="one card"):
        take(hand, 13)  # (T7.6)


def test_the_red_three_in_the_pozo_goes_with_it():
    hand = table("9c 9d 5p 6p", pozo="3c 9p", down={13: "Kp Kc Kd"})
    assert hand.frozen  # (T7.3)
    before = len(hand.mazo)
    take(hand, 9, "9c 9d")
    assert hand.red_threes[0] == cs("3c") and len(hand.mazo) == before  # (T4.4)
    assert Counter(hand.hands[0]) == Counter(cs("5p 6p"))


# --- T8: cutting ----------------------------------------------------------------------------

SEVEN = {13: "Kp Kc Kd Kt Kp Kc Kd"}


def test_cutting_with_and_without_a_discard():
    hand = turn("Qp Qc Qd 5p", down=SEVEN)
    hand.play(0, Move("bajar", (lay(12, "Qp Qc Qd"),)))
    hand.play(0, Move("tirar", card=c("5p")))
    assert hand.result.cutter == 0 and hand.pozo[-1] == c("5p")  # (T8.1)
    hand = turn("Qp Qc Qd", down=SEVEN)
    hand.play(0, Move("bajar", (lay(12, "Qp Qc Qd"),)))
    count = hand.result.counts[0]
    assert (count.cards, count.canastas, count.cut, count.left) == (100, 500, 100, 15)
    assert count.points == 100 + 500 + 100 - 15  # its partner held 3p 4c 4t (T10)
    assert hand.result.counts[1].points == -30 and kinds(hand)[-2:] == ["cortar", "fin_mano"]


def test_mano_a_mano_takes_two_canastas():
    hand = turn("Qp Qc Qd", fmt="mano_a_mano", down=SEVEN)
    assert hand.way_out(0) is None  # (T8.2)
    hand = turn("Qt", fmt="mano_a_mano", down=SEVEN | {12: "Qp Qc Qd Qt Qp Qc"})
    hand.play(0, Move("cortar"))
    assert hand.result.counts[0].canastas == 1000


def test_the_whole_hand_goes_down_at_once():
    hand = turn("Kt Qp Qc 2p * 5p", down={13: "Kp Kc Kd Kp Kc"})
    hand.play(0, Move("cortar"))
    assert hand.result.cutter == 0 and hand.pozo[-1] == c("5p")
    assert {n: len(m.cards) for n, m in hand.melds[0].items()} == {13: 7, 12: 3}
    hand = turn("Kt Qp Jc 5p", down=SEVEN)
    with pytest.raises(CanastaError, match="can't cut"):
        hand.play(0, Move("cortar"))


def test_the_partner_says_whether_to_cut():
    hand = turn("Qp Qc Qd 5p 6p 6c 6d", down=SEVEN)
    assert hand.can_ask(0)
    hand.play(0, Move("preguntar"))
    assert (hand.to_act, hand.phase) == (2, Phase.RESPONDER)
    with pytest.raises(CanastaError, match="robar now"):
        hand.play(2, Move("robar"))
    hand.play(2, Move("responder", yes=False))
    assert hand.to_act == 0 and hand.way_out(0) is None and not hand.can_ask(0)  # (T8.3)
    with pytest.raises(CanastaError, match="can't cut"):
        hand.play(0, Move("cortar"))
    hand.play(0, Move("bajar", (lay(12, "Qp Qc Qd"),)))
    with pytest.raises(CanastaError, match="partner said no"):
        hand.play(0, Move("bajar", (lay(6, "6p 6c 6d"),)))
    hand.play(0, Move("tirar", card=c("5p")))
    assert hand.answer is None and hand.to_act == 1  # only for that turn


def test_a_yes_cuts():
    hand = turn("Qp Qc Qd 5p", down=SEVEN)
    hand.play(0, Move("preguntar"))
    hand.play(2, Move("responder", yes=True))
    assert hand.result.cutter == 0


@pytest.mark.parametrize("case", ["nothing to cut with", "after bajar", "alone"])
def test_when_there_is_no_asking(case):
    if case == "alone":
        hand = turn("Qp Qc Qd", fmt="tres", down=SEVEN)
    elif case == "after bajar":
        hand = turn("Qp Qc Qd 5p 6p 6c 6d", down=SEVEN)
        hand.play(0, Move("bajar", (lay(12, "Qp Qc Qd"),)))
    else:
        hand = turn("Qp Jc 5p", down=SEVEN)
    with pytest.raises(CanastaError, match="can't ask"):
        hand.play(0, Move("preguntar"))


def test_going_out_hidden():
    whole = "Kp Kc Kd Kt Kp Kc Kd Qp Qc Qd 5p"
    hand = turn(whole)
    hand.play(0, Move("cortar"))
    assert hand.result.hidden and hand.result.counts[0].cut == 200  # (T8.4, T10.3)
    # Not after putting something down before, nor adding to the partner's juegos.
    hand = turn(whole)
    hand.has_laid[0] = True
    hand.play(0, Move("cortar"))
    assert not hand.result.hidden
    hand = turn(whole, down={12: "Qp Qc Qt"})
    hand.play(0, Move("cortar"))
    assert not hand.result.hidden
    # Nor without a canasta of its own.
    hand = turn("Qp Qc Qd 5p", down=SEVEN)
    hand.play(0, Move("cortar"))
    assert hand.result.counts[0].cut == 100


def test_putting_cards_down_is_remembered_for_the_hidden_cut():
    hand = turn("Qp Qc Qd 5p 6p", down=SEVEN)
    hand.play(0, Move("bajar", (lay(12, "Qp Qc Qd"),)))
    hand.play(0, Move("tirar", card=c("5p")))
    assert hand.has_laid == [True, False, False, False]


def test_black_threes_go_down_only_to_cut():
    hand = turn("3p 3t 3p 5p 6p", down=SEVEN)
    with pytest.raises(CanastaError, match="only to cut"):
        hand.play(0, Move("bajar", (lay(3, "3p 3t 3p"),)))  # (T8.5)
    hand = turn("3p 3t 3p 5p", down=SEVEN)
    hand.play(0, Move("cortar"))
    assert len(hand.melds[0][3].cards) == 3 and hand.result.counts[0].cards == 85


# --- T9: the end of the mazo ----------------------------------------------------------------


def test_the_hand_ends_when_nobody_can_go_on():
    hand = turn("5p 6p 7p", mazo="")
    hand.play(0, Move("tirar", card=c("5p")))
    assert hand.finished and hand.result.cutter is None and "sin_mazo" in kinds(hand)  # (T9.1)


def test_without_mazo_the_pozo_can_still_be_taken_or_left():
    for move, over in [(Move("terminar"), True), (Move("levantar", (Lay(5, ()),)), False)]:
        hand = turn("5p 6p 7p", mazo="")
        hand.melds[1] = {5: Meld(5, cs("5c 5d 5t"))}
        hand.pozo = cs("8p 9p")
        hand.play(0, Move("tirar", card=c("5p")))
        assert hand.to_act == 1
        with pytest.raises(CanastaError, match="mazo is empty"):
            hand.play(1, Move("robar"))
        hand.play(1, move)
        assert hand.finished == over
    hand = table("5p 6p")
    with pytest.raises(CanastaError, match="cards in the mazo"):
        hand.play(0, Move("terminar"))


def test_a_red_three_at_the_bottom_ends_the_hand():
    hand = table("5p 6p", mazo="8p 3d", fmt="mano_a_mano")
    hand.play(0, Move("robar"))
    assert hand.finished and hand.red_threes[0] == cs("3d")  # (T9.2)
    assert Counter(hand.result.left[0]) == Counter(cs("5p 6p 8p"))
    with pytest.raises(CanastaError, match="over"):
        hand.play(0, Move("robar"))


def test_the_last_card_alone_is_a_whole_draw():
    hand = table("5p 6p", mazo="8p", fmt="mano_a_mano")
    hand.play(0, Move("robar"))
    assert hand.drawn == cs("8p") and hand.phase == Phase.JUGAR  # (T5.1)


# --- T11: the partida -----------------------------------------------------------------------


def test_the_partida_goes_to_the_target():
    p = Partida(Config(target=1500), random.Random(3))
    first = p.deal()
    with pytest.raises(CanastaError, match="still being played"):
        p.deal()
    with pytest.raises(CanastaError, match="no finished hand"):
        p.close()
    first.melds[0] = {13: Meld(13, cs("Kp Kc Kd Kt Kp Kc Kd"))}
    first.hands = [[] for _ in range(4)]
    first.red_threes = [cs("3c 3d 3c 3d"), []]
    first.end(0)
    p.close()
    p.close()  # once
    assert p.score == [70 + 500 + 800 + 100, 0] and not p.finished
    second = p.deal()
    assert second.starter == (first.starter + 1) % 4 and second.minimums == [50, 50]  # (T2.2)
    second.melds = [{13: Meld(13, cs("Kp Kc Kd"))}, {}]
    second.hands, second.red_threes = [[] for _ in range(4)], [[], []]
    second.end(None)
    p.close()
    assert p.winner == 0 and p.score == [1500, 0]  # (T11.2)
    with pytest.raises(CanastaError, match="over"):
        p.deal()


def test_a_tie_at_the_top_plays_another_hand():
    p = Partida(Config(target=1500), random.Random(3))
    p.score = [1500, 1500]
    hand = p.deal()
    hand.hands, hand.red_threes = [[] for _ in range(4)], [[], []]
    hand.end(None)
    p.close()
    assert not p.finished


def test_only_the_targets_on_offer():
    with pytest.raises(ValueError, match="target"):
        Config(target=2000)


# --- the searches ---------------------------------------------------------------------------


def test_the_cheapest_opening():
    def found(codes, points, top=None):
        lays = opening(cs(codes), points, c(top) if top else None)
        return lays and {x.number: len(x.cards) for x in lays}

    assert found("Kp Kc Kd Qp Qc Qd *", 50) == {13: 3, 12: 3}  # no comodín if it can be helped
    assert found("Kp Kc Qp Qc 2p *", 50) == {13: 3} or found("Kp Kc Qp Qc 2p *", 50) == {12: 3}
    assert found("Ap Ac Ad 5p 5c 5d", 50) == {1: 3}
    assert found("Kp Kc 5p 6c", 50) is None
    assert found("9c 9d Ap Ac Ad", 90, "9p") == {9: 2, 1: 3}
    assert found("9c Ap Ac Ad", 50, "9p") is None


def test_the_best_way_out_keeps_canastas_clean():
    melds = {
        13: Meld(13, cs("Kp Kc Kd Kt Kp Kc Kd")),
        12: Meld(12, cs("Qp Qc Qd *")),
    }
    way = way_out(cs("2p 2c 5p"), melds, 1, 0)
    assert way.discard == c("5p") and [x.number for x in way.lays] == [12]
    assert way_out(cs("5p 6p"), melds, 1, 0) is None
    assert way_out(cs("5p"), melds, 1, 0).lays == ()
    assert way_out(cs("Kp Kc Kd Kt Kp Kc Kd"), {}, 1, 90) is None  # it still has to open
    assert way_out(cs("3p 3t 3p 3t"), melds, 1, 0).lays[0].number == 3
