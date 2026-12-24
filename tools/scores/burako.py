"""Burako: a play is what a turn puts down, worth its tiles (U1.3) and its bonuses (U10)."""

import random
from collections.abc import Iterator

from app.burako.bots import BurakoLevel, choose
from app.burako.game import BurakoFormat, Config, Event, Hand
from app.burako.tiles import total


def worth(e: Event) -> int:
    match e.kind:
        case "bajar":
            return total(e.tiles)
        case "canasta":
            return 200 if e.pure else 100
        case "cerrar":
            return 100
    return 0


def plays(rng: random.Random) -> Iterator[int]:
    hand = Hand(Config(rng.choice(list(BurakoFormat))), rng)
    level = rng.choice([BurakoLevel.FACIL, BurakoLevel.NORMAL])  # a dificil one is slow
    while (seat := hand.to_act) is not None:
        shown = len(hand.events)
        hand.play(seat, choose(hand, seat, level, rng))
        if points := sum(map(worth, hand.events[shown:])):
            yield points
