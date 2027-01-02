"""Wordboard: a play is a word laid down, worth its points."""

import random
from collections.abc import Iterator

from app.wordboard.bots import WordboardLevel, choose
from app.wordboard.game import Config, Match
from app.wordboard.tiles import Language


def plays(rng: random.Random) -> Iterator[int]:
    levels = [rng.choice(list(WordboardLevel)) for _ in range(rng.choice([2, 2, 3, 4]))]
    p = Match(Config(len(levels), rng.choice(list(Language))), rng)
    p.deal()
    while not p.finished:
        seat = p.to_act
        assert seat is not None
        choice = choose(p, seat, levels[seat], rng)
        if choice.play is not None:
            yield p.play(seat, choice.play.placed).points
        elif choice.change:
            p.swap(seat, choice.change)
        else:
            p.skip(seat)
