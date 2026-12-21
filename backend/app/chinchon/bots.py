"""Chinchón's server bots, at three levels, each a pure function of what one seat sees (its
cards, the pozo's top card; never the mazo or another hand).

- `facil`: takes the pozo only when the card makes a juego at once, throws its highest loose
  card, cuts whenever it can.
- `normal`: takes the pozo when it leaves fewer points than the hand has now, throws the
  card whose loss leaves the fewest points (the highest on a tie), cuts whenever it can.
- `dificil`: as `normal`, and also keeps cards that are one away from a juego (a pair, two
  of a suit close together), and holds a cut worth little for a menos diez while the mazo is
  young.
"""

import random
from enum import StrEnum

from app.chinchon.cards import Card, Comodin, Piece, points
from app.chinchon.game import Hand, Move, Phase
from app.chinchon.melds import arrange


class ChinchonLevel(StrEnum):
    FACIL = "facil"
    NORMAL = "normal"
    DIFICIL = "dificil"


def _loose(cards: list[Piece], numbers: tuple[int, ...]) -> int:
    return arrange(cards, numbers).points


def _potential(cards: list[Piece], numbers: tuple[int, ...]) -> float:
    """How close the loose cards are to juegos: a pair counts, and so do two of a suit within
    two steps of each other (C5)."""
    loose = [c for c in arrange(cards, numbers).loose if isinstance(c, Card)]
    found = 0.0
    for i, a in enumerate(loose):
        for b in loose[i + 1 :]:
            if (
                a.number == b.number
                or a.suit == b.suit
                and abs(numbers.index(a.number) - numbers.index(b.number)) <= 2
            ):
                found += 1
    return found


def _after_throw(hand: list[Piece], card: Piece) -> list[Piece]:
    rest = list(hand)
    rest.remove(card)
    return rest


def _best_throw(hand: Hand, seat: int, level: ChinchonLevel) -> Piece:
    numbers = hand.config.numbers
    cards = hand.hands[seat]
    options = [c for c in cards if hand.can_throw(c)]

    def cost(card: Piece) -> tuple[float, int]:
        rest = _after_throw(cards, card)
        score: float = _loose(rest, numbers)
        if level == ChinchonLevel.DIFICIL:
            score -= 2.5 * _potential(rest, numbers)
        return (score, -points(card))

    return min(options, key=cost)


def choose(hand: Hand, seat: int, level: ChinchonLevel, rng: random.Random) -> Move:
    """The bot's move for `seat`, always one of `hand.legal(seat)`."""
    legal = hand.legal(seat)
    if not legal:
        raise ValueError(f"seat {seat} has no move")
    numbers = hand.config.numbers
    cards = hand.hands[seat]
    if hand.phase == Phase.DRAW:
        top = hand.pozo[-1]
        with_top = [*cards, top]
        # The hand at its best after taking the top card and throwing another one.
        after = min(
            _loose(_after_throw(with_top, c), numbers) for c in cards if not isinstance(c, Comodin)
        )
        now = _loose(cards, numbers)
        if level == ChinchonLevel.FACIL:
            take = top not in arrange(with_top, numbers).loose
        elif level == ChinchonLevel.NORMAL:
            take = after < now - points(top) // 2
        else:
            take = after < now - 1
        return Move("robar", "pozo" if take else "mazo")

    cuts = [m for m in legal if m.kind == "cortar"]
    if cuts:
        best = min(cuts, key=lambda m: _loose(_after_throw(cards, m.card), numbers))  # type: ignore[arg-type]
        left = _loose(_after_throw(cards, best.card), numbers)  # type: ignore[arg-type]
        young = len(hand.stock) > 20
        hold = level == ChinchonLevel.DIFICIL and left > 0 and young and left <= 2
        if level == ChinchonLevel.FACIL and rng.random() < 0.2:
            hold = True
        if not hold:
            return best
    if level == ChinchonLevel.FACIL:
        loose = [c for c in arrange(cards, numbers).loose if hand.can_throw(c)] or [
            c for c in cards if hand.can_throw(c)
        ]
        return Move("tirar", card=max(loose, key=points))
    return Move("tirar", card=_best_throw(hand, seat, level))
