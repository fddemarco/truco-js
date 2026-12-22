"""Conga's server bots, at three levels, each a pure function of what one seat sees (its
cards, the pozo as it was thrown, what the others took from it; never the mazo or another
hand).

- `facil`: takes the pozo only when the card makes a juego at once, throws any loose card
  half of the time and its highest the other half, and lets some cuts go by.
- `normal`: chinchón's (`app/chinchon/bots.py`): the fewest loose points at every step, and
  cuts as soon as it can.
- `dificil`: weighs a hand's loose points (more as the mazo runs down, when a cut is nearer)
  against its outs, the unseen cards that would make or grow a juego; doesn't feed the next
  player what they collect; cuts as soon as it can. The weights are those the bot lab tuned
  for chinchón (`heur-tuned-1`), checked at conga by hands played against the other levels.
"""

import random

from app.chinchon.bots import ChinchonLevel
from app.chinchon.bots import choose as choose_chinchon
from app.chinchon.cards import Card, Comodin, Piece, points
from app.chinchon.game import HAND_SIZE, Hand, Move, Phase
from app.chinchon.melds import arrange, is_escalera, is_meld, is_pierna

OUTS = 0.206  # an out's worth, against the points it would save
LATE = 2.994  # how much more loose points weigh as the mazo runs down
TAKE = 6.0  # what the pozo's card must add over the hand as it is (all see it taken)
FEED = 3.731  # throwing what the next player collects
PAIR = 0.951  # two loose cards close to a juego


def choose(hand: Hand, seat: int, level: ChinchonLevel, rng: random.Random) -> Move:
    """The bot's move for `seat`, always one of `hand.legal(seat)`."""
    if level == ChinchonLevel.DIFICIL:
        return _dificil(hand, seat)
    if level == ChinchonLevel.FACIL:
        return _facil(hand, seat, rng)
    return choose_chinchon(hand, seat, level, rng)


def _without(cards: list[Piece], card: Piece) -> list[Piece]:
    rest = list(cards)
    rest.remove(card)
    return rest


def _facil(hand: Hand, seat: int, rng: random.Random) -> Move:
    move = choose_chinchon(hand, seat, ChinchonLevel.FACIL, rng)
    if move.kind == "robar" or rng.random() < 0.5:
        return move
    loose = [c for c in arrange(hand.hands[seat], hand.config.numbers).loose if hand.can_throw(c)]
    return Move("tirar", card=rng.choice(loose)) if loose else move


# --- dificil -------------------------------------------------------------------------------


def known(hand: Hand, seat: int) -> list[Piece]:
    """The cards `seat` took from the pozo and still holds, as everyone saw."""
    held: list[Piece] = []
    for e in hand.events:
        if e.seat != seat or e.card is None:
            continue
        if e.kind == "robar":
            held.append(e.card)
        elif e.kind == "tirar" and e.card in held:
            held.remove(e.card)
    return held


def unseen(hand: Hand, seat: int) -> list[Piece]:
    """The cards that may still come: not in `seat`'s hand, the pozo or known to be held."""
    seen = {*hand.hands[seat], *hand.pozo}
    for other in hand.seats:
        seen.update(known(hand, other))
    return [c for c in hand.config.cards() if c not in seen]


def _near(a: Card, b: Card, numbers: tuple[int, ...]) -> bool:
    """One card away from a juego: the same number, or the same suit within two steps."""
    return a.number == b.number or (
        a.suit == b.suit and abs(numbers.index(a.number) - numbers.index(b.number)) <= 2
    )


def _outs(cards: list[Piece], pool: list[Piece], numbers: tuple[int, ...]) -> int:
    laid = arrange(cards, numbers)
    free = [c for c in laid.loose if isinstance(c, Card)]
    pairs = [(a, b) for i, a in enumerate(free) for b in free[i + 1 :] if _near(a, b, numbers)]

    def helps(card: Piece) -> bool:
        if isinstance(card, Comodin):
            return len(free) >= 2 or bool(laid.melds)
        return any(is_meld([a, b, card], numbers) for a, b in pairs) or any(
            is_escalera([*m, card], numbers) or is_pierna([*m, card]) for m in laid.melds
        )

    return sum(helps(c) for c in pool)


def _worth(hand: Hand, cards: list[Piece], pool: list[Piece]) -> float:
    """What holding `cards` is worth: the higher, the better."""
    numbers = hand.config.numbers
    laid = arrange(cards, numbers)
    whole = len(hand.config.cards()) - HAND_SIZE * len(hand.seats) - 1
    left = min(1.0, len(hand.stock) / max(1, whole))
    chance = _outs(cards, pool, numbers) / len(pool) if pool else 0.0
    free = [c for c in laid.loose if isinstance(c, Card)]
    pairs = sum(_near(a, b, numbers) for i, a in enumerate(free) for b in free[i + 1 :])
    return (
        -laid.points * (1 + LATE * (1 - left))
        + OUTS * chance * laid.points * left * 6
        + PAIR * pairs
    )


def _best_throw(
    hand: Hand, seat: int, cards: list[Piece], pool: list[Piece], banned: Piece | None
) -> tuple[Piece, float]:
    """The card to throw from eight, and what the seven left are worth."""
    numbers = hand.config.numbers
    after = hand.seats[(hand.seats.index(seat) + 1) % len(hand.seats)]
    theirs = [c for c in known(hand, after) if isinstance(c, Card)]

    def value(card: Card) -> float:
        feeds = any(_near(card, t, numbers) for t in theirs)
        # On a tie, the higher card goes.
        return _worth(hand, _without(cards, card), pool) - FEED * feeds + points(card) / 1000

    options = [c for c in cards if isinstance(c, Card) and c != banned]
    best = max(options, key=value)
    return best, value(best)


def _dificil(hand: Hand, seat: int) -> Move:
    cards = hand.hands[seat]
    pool = unseen(hand, seat)
    if hand.phase == Phase.DRAW:
        if not hand.pozo_open:
            return Move("robar", "mazo")
        top = hand.pozo[-1]
        _, taking = _best_throw(hand, seat, [*cards, top], pool, banned=top)
        return Move("robar", "pozo" if taking > _worth(hand, cards, pool) + TAKE else "mazo")
    cuts = [m.card for m in hand.legal(seat) if m.kind == "cortar" and m.card is not None]
    if cuts:
        numbers = hand.config.numbers
        return Move(
            "cortar", card=min(cuts, key=lambda c: arrange(_without(cards, c), numbers).points)
        )
    card, _ = _best_throw(hand, seat, cards, pool, hand.taken)
    return Move("tirar", card=card)
