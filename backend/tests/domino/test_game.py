"""Dominó's rules (docs/reglamento-domino.md)."""

import random

import pytest

from app.domino.game import (
    PASAR,
    ROBAR,
    Config,
    DominoError,
    DominoFormat,
    Hand,
    Move,
    Partida,
    Side,
    settle,
)
from app.domino.tiles import full_set, pips, tile

IZQ, DER = Side.IZQUIERDA, Side.DERECHA


def tiles(codes: str):
    return [tile(int(c[0]), int(c[1])) for c in codes.split()]


def hand(fmt, hands: list[str], pozo="", line=(), to_act=0) -> Hand:
    """A hand in the middle: these tiles, this line."""
    h = Hand(Config(DominoFormat(fmt)), random.Random(1))
    h.hands = [tiles(x) for x in hands]
    h.pozo = tiles(pozo)
    h.line = list(line)
    h.salida = None
    h.to_act = to_act
    return h


def jugar(code: str, side=DER) -> Move:
    return Move("jugar", tiles(code)[0], side)


def test_the_set_is_the_28_tiles_of_the_double_six():  # (D1)
    assert len(set(full_set())) == 28
    assert pips(full_set()) == 168
    assert tile(6, 3) == tile(3, 6) and tile(6, 3).pips == 9
    assert tile(0, 0).pips == 0 and tile(0, 0).double
    with pytest.raises(ValueError):
        tile(7, 0)


@pytest.mark.parametrize(
    ("fmt", "each", "pozo", "drawable"),
    [("mano_a_mano", 7, 14, 12), ("tres", 5, 13, 12), ("cuatro", 4, 12, 11), ("parejas", 7, 0, 0)],
)
def test_the_deal(fmt, each, pozo, drawable):  # (D3, D5.4)
    h = Hand(Config(DominoFormat(fmt)), random.Random(3))
    assert {len(x) for x in h.hands} == {each}
    assert (len(h.pozo), h.drawable) == (pozo, drawable)
    assert len({t for x in [*h.hands, h.pozo] for t in x}) == 28


def test_the_highest_double_opens_or_the_highest_tile():  # (D4.1)
    without_doubles = 0
    for seed in range(2000):
        h = Hand(Config(), random.Random(seed))
        held = [t for x in h.hands for t in x]
        doubles = [t for t in held if t.double]
        best = max(doubles) if doubles else max(held, key=lambda t: (t.b, t.a))
        without_doubles += not doubles
        assert h.salida == best and best in h.hands[h.to_act]
        assert h.legal(h.to_act) == [Move("jugar", best, DER)]
        other = next(t for t in h.hands[h.to_act] if t != best)
        with pytest.raises(DominoError, match="opens with"):
            h.play(h.to_act, Move("jugar", other, DER))
    assert without_doubles


def test_in_parejas_the_double_six_opens_the_first_hand_then_the_next_seat_with_any():  # (D4.2)
    p = Partida(Config(DominoFormat.PAREJAS), random.Random(5))
    first = p.deal()
    assert first.salida == tile(6, 6)
    opener = first.opener
    while not first.finished:
        first.play(first.to_act, first.legal(first.to_act)[0])
    p.close()
    second = p.deal()
    assert second.opener == (opener + 1) % 4 == second.to_act
    assert second.salida is None and len(second.legal(second.to_act)) == 7


def test_a_tile_joins_either_end_with_the_same_number():  # (D5.1)
    h = hand("mano_a_mano", ["63 31 55", "00 11"], "22 44 33", [(6, 4), (4, 1)])
    assert h.legal(0) == [jugar("63", IZQ), jugar("31")]
    assert h.legal(1) == []
    with pytest.raises(DominoError, match="doesn't fit"):
        h.play(0, jugar("63"))
    with pytest.raises(DominoError, match="don't have"):
        h.play(0, jugar("66", IZQ))
    with pytest.raises(DominoError, match="not your turn"):
        h.play(1, jugar("11"))
    h.play(0, jugar("63", IZQ))
    assert h.line == [(3, 6), (6, 4), (4, 1)] and h.first == 1
    h.play(1, jugar("11"))
    h.play(0, jugar("31"))
    assert h.line[-1] == (1, 3) and h.ends == (3, 3)


def test_who_can_play_must_play_and_who_cannot_draws_until_it_can():  # (D5.2, D5.3)
    h = hand("mano_a_mano", ["55 22", "61 00"], "30 40 61 21 32 33", [(6, 6)])
    assert h.legal(0) == [ROBAR]
    with pytest.raises(DominoError, match="still draw"):
        h.play(0, PASAR)
    h.play(0, ROBAR)
    assert h.to_act == 0 and h.hands[0][-1] == tile(3, 3) and h.lacks[0] == {6}
    h.to_act = 1
    for move in (ROBAR, PASAR):
        with pytest.raises(DominoError, match="tile to play"):
            h.play(1, move)


def test_the_last_tiles_stay_in_the_pozo_then_it_passes():  # (D5.4, D5.5)
    h = hand("mano_a_mano", ["55", "61 00"], "30 40", [(6, 6)])
    assert h.drawable == 0 and h.legal(0) == [PASAR]
    with pytest.raises(DominoError, match="nothing to draw"):
        h.play(0, ROBAR)
    h.play(0, PASAR)
    assert h.to_act == 1 and h.lacks[0] == {6} and h.events[-1].kind == "pasar"
    three = hand("tres", ["55", "61", "00"], "30 40", [(6, 6)])
    assert three.drawable == 1 and three.legal(0) == [ROBAR]


def test_drawing_forgets_what_a_seat_lacked_before():
    h = hand("mano_a_mano", ["55", "61"], "30 40 21 31 32", [(6, 6)])
    h.lacks[0] = {2, 3}
    h.play(0, ROBAR)
    assert h.lacks[0] == {6}


def test_domino_scores_what_the_others_hold():  # (D6.1, D7.1)
    h = hand("tres", ["61", "55 00", "43"], "22", [(6, 6)])
    h.play(0, jugar("61"))
    assert h.finished and h.result.out == 0 and h.result.winner == 0
    assert h.result.points == (17, 0, 0) and h.to_act is None
    assert [e.kind for e in h.events[-3:]] == ["jugar", "domino", "fin_mano"]
    assert h.legal(1) == []
    with pytest.raises(DominoError, match="over"):
        h.play(1, PASAR)


def test_in_parejas_domino_scores_only_the_rival_pair():  # (D7.1)
    h = hand("parejas", ["61", "55 00", "43", "21"], "", [(6, 6)])
    h.play(0, jugar("61"))
    assert h.result.winner == 0 and h.result.points == (13, 0)


def test_a_cierre_comes_as_soon_as_nobody_can_play():  # (D6.2)
    # Every six is on the line once this one goes down; the pozo has none either.
    line = [(6, 0), (0, 1), (1, 6), (6, 6), (6, 2), (2, 3), (3, 6), (6, 4), (4, 5)]
    h = hand("mano_a_mano", ["65 11", "22 33"], "44 55 00", line)
    h.play(0, jugar("65"))
    assert h.result is not None and h.result.out is None
    assert "cierre" in [e.kind for e in h.events]
    # With an end open, but no tile for it in a hand and nothing to draw.
    h = hand("mano_a_mano", ["61 22", "33"], "10 11", [(6, 6)])
    h.play(0, jugar("61", IZQ))
    h2 = hand("mano_a_mano", ["61 22", "33"], "10 11 12", [(6, 6)])
    h2.play(0, jugar("61", IZQ))
    assert h.finished and not h2.finished


def test_a_draw_can_close_the_hand():  # (D6.2)
    h = hand("mano_a_mano", ["22", "33"], "10 11 44", [(6, 5)])
    h.play(0, ROBAR)
    assert h.finished and h.result.points == (0, 6)  # 4 + 8 against 6


@pytest.mark.parametrize(
    ("fmt", "hands", "winner", "points"),
    [
        ("mano_a_mano", ["21", "55"], 0, 7),  # the difference (D7.2)
        ("tres", ["55", "21", "43"], 1, 11),  # 10 - 3 and 7 - 3
        ("parejas", ["55", "21", "00", "43"], 0, 10),  # 10 each: see the tie below
        ("mano_a_mano", ["30", "21"], None, 0),  # a tie (D6.4)
        ("tres", ["30", "21", "55"], None, 0),
    ],
)
def test_the_points_of_a_cierre(fmt, hands, winner, points):  # (D6.3, D6.4, D7.2)
    config = Config(DominoFormat(fmt))
    if fmt == "parejas":
        assert settle(config, [tiles(x) for x in hands], None) == (None, 0)
        hands = ["54", *hands[1:]]  # 9 against 10: all of the rivals' points
        assert settle(config, [tiles(x) for x in hands], None) == (winner, points)
    else:
        assert settle(config, [tiles(x) for x in hands], None) == (winner, points)


@pytest.mark.parametrize("fmt", list(DominoFormat))
@pytest.mark.parametrize("target", [50, 100])
def test_partidas_play_to_the_target(fmt, target):  # (D8)
    rng = random.Random(f"{fmt}{target}")
    for _ in range(15):
        p = Partida(Config(fmt, target), rng)
        while not p.finished:
            h = p.deal()
            while not h.finished:
                h.play(h.to_act, rng.choice(h.legal(h.to_act)))
                held = [t for x in [*h.hands, h.pozo] for t in x]
                assert len({*held, *(tile(*t) for t in h.line)}) == 28
                assert all(a[1] == b[0] for a, b in zip(h.line, h.line[1:], strict=False))
                assert len(h.pozo) >= h.config.reserve
            p.close()
            p.close()  # once is enough
        assert p.score[p.winner] >= target
        assert all(s < target for t, s in enumerate(p.score) if t != p.winner)
        assert sum(sum(r.points) for r in p.history) == sum(p.score)
        with pytest.raises(DominoError):
            p.deal()


def test_the_table_waits_for_the_hand_to_end():
    p = Partida(Config(), random.Random(1))
    with pytest.raises(DominoError):
        p.close()
    p.deal()
    with pytest.raises(DominoError):
        p.deal()
    with pytest.raises(ValueError):
        Config(target=70)
