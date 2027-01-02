"""Generala: a play is a box written, worth its points. A generala served wins the match
(G5.2): worth the most a box can be."""

import random
from collections.abc import Iterator

from app.generala.bots import GeneralaLevel, choose
from app.generala.game import Config, Match

SERVED = 100


def plays(rng: random.Random) -> Iterator[int]:
    p = Match(Config(rng.choice([2, 3, 4]), double=True), rng)
    p.deal()
    levels = [rng.choice(list(GeneralaLevel)) for _ in range(6)]
    while not p.finished:
        seat = p.to_act
        assert seat is not None
        choice = choose(p, seat, levels[seat], rng)
        if choice.box is None:
            p.roll(seat, choice.keep)
        else:
            p.write(seat, choice.box)
    for e in p.events:
        if e.kind == "served":
            yield SERVED
        elif e.kind == "write" and e.points is not None:
            yield e.points
