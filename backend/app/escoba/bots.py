"""Escoba's server bots, at three levels, each a pure function of the hand as one seat
sees it (its cards, the table, what was lifted; never another seat's hand).

- `facil`: a random legal move.
- `normal`: takes what is worth the most (an escoba, the siete de oro, sevens and oros, the
  most cards); when it can't take, drops its least useful card.
- `dificil`: as `normal`, and never leaves the rival an escoba it can avoid: a table it
  leaves summing 5 to 14 can be swept by one card, so it prefers a move that doesn't.
"""

import random
from enum import StrEnum

from app.cards import Suit
from app.escoba.cards import SIETE_DE_ORO, Card, value
from app.escoba.game import FIFTEEN, Hand, Move


class EscobaLevel(StrEnum):
    FACIL = "facil"
    NORMAL = "normal"
    DIFICIL = "dificil"


def _card_worth(c: Card) -> float:
    """How much a card counts towards the hand's points (E8): the siete de oro most, then
    sevens (setenta), oros, sixes and aces (setenta), the rest one card each."""
    worth = 1.0
    if c == SIETE_DE_ORO:
        worth += 6
    if c.number == 7:
        worth += 3
    if c.suit == Suit.ORO:
        worth += 1.5
    if c.number in (6, 1):
        worth += 1
    return worth


def _take_worth(hand: Hand, move: Move) -> float:
    lifted = (move.card, *move.take)
    escoba = len(move.take) == len(hand.table)
    return sum(_card_worth(c) for c in lifted) + (20 if escoba else 0)


def _sweepable(table_sum: int) -> bool:
    """One card (1 to 10) lifts a whole table summing 5 to 14 (E6.1)."""
    return FIFTEEN - 10 <= table_sum <= FIFTEEN - 1


def _score(hand: Hand, move: Move, careful: bool) -> float:
    if move.take:
        score = 100 + _take_worth(hand, move)
        left = sum(value(c) for c in hand.table) - sum(value(c) for c in move.take)
    else:
        # Keep good cards: drop the one worth least, and low cards tie up the table less.
        score = -_card_worth(move.card) - value(move.card) / 20
        left = sum(value(c) for c in hand.table) + value(move.card)
    remains = bool(hand.table) and (len(move.take) < len(hand.table) or not move.take)
    if careful and remains and _sweepable(left):
        score -= 15
    return score


def choose(hand: Hand, seat: int, level: EscobaLevel, rng: random.Random) -> Move:
    """The bot's move for `seat`, always one of `hand.legal(seat)`."""
    legal = hand.legal(seat)
    if not legal:
        raise ValueError(f"seat {seat} has no move")
    if level == EscobaLevel.FACIL:
        return rng.choice(legal)
    careful = level == EscobaLevel.DIFICIL
    best = max(_score(hand, m, careful) for m in legal)
    return rng.choice([m for m in legal if _score(hand, m, careful) == best])
