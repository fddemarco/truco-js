"""Truco: a play is a mano, worth the points it pays a team (its envido, its flor, its truco)."""

import random
from collections.abc import Iterator

from app.bots.settings import PRESETS
from app.bots.strategy import choose_action
from app.truco.config import Format, GameConfig
from app.truco.match import Match


def plays(rng: random.Random) -> Iterator[int]:
    match = Match(first_dealer=0, rng=rng, config=GameConfig(format=rng.choice(list(Format))))
    bots = [rng.choice(PRESETS).settings for _ in range(6)]
    while not match.finished:
        if match.hand is None:
            match.deal()
        hand = match.hand
        assert hand is not None and hand.to_act is not None
        match.play(choose_action(hand, bots[hand.to_act], rng), hand.to_act)
    yield from (points for mano in match.history for points in mano.points if points)
