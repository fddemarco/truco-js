"""The server's bots by level: whole partidas, legal plays, and each level beats the one below."""

import random

import pytest

from app.palabras.bots import Choice, PalabrasLevel, choose, leave
from app.palabras.game import Config, Partida
from app.palabras.lexicon import common, unsaid
from app.palabras.tiles import Lengua
from tests.palabras.help import partida

FACIL, NORMAL, DIFICIL = PalabrasLevel


def play_out(lengua, levels, seed):
    rng = random.Random(seed)
    p = Partida(Config(len(levels), lengua), rng)
    p.deal()
    while not p.finished:
        seat = p.to_act
        assert seat is not None
        c = choose(p, seat, levels[seat], rng)
        if c.play is not None:
            assert p.play(seat, c.play.placed).points == c.play.points
        elif c.change:
            p.swap(seat, c.change)
        else:
            p.skip(seat)
    return p


@pytest.mark.parametrize("lengua", Lengua)
@pytest.mark.parametrize(("weak", "strong"), [(FACIL, NORMAL), (NORMAL, DIFICIL)])
def test_each_level_beats_the_one_below(lengua, weak, strong):
    won = 0
    for seed in range(4):
        levels = [weak, strong] if seed % 2 else [strong, weak]
        won += play_out(lengua, levels, seed).winners == [levels.index(strong)]
    assert won >= 3


def test_the_easier_bots_play_everyday_words():
    p = play_out(Lengua.ES, [FACIL, NORMAL, FACIL, NORMAL], 5)
    for e in p.events:
        if e.play is not None:
            known = common(Lengua.ES, 6_000 if e.seat in (0, 2) else 20_000)
            assert {w.text for w in e.play.words} <= known


@pytest.mark.parametrize("level", PalabrasLevel)
def test_no_bot_plays_a_slur(level):
    p = partida("PUTOXXX", "AAAAAAA")
    for seed in range(20):
        play = choose(p, 0, level, random.Random(seed)).play
        assert play is None or play.word not in unsaid(Lengua.ES)


def test_with_no_word_a_bot_changes_its_tiles_or_passes():
    p = partida("QXXJJZZ", "AAAAAAA")
    assert sorted(choose(p, 0, NORMAL, random.Random(1)).change) == sorted("QXXJJZZ")
    p.bag = list("AB")
    assert len(choose(p, 0, NORMAL, random.Random(1)).change) == 2
    p.bag = []
    assert choose(p, 0, DIFICIL, random.Random(1)) == Choice()


def test_a_dificil_bot_keeps_good_tiles():
    assert leave(["?"]) > leave(["S"]) > leave(["Q"])
    assert leave(list("AER")) > leave(list("AAA")) and leave(list("AER")) > leave(list("XRT"))
    # Nothing worth playing: it changes what doesn't help and keeps the comodín.
    p = partida("?QQXXJJ", "AAAAAAA")
    c = choose(p, 0, DIFICIL, random.Random(1))
    assert c.play is not None or "?" not in c.change


def test_with_the_bag_empty_a_dificil_bot_goes_out():
    p = partida("SOL", "AEIOUAE", bag="")
    play = choose(p, 0, DIFICIL, random.Random(1)).play
    assert play is not None and len(play.placed) == 3
