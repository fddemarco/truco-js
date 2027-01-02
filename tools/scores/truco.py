"""Truco: a play is a hand, worth the points a team wins it by: what it pays them (its envido, its
flor, its truco) less what it pays the rivals.

Each kind of hand has its own table, by its players: a pica-pica adds up a duel per pair, so the
more players, the more it is won by, and one table for all would cheer it far too often.
"""

import random
from collections.abc import Iterator

from app.bots.settings import PRESETS
from app.bots.strategy import choose_action
from app.truco.config import Format, GameConfig
from app.truco.match import Match


def plays(rng: random.Random) -> Iterator[tuple[str, int]]:
    match = Match(first_dealer=0, rng=rng, config=GameConfig(format=rng.choice(list(Format))))
    bots = [rng.choice(PRESETS).settings for _ in range(6)]
    while not match.finished:
        if match.hand is None:
            match.deal()
        hand = match.hand
        assert hand is not None and hand.to_act is not None
        match.play(choose_action(hand, bots[hand.to_act], rng), hand.to_act)
    for opener in match.history:
        if margin := abs(opener.points[0] - opener.points[1]):
            yield f"{opener.kind}-{match.players}", margin
