"""A partida: the deal (P2), the turns (P4) and the end (P7)."""

import random
from collections import Counter

import pytest

from app.palabras.board import PalabrasError
from app.palabras.game import Config, Partida
from app.palabras.tiles import TILES, Lengua
from tests.palabras.help import partida, word


def all_tiles(p):
    on_board = ["?" if c.islower() else c for row in p.board.rows for c in row if c != "."]
    return Counter(on_board) + Counter(p.bag) + sum((Counter(r) for r in p.racks), Counter())


def test_the_deal_gives_seven_tiles_each_and_draws_who_starts():
    """P2.1, P2.2."""
    starts = set()
    for seed in range(40):
        p = Partida(Config(4), random.Random(seed))
        assert not p.dealt
        p.deal()
        assert [len(r) for r in p.racks] == [7] * 4 and len(p.bag) == 56
        assert p.events[0].kind == "reparto" and p.events[0].seat == p.to_act
        starts.add(p.to_act)
    assert starts == {0, 1, 2, 3}
    with pytest.raises(PalabrasError, match="already"):
        p.deal()


def test_two_to_four_players():
    with pytest.raises(PalabrasError):
        Config(1)
    with pytest.raises(PalabrasError):
        Config(5)


def test_a_word_scores_and_draws_as_many_tiles():
    """P4.7."""
    p = partida("SOLXXYY", "AAAAAAA")
    before = all_tiles(p)
    assert p.play(0, word("SOL", 6, 5)).points == 6
    assert p.scores == [6, 0] and p.to_act == 1 and p.turn == 1
    assert len(p.racks[0]) == 7 and p.racks[0][:4] == list("XXYY")
    assert all_tiles(p) == before


def test_only_your_tiles_and_only_on_your_turn():
    p = partida("SOLXXYY", "SOLAAAA")
    with pytest.raises(PalabrasError, match="not your turn"):
        p.play(1, word("SOL", 6, 5))
    with pytest.raises(PalabrasError, match="don't have"):
        p.play(0, word("SOLO", 6, 5))
    with pytest.raises(PalabrasError, match="don't have"):
        p.play(0, word("SoL", 6, 5))  # no comodín in hand
    with pytest.raises(PalabrasError, match="dictionary"):
        p.play(0, word("SXL", 6, 5))
    # A play refused changes nothing: the turn is still theirs (P5.1).
    assert p.to_act == 0 and p.racks[0] == list("SOLXXYY") and p.board.empty


def test_changing_tiles_takes_the_turn():
    """P4.5."""
    p = partida("SOLXXYY", "AAAAAAA", bag="EEE")
    p.swap(0, ["X", "X", "Y"])
    assert sorted(p.racks[0]) == sorted("SOLYEEE") and sorted(p.bag) == sorted("XXY")
    assert p.to_act == 1 and p.quiet == 1
    with pytest.raises(PalabrasError, match="that many"):
        p.swap(1, ["A"] * 4)
    with pytest.raises(PalabrasError, match="choose"):
        p.swap(1, [])
    with pytest.raises(PalabrasError, match="don't have"):
        p.swap(1, ["B"])


def test_running_out_of_tiles_ends_the_partida():
    """P7.1, P7.3: who goes out gains what the others are left with."""
    p = partida("SOL", "XA", "Q", bag="")
    p.scores = [10, 20, 30]
    p.play(0, word("SOL", 6, 5))
    assert p.finished and p.to_act is None
    assert p.adjustments == [16, -9, -7]
    assert p.scores == [32, 11, 23] and p.winners == [0]
    assert [e.kind for e in p.events[-2:]] == ["fin", "resultado"]
    assert p.events[-2].seat == 0
    with pytest.raises(PalabrasError, match="over"):
        p.skip(0)


def test_two_rounds_without_a_word_end_it():
    """P7.2; a word starts the count again."""
    p = partida("SOLXXYY", "AAAAAAA")
    p.skip(0)
    p.swap(1, ["A"])
    p.skip(0)
    assert not p.finished and p.quiet == 3 and p.winners == []
    p.skip(1)
    left = [-sum(TILES[Lengua.ES].values[t] for t in r) for r in p.racks]
    assert p.finished and p.adjustments == left and p.events[-2].seat is None

    p = partida("SOLXXYY", "AAAAAAA")
    p.skip(0)
    p.skip(1)
    p.play(0, word("SOL", 6, 5))
    assert p.quiet == 0


def test_a_tie_has_several_winners():
    """P7.4."""
    p = partida("A", "E", "Q", bag="")
    for seat in (0, 1, 2) * 2:
        p.skip(seat)
    assert p.scores == [-1, -1, -7] and p.winners == [0, 1]
