"""Juegos (C5): escaleras and piernas, with at most one comodín each; the best way to lay a
hand down (`arrange`); and laying cards off on juegos already down (`lay_off`)."""

from collections.abc import Sequence
from dataclasses import dataclass, field
from functools import lru_cache
from itertools import combinations

from app.chinchon.cards import Card, Comodin, Piece, points

MIN_MELD = 3  # (C5.1)
MAX_PIERNA = 4  # (C5.3)


def _split(cards: Sequence[Piece]) -> tuple[list[Card], int]:
    naturals = [c for c in cards if isinstance(c, Card)]
    return naturals, len(cards) - len(naturals)


def is_pierna(cards: Sequence[Piece]) -> bool:
    """Three or four of the same number (C5.3), one comodín at most (C5.4)."""
    naturals, jokers = _split(cards)
    if jokers > 1 or not MIN_MELD <= len(cards) <= MAX_PIERNA or not naturals:
        return False
    return len({c.number for c in naturals}) == 1


def is_escalera(cards: Sequence[Piece], numbers: tuple[int, ...]) -> bool:
    """Three or more in a row of one suit (C5.2), ace only at the bottom (C1.2); a comodín
    fills a gap or an end (C5.4)."""
    naturals, jokers = _split(cards)
    if jokers > 1 or len(cards) < MIN_MELD or not naturals:
        return False
    if len({c.suit for c in naturals}) != 1:
        return False
    if any(c.number not in numbers for c in naturals):
        return False
    places = sorted(numbers.index(c.number) for c in naturals)
    if len(set(places)) != len(places):
        return False
    span = places[-1] - places[0] + 1
    gaps = span - len(places)
    # A comodín not in a gap goes at an end, which must still be in the deck.
    return gaps <= jokers and span + (jokers - gaps) <= len(numbers)


def is_meld(cards: Sequence[Piece], numbers: tuple[int, ...]) -> bool:
    return is_pierna(cards) or is_escalera(cards, numbers)


def is_chinchon(cards: Sequence[Piece], numbers: tuple[int, ...]) -> bool:
    """Seven cards in one escalera with no comodín (C7.3)."""
    return (
        len(cards) == 7 and all(isinstance(c, Card) for c in cards) and is_escalera(cards, numbers)
    )


@dataclass(frozen=True)
class Arrangement:
    """A hand laid down: its juegos and what is left (the cards that count, C7.1)."""

    melds: tuple[tuple[Piece, ...], ...] = ()
    loose: tuple[Piece, ...] = ()

    @property
    def points(self) -> int:
        return sum(points(c) for c in self.loose)


def _key(c: Piece) -> tuple[int, str, int]:
    return (0, "", c.index) if isinstance(c, Comodin) else (c.number, str(c.suit), 0)


@lru_cache(maxsize=4096)
def _arrange(hand: tuple[Piece, ...], numbers: tuple[int, ...]) -> Arrangement:
    n = len(hand)
    melds: list[int] = [
        sum(1 << i for i in combo)
        for size in range(MIN_MELD, n + 1)
        for combo in combinations(range(n), size)
        if is_meld([hand[i] for i in combo], numbers)
    ]
    best: dict[int, tuple[int, int, tuple[int, ...]]] = {0: (0, 0, ())}

    def solve(mask: int) -> tuple[int, int, tuple[int, ...]]:
        """(points left, comodines left, the melds) for the cards in `mask`."""
        if mask in best:
            return best[mask]
        low = (mask & -mask).bit_length() - 1
        rest = solve(mask & ~(1 << low))
        joker = int(isinstance(hand[low], Comodin))
        out = (rest[0] + points(hand[low]), rest[1] + joker, rest[2])
        for m in melds:
            if m & (1 << low) and m & mask == m:
                sub = solve(mask & ~m)
                if (sub[0], sub[1]) < (out[0], out[1]):
                    out = (sub[0], sub[1], (*sub[2], m))
        best[mask] = out
        return out

    _, _, chosen = solve((1 << n) - 1)
    used = 0
    groups = []
    for m in chosen:
        used |= m
        groups.append(tuple(sorted((hand[i] for i in range(n) if m >> i & 1), key=_key)))
    loose = tuple(sorted((hand[i] for i in range(n) if not used >> i & 1), key=_key))
    return Arrangement(tuple(groups), loose)


def arrange(hand: Sequence[Piece], numbers: tuple[int, ...]) -> Arrangement:
    """The juegos that leave the fewest points loose (then the fewest comodines)."""
    return _arrange(tuple(sorted(hand, key=_key)), numbers)


@dataclass
class LaidDown:
    """A player's hand at the end: their own juegos, the cards they laid off on others'
    juegos (C6.3) and what is left."""

    melds: list[list[Piece]] = field(default_factory=list)
    laid_off: list[Piece] = field(default_factory=list)
    loose: list[Piece] = field(default_factory=list)

    @property
    def points(self) -> int:
        return sum(points(c) for c in self.loose)


def lay_off(
    table: list[list[Piece]], cards: Sequence[Piece], numbers: tuple[int, ...]
) -> list[Piece]:
    """Lay as many of `cards` as fit on the juegos in `table` (changed in place), a card at a
    time until none fits; a comodín is never laid off (C5.4). Escaleras first: a card there
    can open the way for the next. Returns the cards laid off."""
    laid: list[Piece] = []
    left = [c for c in cards if isinstance(c, Card)]
    progress = True
    while progress:
        progress = False
        for card in sorted(left, key=lambda c: c.number, reverse=True):
            target = next(
                (m for m in table if is_escalera([*m, card], numbers)),
                None,
            ) or next((m for m in table if is_pierna([*m, card])), None)
            if target is not None:
                target.append(card)
                laid.append(card)
                left.remove(card)
                progress = True
    return laid


def lay_down(hand: Sequence[Piece], table: list[list[Piece]], numbers: tuple[int, ...]) -> LaidDown:
    """A player laying down after a cut (C6.3): their own juegos and lay-offs on `table`,
    whichever leaves the fewest points. The juegos chosen join `table`."""
    cards = tuple(sorted(hand, key=_key))
    n = len(cards)
    best: tuple[int, LaidDown, list[list[Piece]]] | None = None
    for size in range(n + 1):
        for keep in combinations(range(n), size):
            own = arrange([cards[i] for i in keep], numbers)
            if own.loose:
                continue  # these cards don't all make juegos: another choice covers that
            rest = [cards[i] for i in range(n) if i not in keep]
            trial = [list(m) for m in table]
            laid = lay_off(trial, rest, numbers)
            loose = [c for c in rest if c not in laid]
            result = LaidDown([list(m) for m in own.melds], laid, loose)
            if best is None or result.points < best[0]:
                best = (result.points, result, trial)
    assert best is not None
    _, result, trial = best
    table[:] = trial
    table.extend(result.melds)
    return result
