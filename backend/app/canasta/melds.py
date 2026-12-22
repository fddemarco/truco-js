"""Juegos and canastas (K6), and the two searches the table and the bots need: the cheapest
way to open (`opening`) and the best way to put a whole hand down (`way_out`)."""

from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass, field

from app.canasta.cards import (
    NUMBERS,
    THREE,
    Card,
    is_black_three,
    is_wild,
    order,
    total,
    value,
)

MAX_WILDS = 3  # (K6.2)
CANASTA = 7  # (K6.4)
CLEAN_BONUS = 500  # (K10.2)
DIRTY_BONUS = 300


@dataclass
class Meld:
    """A side's juego of one number, whoever put it down (K6.3)."""

    number: int
    cards: list[Card] = field(default_factory=list)

    @property
    def wilds(self) -> int:
        return sum(1 for c in self.cards if is_wild(c))

    @property
    def naturals(self) -> int:
        return len(self.cards) - self.wilds

    @property
    def canasta(self) -> bool:
        return len(self.cards) >= CANASTA

    @property
    def clean(self) -> bool:
        return self.wilds == 0

    @property
    def bonus(self) -> int:
        if not self.canasta:
            return 0
        return CLEAN_BONUS if self.clean else DIRTY_BONUS


@dataclass(frozen=True)
class Lay:
    """Cards that go down together in the juego of `number`: a new one, or more for one the
    side has."""

    number: int
    cards: tuple[Card, ...]


type Melds = Mapping[int, Meld]


def refusal(lay: Lay, meld: Meld | None) -> str | None:
    """Why `lay` can't go down on `meld` (None: a new juego), or None if it can (K6)."""
    if lay.number == THREE:
        # (K8.5): whether the seat goes out with them is the hand's to say
        if not all(is_black_three(c) for c in lay.cards):
            return "threes go down without comodines"
        return None if len(lay.cards) >= 3 else "a juego needs three cards"
    if lay.number not in NUMBERS:
        return "a juego is of one number, from 4 to the ace"
    if any(not is_wild(c) and c.number != lay.number for c in lay.cards):
        return "a juego's cards have the same number"
    after = Meld(lay.number, [*(meld.cards if meld else []), *lay.cards])
    if after.naturals < 2:
        return "a juego needs two natural cards"
    if after.wilds > MAX_WILDS:
        return "a juego has three comodines at most"
    return None if len(after.cards) >= 3 else "a juego needs three cards"


def by_number(cards: Iterable[Card]) -> dict[int, list[Card]]:
    """The natural cards that can make juegos, by number."""
    out: dict[int, list[Card]] = {}
    for c in cards:
        if not is_wild(c) and c.number != THREE:
            out.setdefault(c.number, []).append(c)
    return out


def opening(cards: Sequence[Card], minimum: int, top: Card | None = None) -> list[Lay] | None:
    """The cheapest juegos from `cards` that reach `minimum` (K6.5, K6.6): as few comodines as
    can be, then as few cards. With `top` (the pozo's), one of them uses it with two natural
    cards of the hand, and `top` counts but isn't in the `Lay` (K7.3, K7.5)."""
    groups = {n: held for n, held in by_number(cards).items() if len(held) >= 2}
    if top is not None and top.number not in groups:
        return None
    numbers = sorted(groups, key=lambda n: (top is None or n != top.number, -value(groups[n][0])))
    wilds = sorted((c for c in cards if is_wild(c)), key=value)
    best: tuple[tuple[int, int], list[Lay]] | None = None

    def search(i: int, points: int, used: int, lays: list[Lay], pool: list[Card]) -> None:
        nonlocal best
        cost = (used, sum(len(x.cards) for x in lays))
        if best is not None and cost >= best[0]:
            return
        if points >= minimum and lays:
            best = cost, list(lays)
            return
        if i == len(numbers):
            return
        number = numbers[i]
        held = groups[number]
        forced = top is not None and number == top.number
        base = total(held) + (value(top) if forced and top is not None else 0)
        size = len(held) + forced
        for w in range(min(MAX_WILDS, len(pool) - used) + 1):
            if size + w >= 3:
                lay = Lay(number, (*held, *pool[used : used + w]))
                gained = base + total(pool[used : used + w])
                search(i + 1, points + gained, used + w, [*lays, lay], pool)
        if not forced:
            search(i + 1, points, used, lays, pool)

    search(0, 0, 0, [], wilds)  # twos first
    search(0, 0, 0, [], wilds[::-1])  # one joker may do what two twos would
    return best[1] if best is not None else None


@dataclass(frozen=True)
class WayOut:
    """How a hand goes down whole: the juegos, and the card thrown to end, if one is."""

    lays: tuple[Lay, ...]
    discard: Card | None


def way_out(cards: Sequence[Card], melds: Melds, canastas: int, minimum: int) -> WayOut | None:
    """The best way to get rid of every card at once, leaving the side with `canastas` at
    least (K8.1, K8.2); `minimum` is what it still has to open with (0: it opened). The best
    is the one worth the most, so clean canastas stay clean when they can."""
    alone = [n for n, held in by_number(cards).items() if len(held) == 1 and n not in melds]
    if len(alone) > 1:
        return None  # one can be thrown, the other has nowhere to go
    best: tuple[int, WayOut] | None = None
    options: list[Card | None] = [None, *sorted(set(cards), key=order)]
    for discard in options:
        rest = list(cards)
        if discard is not None:
            rest.remove(discard)
        if total(rest) < minimum:
            continue
        found = _all_down(rest, melds, canastas)
        if found is None:
            continue
        lays, bonus = found
        worth = bonus + total(rest)
        if best is None or worth > best[0]:
            best = worth, WayOut(tuple(lays), discard)
    return best[1] if best is not None else None


def _all_down(rest: list[Card], melds: Melds, canastas: int) -> tuple[list[Lay], int] | None:
    """Every card of `rest` in juegos, and what the side's canastas are then worth."""
    threes = [c for c in rest if is_black_three(c)]
    if len(threes) in (1, 2):
        return None  # (K8.5)
    held = by_number(rest)
    if any(len(held[n]) < 2 and n not in melds for n in held):
        return None  # (K6.2)
    wilds = [c for c in rest if is_wild(c)]
    numbers = [n for n in NUMBERS if n in held or n in melds]
    # By comodines still to place and canastas so far: the best bonus and how many comodines
    # each number took.
    states: dict[tuple[int, int], tuple[int, tuple[int, ...]]] = {(len(wilds), 0): (0, ())}
    for n in numbers:
        old = melds.get(n)
        old_wilds = old.wilds if old else 0
        size = (len(old.cards) if old else 0) + len(held.get(n, ()))
        after: dict[tuple[int, int], tuple[int, tuple[int, ...]]] = {}
        for (left, done), (bonus, taken) in states.items():
            for w in range(min(left, MAX_WILDS - old_wilds) + 1):
                if size + w < 3:
                    continue
                canasta = size + w >= CANASTA
                gain = (DIRTY_BONUS if old_wilds + w else CLEAN_BONUS) if canasta else 0
                key = left - w, min(canastas, done + canasta)
                if key not in after or bonus + gain > after[key][0]:
                    after[key] = bonus + gain, (*taken, w)
        states = after
    if (0, canastas) not in states:
        return None
    bonus, taken = states[0, canastas]
    lays: list[Lay] = [Lay(THREE, tuple(threes))] if threes else []
    for n, w in zip(numbers, taken, strict=True):
        placed, wilds = wilds[:w], wilds[w:]
        if n in held or placed:
            lays.append(Lay(n, (*held.get(n, ()), *placed)))
    return lays, bonus
