"""Juegos and canastas (U5, U6). A juego is only its tiles: `arrange` says what they make and
where each one goes, so a comodín moves by itself when the tile it stood for arrives (U5.5)."""

from collections.abc import Sequence
from dataclasses import dataclass, field
from functools import lru_cache
from typing import Literal

from app.burako.tiles import COLORS, TOP, Tile, order

SMALLEST = 3  # (U5.1, U5.2)
CANASTA = 7  # (U6.1)
MAX_WILDS = 1  # (U5.3)
PURE_BONUS = 200  # (U10.2)
IMPURE_BONUS = 100
HIGH_ACE = TOP + 1  # where a 1 goes after the 13

type Kind = Literal["escalera", "pierna"]


@dataclass(frozen=True, slots=True)
class Juego:
    """What some tiles make: in the order they lie, and which one stands for another."""

    kind: Kind
    tiles: tuple[Tile, ...]
    wild: int | None  # its place in `tiles`; None: every tile is itself
    # escalera: its first number, 1 to 12 (its last may be 14, a 1 after the 13); pierna: the
    # number
    number: int

    @property
    def pure(self) -> bool:
        return self.wild is None

    @property
    def canasta(self) -> bool:
        return len(self.tiles) >= CANASTA

    @property
    def bonus(self) -> int:
        if not self.canasta:
            return 0
        return PURE_BONUS if self.pure else IMPURE_BONUS


def arrange(tiles: Sequence[Tile]) -> Juego | None:
    """What `tiles` make, whatever order they come in, or None (U5). As few comodines as can
    be, so a two that fits in its place is a two (U5.4)."""
    return _arrange(tuple(sorted(tiles, key=order)))


@lru_cache(maxsize=50_000)
def _arrange(tiles: tuple[Tile, ...]) -> Juego | None:
    if len(tiles) < SMALLEST:
        return None
    return _pierna(tiles) or _escalera(tiles)


def _pierna(tiles: tuple[Tile, ...]) -> Juego | None:
    numbers = {t.number for t in tiles}
    if len(numbers) > 2:
        return None
    for number in sorted(numbers, reverse=True):
        rest = [t for t in tiles if t.number != number]
        if number and len(rest) <= MAX_WILDS and all(t.wild for t in rest):
            naturals = [t for t in tiles if t.number == number]
            wild = len(naturals) if rest else None
            return Juego("pierna", (*naturals, *rest), wild, number)
    return None


def _escalera(tiles: tuple[Tile, ...]) -> Juego | None:
    plain = [t for t in tiles if not t.wild]
    if not plain or len({t.color for t in plain}) > 1:
        return None  # twos and comodines alone never make one
    color = plain[0].color
    aces = [t for t in plain if t.number == 1]
    base = {t.number: t for t in plain if t.number != 1}
    if len(base) + len(aces) < len(plain) or len(aces) > 2:
        return None
    wilds = [t for t in tiles if t.wild]
    own_two = next((t for t in wilds if t.number == 2 and t.color == color), None)
    ends = {0: ((),), 1: ((1,), (HIGH_ACE,)), 2: ((1, HIGH_ACE),)}[len(aces)]
    for two in (own_two, None) if own_two else (None,):
        loose = list(wilds)
        if two:
            loose.remove(two)
        if len(loose) > MAX_WILDS:
            continue
        for places in ends:
            at = {**base, **{p: aces[0] for p in places}}
            if two:
                at[2] = two
            found = _run(at, loose[0] if loose else None)
            if found is not None:
                return found
    return None


def _run(at: dict[int, Tile], wild: Tile | None) -> Juego | None:
    """The escalera of the tiles `at` their numbers, `wild` in the gap or at an end."""
    low, high = min(at), max(at)
    missing = high - low + 1 - len(at)
    if missing > (wild is not None):
        return None
    place = None
    if wild is not None:
        if missing:
            place = next(n for n in range(low, high) if n not in at)
        elif high < HIGH_ACE:
            place = high = high + 1
        elif low > 1:
            place = low = low - 1
        else:
            return None  # all fourteen are there
        at = {**at, place: wild}
    laid = tuple(at[n] for n in range(low, high + 1))
    return Juego("escalera", laid, None if place is None else place - low, low)


@dataclass
class Meld:
    """A side's juego on the table, whoever put it down (U5.6)."""

    tiles: list[Tile] = field(default_factory=list)

    @property
    def juego(self) -> Juego:
        """What its tiles make; only ones that make a juego are put down."""
        found = arrange(self.tiles)
        if found is None:
            raise ValueError("those tiles don't make a juego")
        return found

    @property
    def canasta(self) -> bool:
        return len(self.tiles) >= CANASTA


@dataclass(frozen=True, slots=True)
class Lay:
    """Tiles of the hand that go down together: a new juego, or more for the side's juego
    number `meld`."""

    tiles: tuple[Tile, ...]
    meld: int | None = None


def extended(old: Sequence[Tile], more: Sequence[Tile]) -> Juego | None:
    """The juego `old` with `more`, if it still is one of the same kind."""
    before, after = arrange(old), arrange([*old, *more])
    return after if before and after and after.kind == before.kind else None


@lru_cache(maxsize=20_000)
def takes(juego: Juego) -> frozenset[Tile]:
    """The tiles `juego` takes without a comodín more than it has."""
    if juego.kind == "pierna":
        return frozenset(Tile(juego.number, color) for color in COLORS)
    color = next(t.color for t in juego.tiles if not t.wild)
    out = set()
    for number in range(1, TOP + 1):
        t = Tile(number, color)
        after = extended(juego.tiles, (t,))
        if after is not None and (after.pure or not juego.pure):
            out.add(t)
    return frozenset(out)
