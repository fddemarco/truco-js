"""Server bots for hold'em: facil, normal and dificil. Each sees what its seat sees: its two
cards, the board, the chips and what everyone did (`Hand.events`), never another seat's cards.

They weigh a move by the pot they expect to win: `equity` deals the unknown cards many times
and counts. The levels differ in who they imagine across the table and what they do with it:

- facil: a guess from a few deals; pays too much, seldom raises, never bluffs on purpose.
- normal: plays good hands for their price against rivals who could hold anything.
- dificil: gives each rival the hands their bets tell of, minds its position and short
  stacks, sizes its bets and bluffs now and then.
"""

import random
from dataclasses import dataclass
from enum import StrEnum

from app.cards.english import EnglishCard
from app.poker.game import CHIP, IGUALAR, IRSE, PASAR, Hand, Move, Options, Street
from app.poker.hands import index, score_of
from app.poker.preflop import STRENGTH

_VALUES = "23456789TJQKA"


class PokerLevel(StrEnum):
    FACIL = "facil"
    NORMAL = "normal"
    DIFICIL = "dificil"


SAMPLES = {PokerLevel.FACIL: 40, PokerLevel.NORMAL: 200, PokerLevel.DIFICIL: 300}


def strength(a: int, b: int) -> float:
    """How good two cards are to start with: the share of deals at least as good."""
    high, low = max(a, b), min(a, b)
    name = _VALUES[high >> 2] + _VALUES[low >> 2]
    if high >> 2 != low >> 2:
        name += "s" if high & 3 == low & 3 else "o"
    return STRENGTH[name]


@dataclass(frozen=True)
class Range:
    """What a rival may hold: a starting hand among the best `share`, and the best on this
    board of `picks` such hands (more, the more they bet)."""

    share: float = 1.0
    picks: int = 1


ANYTHING = Range()


def _draw(deck: list[int], used: set[int], hold: Range, rng: random.Random) -> tuple[int, int]:
    """Two cards still out there, from the range if a few tries find them."""
    best = (0, 0)
    best_strength = 2.0
    for _ in range(12 if hold.share < 1 else 1):
        a = b = -1
        while a in used or a < 0:
            a = deck[int(rng.random() * len(deck))]
        while b in used or b == a or b < 0:
            b = deck[int(rng.random() * len(deck))]
        if hold.share >= 1:
            return a, b
        s = strength(a, b)
        if s <= hold.share:
            return a, b
        if s < best_strength:
            best, best_strength = (a, b), s
    return best


def equity(
    hole: tuple[EnglishCard, ...],
    board: list[EnglishCard],
    rivals: list[Range],
    rng: random.Random,
    samples: int,
) -> float:
    """The share of the pot `hole` wins on average, once every card is dealt."""
    mine = [index(c) for c in hole]
    shown = [index(c) for c in board]
    known = {*mine, *shown}
    deck = [c for c in range(52) if c not in known]
    missing = 5 - len(shown)
    won = 0.0
    for _ in range(samples):
        used: set[int] = set()
        hands = []
        for hold in rivals:
            hand = _draw(deck, used, hold, rng)
            if hold.picks > 1 and shown:
                others = [_draw(deck, used, hold, rng) for _ in range(hold.picks - 1)]
                hand = max([hand, *others], key=lambda h: score_of([*h, *shown]))
            used.update(hand)
            hands.append(hand)
        end = list(shown)
        for _ in range(missing):
            card = -1
            while card in used or card < 0:
                card = deck[int(rng.random() * len(deck))]
            used.add(card)
            end.append(card)
        score = score_of([*mine, *end])
        ties = 1
        for hand in hands:
            other = score_of([*hand, *end])
            if other > score:
                break
            ties += other == score
        else:
            won += 1 / ties
    return won / samples


def ranges(hand: Hand, seat: int) -> list[Range]:
    """What each rival's moves say they hold (dificil)."""
    share = {s: 1.0 for s in hand.live if s != seat}
    picks = dict.fromkeys(share, 1)
    preflop, raises = True, 0
    for e in hand.events:
        if e.kind == "calle":
            preflop = False
        elif e.kind == "subir" and preflop:
            raises += 1
            if e.seat in share:
                share[e.seat] = 0.25 if raises == 1 else 0.09
        elif e.kind == "igualar" and preflop and e.seat in share:
            share[e.seat] = min(share[e.seat], (0.65, 0.35, 0.12)[min(raises, 2)])
        elif e.kind == "igualar" and e.seat in picks:
            picks[e.seat] = max(2, picks[e.seat])
        elif e.kind in ("apostar", "subir") and e.seat in picks:
            picks[e.seat] = min(4, picks[e.seat] + (2 if e.kind == "subir" else 1))
    # Heads-up everyone plays more hands.
    loose = 1.8 if len(hand.seats) == 2 else 1.0
    return [Range(min(1.0, share[s] * loose), picks[s]) for s in share]


def _to(hand: Hand, options: Options, amount: float) -> Move | None:
    """A bet of about `amount` in front, within the rules; nearly everything is all-in."""
    if options.min_to is None or options.max_to is None:
        return None
    to = max(options.min_to, round(amount / CHIP) * CHIP)
    if to >= 0.7 * options.max_to:
        to = options.max_to
    return Move("apostar", min(to, options.max_to))


def _pot_bet(hand: Hand, seat: int, options: Options, share: float) -> Move | None:
    """A bet or raise of a share of the pot, counting the call first."""
    pot = hand.pot + options.call
    return _to(hand, options, hand.bets[seat] + options.call + share * pot)


def _stay(options: Options) -> Move:
    return IGUALAR if options.call else PASAR


def _give_up(options: Options) -> Move:
    return IRSE if options.call else PASAR


def chance(hand: Hand, seat: int, rng: random.Random, samples: int = 400) -> float:
    """How much of the pot `seat` wins on average, against what each rival's bets tell of."""
    return equity(hand.holes[seat], hand.board, ranges(hand, seat), rng, samples)


def choose(hand: Hand, seat: int, level: PokerLevel, rng: random.Random) -> Move:
    options = hand.options(seat)
    assert options is not None
    match level:
        case PokerLevel.FACIL:
            return _facil(hand, seat, options, rng)
        case PokerLevel.NORMAL:
            return _normal(hand, seat, options, rng)
        case PokerLevel.DIFICIL:
            return _dificil(hand, seat, options, rng)


def _price(hand: Hand, options: Options) -> float:
    """The share of the pot a call has to win to be worth it."""
    return options.call / (hand.pot + options.call) if options.call else 0.0


def _facil(hand: Hand, seat: int, options: Options, rng: random.Random) -> Move:
    rivals = len(hand.live) - 1
    # It sees only one rival, however many there are.
    wins = equity(hand.holes[seat], hand.board, [ANYTHING], rng, SAMPLES[PokerLevel.FACIL])
    wins += rng.uniform(-0.15, 0.15)
    if wins > 0.8 and rng.random() < 0.5:
        return _pot_bet(hand, seat, options, 0.4) or _stay(options)
    if not options.call:
        if wins > 0.6 and rng.random() < 0.3:
            return _to(hand, options, hand.big * rng.choice((1, 2))) or PASAR
        return PASAR
    big_call = options.call > 0.4 * hand.stacks[seat]
    needed = max(_price(hand, options), 0.3 + 0.03 * rivals) + (0.08 if big_call else 0)
    return IGUALAR if wins > needed else IRSE


def _normal(hand: Hand, seat: int, options: Options, rng: random.Random) -> Move:
    rivals = len(hand.live) - 1
    if hand.street == Street.PREFLOP:
        good = strength(*(index(c) for c in hand.holes[seat]))
        if len(hand.seats) == 2:
            good /= 2.2
        elif len(hand.seats) == 3:
            good /= 1.5
        raised = hand.current > hand.big
        if good < (0.05 if raised else 0.16):
            size = 3 * hand.current if raised else (2.5 + 0.5 * _limpers(hand)) * hand.big
            return _to(hand, options, size) or _stay(options)
        if not options.call:
            return PASAR
        deep = options.call / (hand.stacks[seat] + hand.bets[seat])
        limit = 0.35 if not raised else 0.22 if deep < 0.15 else 0.1 if deep < 0.4 else 0.05
        cheap = options.call <= hand.big / 2 and good < 0.6
        return IGUALAR if good < limit or cheap else IRSE
    wins = equity(
        hand.holes[seat], hand.board, [ANYTHING] * rivals, rng, SAMPLES[PokerLevel.NORMAL]
    )
    fair = 1 / (rivals + 1)
    if not options.call:
        if wins > fair + 0.18:
            return _pot_bet(hand, seat, options, 0.6) or PASAR
        return PASAR
    # A bet means something: it asks for more than the price.
    price = _price(hand, options)
    if wins > 0.85 or (wins > fair + 0.33 and price < 0.3 and rng.random() < 0.5):
        return _pot_bet(hand, seat, options, 0.8) or IGUALAR
    return IGUALAR if wins > price + 0.1 + 0.25 * price else IRSE


def _limpers(hand: Hand) -> int:
    return sum(e.kind == "igualar" for e in hand.events)


def _dificil(hand: Hand, seat: int, options: Options, rng: random.Random) -> Move:
    if hand.street == Street.PREFLOP:
        return _dificil_preflop(hand, seat, options, rng)
    rivals = ranges(hand, seat)
    wins = equity(hand.holes[seat], hand.board, rivals, rng, SAMPLES[PokerLevel.DIFICIL])
    n = len(rivals)
    last = hand.live[-1] == seat  # acts last on every street
    pot = hand.pot
    behind = min(hand.stacks[seat], max(hand.stacks[s] for s in hand.live if s != seat))
    drawing = hand.street != Street.RIVER and 0.25 < wins < 0.5
    if not options.call:
        value = 0.56 if n == 1 else 0.45 if n == 2 else 0.38
        if wins > value + 0.22:
            return _pot_bet(hand, seat, options, rng.choice((0.6, 0.75, 1.0))) or PASAR
        if wins > value:
            return _pot_bet(hand, seat, options, rng.choice((0.4, 0.5, 0.6))) or PASAR
        # A bluff: more often acting last, with a draw and against one rival.
        bluff = (0.12 if last else 0.04) + (0.12 if drawing else 0)
        if n == 1 and rng.random() < bluff:
            return _pot_bet(hand, seat, options, 0.5) or PASAR
        return PASAR
    price = _price(hand, options)
    if wins > (0.72 if n == 1 else 0.62):
        # With little left behind there is nothing to keep it for.
        share = 1.0 if behind > pot else 5.0
        return _pot_bet(hand, seat, options, share) or IGUALAR
    if drawing and n == 1 and behind > pot and rng.random() < 0.12:
        return _pot_bet(hand, seat, options, 0.9) or IGUALAR
    # A little over the price: whoever bets again on the next street makes it dearer.
    return IGUALAR if wins > price + 0.04 else IRSE


def _dificil_preflop(hand: Hand, seat: int, options: Options, rng: random.Random) -> Move:
    good = strength(*(index(c) for c in hand.holes[seat]))
    dealt = len(hand.seats)
    # How many are still to speak after this seat, which decides how much it can open.
    after = [s for s in hand.live if s != seat and hand.stacks[s] and not _spoke(hand, s)]
    open_share = {0: 0.45, 1: 0.6, 2: 0.42, 3: 0.3, 4: 0.23}.get(len(after), 0.18)
    if dealt == 2:
        open_share = 0.75
    mine = hand.stacks[seat] + hand.bets[seat]
    most = max(hand.stacks[s] + hand.bets[s] for s in hand.live if s != seat)
    deep = min(mine, most) / hand.big  # what is really at stake, in big blinds
    raises = sum(e.kind == "subir" for e in hand.events)
    if deep <= 11 and raises == 0:
        # Too short to bet and fold: all-in or nothing.
        shove = min(0.7, open_share * (1.0 if deep > 7 else 1.25 if deep > 4 else 1.6))
        if good <= shove and options.max_to is not None:
            return Move("apostar", options.max_to)
        return _give_up(options)
    if raises == 0:
        if good <= open_share * (0.6 if _limpers(hand) else 1.0):
            size = (2.2 if dealt == 2 else 2.5) + _limpers(hand)
            return _to(hand, options, size * hand.big) or _stay(options)
        cheap = options.call <= hand.big / 2 and good < 0.7
        return _stay(options) if not options.call or cheap else IRSE
    # Someone raised: raise with the best, now and then with a hand that isn't; else the price.
    again = (0.12 if dealt == 2 else 0.055) if raises == 1 else 0.03
    if good <= again or (raises == 1 and deep > 25 and good < 0.35 and rng.random() < 0.05):
        size = options.max_to if deep <= 22 else 3 * hand.current
        return _to(hand, options, size or 0) or _stay(options)
    if not options.call:
        return PASAR
    wins = equity(
        hand.holes[seat], hand.board, ranges(hand, seat), rng, SAMPLES[PokerLevel.DIFICIL]
    )
    # Playing on without acting last costs some of it, unless the call ends the betting.
    all_in = options.call >= hand.stacks[seat]
    margin = 0.0 if all_in else 0.02 if hand.live[-1] == seat else 0.06
    return IGUALAR if wins > _price(hand, options) + margin else IRSE


def _spoke(hand: Hand, seat: int) -> bool:
    """Whether the seat has moved in this hand (posting a blind isn't a move)."""
    return any(e.seat == seat and e.kind in _MOVES for e in hand.events)


_MOVES = ("irse", "pasar", "igualar", "apostar", "subir")
