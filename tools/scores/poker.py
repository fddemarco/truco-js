"""Poker: a play is a pozo won, worth the part of the table's chips in it, in hundredths."""

import random
from collections.abc import Iterator

from app.poker.bots import PokerLevel, choose
from app.poker.game import Config, Partida

STACK = 1000


def plays(rng: random.Random) -> Iterator[int]:
    levels = [rng.choice(list(PokerLevel)) for _ in range(rng.randint(2, 6))]
    p = Partida(Config(len(levels), STACK, 8), rng)
    while not p.finished:
        hand = p.deal()
        while not hand.finished:
            if hand.due:
                hand.advance()
                continue
            seat = hand.to_act
            assert seat is not None
            hand.play(seat, choose(hand, seat, levels[seat], rng))
        for e in hand.events:
            if e.kind == "pozo" and e.amount is not None:
                yield 100 * e.amount // (STACK * len(levels))
        p.close()
