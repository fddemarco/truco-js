"""Ludo's bots (`app/ludo/bots.py`)."""

import random

import pytest

from app.ludo.board import META
from app.ludo.bots import LudoLevel, choose
from app.ludo.game import Config, Partida
from tests.ludo.test_game import partida

FACIL, NORMAL, DIFICIL = LudoLevel


def pick(level, die, tokens, **options):
    p = partida(tokens=tokens, **options)
    p.die = die
    return choose(p, level, random.Random(3))


def play(levels, seed, **options):
    rng = random.Random(seed)
    p = Partida(Config(len(levels), **options), rng)
    p.deal()
    while not p.finished:
        seat = p.to_act
        assert seat is not None
        p.roll(seat)
        if p.die is not None:
            p.move(seat, choose(p, levels[seat], rng))
    return p


@pytest.mark.parametrize("level", [NORMAL, DIFICIL])
def test_eats_when_it_can(level):
    assert pick(level, 3, [[40, 27, 5, 0], [4, 0, 0, 0]]) == 1


def test_dificil_runs_from_danger():
    """Its token on step 30 has a rival two behind; the one ahead is safe where it is."""
    tokens = [[30, 35, 0, 0], [2, 0, 0, 0]]
    assert pick(DIFICIL, 5, tokens) == 0
    assert pick(NORMAL, 5, tokens) == 1


def test_dificil_makes_barriers():
    assert pick(DIFICIL, 2, [[28, 30, 0, 0], [0, 1, 0, 0]]) == 0


@pytest.mark.parametrize("level", list(LudoLevel))
@pytest.mark.parametrize("options", [{}, {"fichas": 2, "barreras": False, "premio": False}])
def test_every_level_plays_whole_partidas(level, options):
    for players in (2, 4):
        p = play([level] * players, players, **options)
        assert p.winner is not None and set(p.tokens[p.winner]) == {META}


@pytest.mark.parametrize(("better", "worse", "least"), [(NORMAL, FACIL, 80), (DIFICIL, NORMAL, 62)])
def test_each_level_beats_the_one_below(better, worse, least):
    """Of 120 partidas, taking turns at each place."""
    won = 0
    for seed in range(120):
        levels = [better, worse] if seed % 2 else [worse, better]
        winner = play(levels, seed).winner
        won += winner is not None and levels[winner] == better
    assert won >= least
