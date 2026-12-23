"""Burako's rules (docs/reglamento-burako.md, cited as (U5.2))."""

import random
from collections import Counter

import pytest

from app.burako.game import (
    BurakoError,
    BurakoFormat,
    Config,
    Count,
    Hand,
    Move,
    Partida,
    Phase,
    Result,
)
from app.burako.melds import Lay, Meld, arrange, extended, takes
from app.burako.tiles import JOKER, Tile, full_set, total, value

COLORS = {"n": "negro", "a": "azul", "r": "rojo", "m": "amarillo"}


def t(code):
    """`7n`: the black 7; a blue, r red, m yellow; `*`: a comodín."""
    return JOKER if code == "*" else Tile(int(code[:-1]), COLORS[code[-1]])


def ts(codes):
    return [t(x) for x in codes.split()]


def lay(codes, meld=None):
    return Lay(tuple(ts(codes)), meld)


def table(mine, fmt="parejas", pozo="9m", mazo="4a 5r 6m 7n 8a 11r", down=(), bought=False):
    """Seat 0 to act with the tiles `mine`; the others hold four tiles, `down` are its side's
    juegos and `bought` whether it took the muerto."""
    config = Config(BurakoFormat(fmt))
    hand = Hand(config, random.Random(1), 0)
    hand.hands = [ts(mine), *(ts("1r 4m 9r 12a") for _ in range(config.players - 1))]
    hand.pozo, hand.mazo = ts(pozo), ts(mazo)[::-1]
    hand.melds[0] = [Meld(ts(codes)) for codes in down]
    if bought:
        hand.bought[0] = True
        hand.muertos.pop()
    hand.events, hand._first = [], False
    return hand


def turn(mine, **options):
    """The same after drawing, before anything goes down."""
    hand = table(mine, **options)
    hand.phase = Phase.JUGAR
    return hand


def kinds(hand):
    return [e.kind for e in hand.events]


PURE = "3r 4r 5r 6r 7r 8r 9r"

# --- U1: the tiles ------------------------------------------------------------------------


def test_the_set_and_what_each_tile_is_worth():
    tiles = full_set()
    assert len(tiles) == 106 and sum(x.wild for x in tiles) == 10  # (U1.1, U1.2)
    assert set(Counter(tiles).values()) == {2}
    worth = {"*": 50, "2n": 20, "1a": 15, "13r": 10, "8m": 10, "7n": 5, "3a": 5}
    assert {code: value(t(code)) for code in worth} == worth  # (U1.3)
    for number, color in ((0, "rojo"), (14, "rojo"), (3, "verde"), (1, "comodin")):
        with pytest.raises(ValueError, match="tile|comod"):
            Tile(number, color)


# --- U2, U3: players and deal -------------------------------------------------------------


@pytest.mark.parametrize(("fmt", "size", "mazo"), [("parejas", 11, 40), ("mano_a_mano", 12, 60)])
def test_the_deal(fmt, size, mazo):
    config = Config(BurakoFormat(fmt))
    hand = Hand(config, random.Random(3), 1)
    assert [len(x) for x in hand.hands] == [size] * config.players  # (U3.1)
    assert [len(x) for x in hand.muertos] == [11, 11]  # (U3.2)
    assert len(hand.mazo) == mazo and hand.pozo == [] and hand.to_act == 1  # (U3.3)
    everything = [*hand.mazo, *sum(hand.hands, []), *sum(hand.muertos, [])]
    assert Counter(everything) == Counter(full_set())
    assert [config.team_of(s) for s in range(config.players)] == [0, 1, 0, 1][: config.players]


# --- U4: the turn -------------------------------------------------------------------------


def test_a_turn_draws_and_throws():
    hand = table("3n 7a 12m")
    with pytest.raises(BurakoError, match="can't tirar"):
        hand.play(0, Move("tirar", tile=t("3n")))
    with pytest.raises(BurakoError, match="not your turn"):
        hand.play(1, Move("robar"))
    hand.play(0, Move("robar"))
    assert hand.drawn == ts("4a") and len(hand.hands[0]) == 4
    with pytest.raises(BurakoError, match="can't robar"):
        hand.play(0, Move("robar"))
    with pytest.raises(BurakoError, match="don't have"):
        hand.play(0, Move("tirar", tile=t("13n")))
    hand.play(0, Move("tirar", tile=t("12m")))
    assert hand.pozo == ts("9m 12m") and hand.to_act == 1 and hand.drawn == []  # (U4.4)
    assert kinds(hand) == ["robar", "tirar"]


def test_the_whole_pozo_is_taken_without_a_condition():
    hand = table("3n 7a", pozo="9m 1a 13r")
    hand.play(0, Move("levantar"))  # (U4.1)
    assert hand.pozo == [] and hand.hands[0] == ts("3n 7a 9m 1a 13r")
    assert hand.known[0] == ts("9m 1a 13r")
    hand.play(0, Move("tirar", tile=t("9m")))
    assert hand.known[0] == ts("1a 13r")
    hand = table("3n 7a", pozo="")
    with pytest.raises(BurakoError, match="empty"):
        hand.play(0, Move("levantar"))


def test_the_starter_may_change_the_first_tile():
    hand = Hand(Config(), random.Random(2), 0)
    hand.mazo[-2:] = ts("7a 13n")
    hand.play(0, Move("robar"))
    assert hand.can_swap
    hand.play(0, Move("cambiar"))  # (U4.2)
    assert hand.pozo == ts("13n") and hand.drawn == ts("7a") and len(hand.hands[0]) == 12
    with pytest.raises(BurakoError, match="first tile"):
        hand.play(0, Move("cambiar"))
    hand.play(0, Move("tirar", tile=hand.hands[0][0]))
    hand.play(1, Move("robar"))
    assert not hand.can_swap  # only the one who starts


def test_nothing_is_changed_after_putting_tiles_down():
    hand = Hand(Config(), random.Random(2), 0)
    hand.play(0, Move("robar"))
    hand.hands[0] = [*ts("3n 4n 5n 9r"), *hand.drawn]
    hand.play(0, Move("bajar", (lay("3n 4n 5n"),)))
    assert not hand.can_swap


def test_a_pozo_of_one_tile_is_not_thrown_back():
    hand = table("3n 7a", pozo="9m")
    hand.play(0, Move("levantar"))
    assert hand.throwable(0) == ts("3n 7a")
    with pytest.raises(BurakoError, match="throw another"):  # (U4.5)
        hand.play(0, Move("tirar", tile=t("9m")))
    hand.play(0, Move("tirar", tile=t("3n")))
    hand = table("9m", pozo="9m")
    hand.play(0, Move("levantar"))
    hand.play(0, Move("tirar", tile=t("9m")))  # there is no other
    assert hand.to_act == 1


# --- U5: juegos ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("codes", "laid", "wild"),
    [
        ("5n 3n 4n", "3n 4n 5n", None),  # (U5.1)
        ("1a 3a 2a", "1a 2a 3a", None),  # the two in its place (U5.4)
        ("12r 1r 13r", "12r 13r 1r", None),  # the 1 after the 13
        ("3n 5n *", "3n * 5n", 1),  # (U5.3)
        ("5n 6n 2r", "5n 6n 2r", 2),
        ("12r 13r *", "12r 13r *", 2),
        ("13r 1r *", "* 13r 1r", 0),
        ("2n 2n 4n", "2n 2n 4n", 1),  # one is a two and the other the 3
        ("2n 3n * 4n", "2n 3n 4n *", 3),
        ("2n 5n 6n", "5n 6n 2n", 2),
        ("7n 7a 7n", "7n 7n 7a", None),  # (U5.2)
        ("7n 7a 2r", "7n 7a 2r", 2),
        ("2n 2a 2r", "2n 2a 2r", None),
        ("2n 2a *", "2n 2a *", 2),
    ],
)
def test_juegos(codes, laid, wild):
    juego = arrange(ts(codes))
    assert juego is not None
    assert (list(juego.tiles), juego.wild) == (ts(laid), wild)


@pytest.mark.parametrize(
    "codes",
    [
        "3n 4n",  # too short
        "3n 4a 5n",  # two colours
        "13n 1n 3n",
        "12n 13n 1n 3n *",  # the 1 in the middle
        "3n 4n 4n",
        "3n 6n *",
        "5n 6n 8n",
        "7n 8a 7r",
        "7n 7a 2r *",  # two comodines (U5.3)
        "5n 6n 2r *",
        "5n 2r *",
    ],
)
def test_not_juegos(codes):
    assert arrange(ts(codes)) is None


def test_a_whole_colour_takes_both_ones_and_no_more():
    colour = " ".join(f"{n}n" for n in range(1, 14))
    assert arrange(ts(f"{colour} 1n")).pure
    assert arrange(ts(f"{colour} *")).wild == 13
    assert arrange(ts(f"{colour} 1n *")) is None


def test_the_comodin_moves_when_its_tile_arrives():
    hand = turn("7n 9n 10r 11r", down=["5n 6n * 8n"])
    hand.play(0, Move("bajar", (lay("7n", 0),)))  # (U5.5)
    juego = hand.melds[0][0].juego
    assert juego.tiles == tuple(ts("5n 6n 7n 8n *"))
    hand.play(0, Move("bajar", (lay("9n", 0),)))
    assert hand.melds[0][0].juego.tiles == tuple(ts("5n 6n 7n 8n 9n *"))


def test_a_two_that_was_a_comodin_goes_to_its_place():
    assert not arrange(ts("2n 4n 5n")).pure
    assert extended(ts("2n 4n 5n"), ts("3n")).pure  # (U5.5)


def test_a_juego_keeps_its_kind_and_knows_what_it_takes():
    assert extended(ts("7n 7a 7r"), ts("8n")) is None
    assert takes(arrange(ts("5n 6n 7n"))) == set(ts("4n 8n"))
    assert takes(arrange(ts("3n 4n 5n"))) == set(ts("2n 6n"))
    assert takes(arrange(ts("5n 6n 7n *"))) == set(ts("3n 4n 8n 9n"))
    assert takes(arrange(ts("7n 7a *"))) == set(ts("7n 7a 7r 7m"))


def test_tiles_go_down_and_join_the_sides_juegos():
    hand = turn("3n 4n 5n 9a 7r 13m 12a", down=["9n 9r 9m"])
    hand.play(0, Move("bajar", (lay("3n 4n 5n"), lay("9a", 0))))
    assert [len(m.tiles) for m in hand.melds[0]] == [4, 3]  # (U5.6)
    assert hand.hands[0] == ts("7r 13m 12a") and hand.to_act == 0
    assert [(e.kind, e.meld) for e in hand.events] == [("bajar", 1), ("bajar", 0)]


@pytest.mark.parametrize(
    ("lays", "why"),
    [
        ((), "nothing"),
        ((Lay((), 0),), "nothing"),
        ((lay("3n 4n 7r"),), "don't make"),
        ((lay("3n", 0),), "don't make"),
        ((lay("3n", 1),), "no such"),
        ((lay("9a", 0), lay("9a", 0)), "no such"),
        ((lay("5n 6n 7n"),), "don't have"),
        ((lay("3n 3n 3n"),), "don't have"),
    ],
)
def test_what_can_not_go_down(lays, why):
    hand = turn("3n 4n 5n 9a 7r", down=["9n 9r 9m"])
    with pytest.raises(BurakoError, match=why):
        hand.play(0, Move("bajar", lays))
    assert len(hand.hands[0]) == 5


# --- U6: canastas -------------------------------------------------------------------------


def test_canastas_pure_and_impure():
    assert arrange(ts(PURE)).bonus == 200  # (U6.1, U6.2)
    assert arrange(ts("3r 4r 5r 6r 7r 8r *")).bonus == 100
    assert arrange(ts("1r 2r 3r 4r 5r 6r 7r")).bonus == 200  # a two in its place
    assert arrange(ts("3r 4r 5r 6r 7r 8r")).bonus == 0
    hand = turn("9r 2n 10a 11a", down=["3r 4r 5r 6r 7r 8r"])
    hand.play(0, Move("bajar", (lay("9r", 0),)))
    assert [(e.kind, e.pure) for e in hand.events][-1] == ("canasta", True)
    assert hand.canastas(0) == 1
    hand.play(0, Move("bajar", (lay("2n", 0),)))  # (U6.3)
    assert not hand.melds[0][0].juego.pure and kinds(hand).count("canasta") == 1


# --- U7: the muerto -----------------------------------------------------------------------


def test_the_muerto_in_the_same_turn():
    hand = turn("3n 4n 5n")
    muerto = list(hand.muertos[-1])
    hand.play(0, Move("bajar", (lay("3n 4n 5n"),)))  # (U7.2)
    assert hand.hands[0] == muerto and hand.bought == [True, False]
    assert hand.to_act == 0 and hand.phase == Phase.JUGAR
    assert (hand.events[-1].kind, hand.events[-1].direct) == ("muerto", True)
    hand.play(0, Move("tirar", tile=muerto[0]))
    assert hand.to_act == 1 and len(hand.muertos) == 1


def test_the_muerto_after_throwing_the_last_tile():
    hand = turn("3n 4n 5n 9a")
    hand.play(0, Move("bajar", (lay("3n 4n 5n"),)))
    hand.play(0, Move("tirar", tile=t("9a")))  # (U7.3)
    assert len(hand.hands[0]) == 11 and hand.to_act == 1
    assert (hand.events[-1].kind, hand.events[-1].direct) == ("muerto", False)
    assert not hand.finished


# --- U8: closing --------------------------------------------------------------------------


def test_closing_by_putting_everything_down():
    hand = turn("9r 10r", down=["3r 4r 5r 6r 7r 8r"], bought=True)
    assert not hand.can_close(0)
    hand.play(0, Move("bajar", (lay("9r 10r", 0),)))  # its canasta counts (U8.1)
    assert hand.result.closer == 0 and kinds(hand)[-2:] == ["cerrar", "fin_mano"]


def test_closing_by_throwing_even_a_comodin():
    hand = turn("*", down=[PURE], bought=True)
    assert hand.can_close(0)
    hand.play(0, Move("tirar", tile=JOKER))  # (U8.2)
    assert hand.result.closer == 0 and hand.to_act is None
    with pytest.raises(BurakoError, match="over"):
        hand.play(1, Move("robar"))


def test_two_tiles_are_kept_without_a_canasta():
    hand = turn("3n 4n 5n 9a", bought=True)
    with pytest.raises(BurakoError, match="keep two"):  # (U8.3)
        hand.play(0, Move("bajar", (lay("3n 4n 5n"),)))
    hand = turn("9a", bought=True)
    with pytest.raises(BurakoError, match="need a canasta"):
        hand.play(0, Move("tirar", tile=t("9a")))


# --- U9: the end of the mazo --------------------------------------------------------------


def test_the_mazo_runs_out():
    hand = table("3n 7a", mazo="13a", down=[PURE])
    hand.play(0, Move("robar"))
    hand.play(0, Move("tirar", tile=t("13a")))  # (U9.1)
    assert hand.result.closer is None and not hand.result.void
    assert kinds(hand)[-2:] == ["sin_mazo", "fin_mano"]
    assert hand.result.counts[0].close == 0  # (U9.3)


def test_a_hand_without_canastas_does_not_count():
    hand = table("3n 7a", mazo="13a", down=["9n 9r 9m"])
    hand.play(0, Move("robar"))
    hand.play(0, Move("tirar", tile=t("13a")))
    assert hand.result.void and [c.points for c in hand.result.counts] == [0, 0]  # (U9.2)


# --- U10, U11: the count and the partida --------------------------------------------------


def test_the_count():
    hand = turn("9a", down=[PURE, "9n 9r 9m 9a 9n 9r *"], bought=True)
    hand.hands[2] = ts("* 1n")
    hand.play(0, Move("tirar", tile=t("9a")))
    ours, theirs = hand.result.counts
    laid = total(ts(PURE)) + total(ts("9n 9r 9m 9a 9n 9r *"))
    assert ours == Count(tiles=laid, canastas=300, close=100, muerto=0, left=65)
    assert ours.points == laid + 335  # (U10.1 to U10.3)
    left = 2 * total(ts("1r 4m 9r 12a"))
    assert theirs == Count(muerto=-100, left=left) and theirs.points == -100 - left  # (U10.4)
    assert hand.events[-1].points == (ours.points, theirs.points)


def finished(partida, points, void=False):
    hand = partida.deal()
    counts = tuple(Count(tiles=p) for p in points)
    hand.result = Result(None if void else 0, void, counts, ())
    partida.close()
    return hand.starter


def test_the_partida_goes_to_the_target():
    partida = Partida(Config(target=1500), random.Random(1))
    first = finished(partida, (1000, 900))
    assert finished(partida, (0, 0), void=True) == (first + 1) % 4  # (U2.2)
    assert finished(partida, (600, 700)) == (first + 1) % 4  # the same one again (U9.2)
    assert partida.score == [1600, 1600] and not partida.finished  # (U11.2)
    partida.close()
    assert partida.score == [1600, 1600]
    finished(partida, (-50, 10))
    assert partida.winner == 1
    with pytest.raises(BurakoError, match="over"):
        partida.deal()


def test_what_a_partida_refuses():
    with pytest.raises(ValueError, match="target"):
        Config(target=5000)
    partida = Partida(Config(), random.Random(1))
    with pytest.raises(BurakoError, match="no finished"):
        partida.close()
    partida.deal()
    with pytest.raises(BurakoError, match="still"):
        partida.deal()


def test_a_copy_is_its_own_hand():
    hand = turn("3n 4n 5n 9a 10r", down=["9n 9r 9m"])
    other = hand.copy()
    other.play(0, Move("bajar", (lay("3n 4n 5n"), lay("9a", 0))))
    assert len(hand.melds[0]) == 1 and len(hand.melds[0][0].tiles) == 3
    assert len(hand.hands[0]) == 5 and hand.events == []
