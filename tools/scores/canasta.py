"""Canasta: a play is what a turn puts down, worth its cards (T1.3) and its bonuses (T10)."""

import random
from collections.abc import Iterator

from app.canasta.bots import CanastaLevel, choose
from app.canasta.cards import total
from app.canasta.game import CanastaFormat, Config, Event, Hand


def worth(e: Event) -> int:
    match e.kind:
        case "bajar":
            return total(e.cards)
        case "canasta":
            return 500 if e.clean else 300
        case "cortar":
            return 200 if e.hidden else 100
    return 0


def plays(rng: random.Random) -> Iterator[int]:
    hand = Hand(Config(rng.choice(list(CanastaFormat))), rng)
    level = rng.choice([CanastaLevel.FACIL, CanastaLevel.NORMAL])  # a dificil one is slow
    while (seat := hand.to_act) is not None:
        shown = len(hand.events)
        hand.play(seat, choose(hand, seat, level, rng))
        if points := sum(map(worth, hand.events[shown:])):
            yield points
