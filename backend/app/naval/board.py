"""The board of ten by ten, the ships and the two fleets (N1, N2).

A cell is a number, row by row: 0 is A1, 9 is A10, 10 is B1 and 99 is J10.
"""

import random
from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from enum import StrEnum
from functools import cache

SIDE = 10  # (N1.1)
CELLS = SIDE * SIDE


class ShipKind(StrEnum):
    PORTAAVIONES = "portaaviones"
    ACORAZADO = "acorazado"
    CRUCERO = "crucero"
    SUBMARINO = "submarino"
    DESTRUCTOR = "destructor"
    LANCHA = "lancha"


class Fleet(StrEnum):
    CLASICA = "clasica"
    CUADERNO = "cuaderno"


LENGTH: dict[ShipKind, int] = {
    ShipKind.PORTAAVIONES: 5,
    ShipKind.ACORAZADO: 4,
    ShipKind.CRUCERO: 3,
    ShipKind.SUBMARINO: 3,
    ShipKind.DESTRUCTOR: 2,
    ShipKind.LANCHA: 1,
}
FLEETS: dict[Fleet, tuple[ShipKind, ...]] = {  # (N1.3), the longest first
    Fleet.CLASICA: (
        ShipKind.PORTAAVIONES,
        ShipKind.ACORAZADO,
        ShipKind.CRUCERO,
        ShipKind.SUBMARINO,
        ShipKind.DESTRUCTOR,
    ),
    Fleet.CUADERNO: (
        ShipKind.ACORAZADO,
        *(ShipKind.CRUCERO,) * 2,
        *(ShipKind.DESTRUCTOR,) * 3,
        *(ShipKind.LANCHA,) * 4,
    ),
}


@dataclass(frozen=True)
class Ship:
    """A ship on the board: its first cell (the top or left one) and whether it goes down."""

    kind: ShipKind
    cell: int
    down: bool = False

    @property
    def cells(self) -> frozenset[int]:
        """Its cells; `on_board` says whether they are all there."""
        step = SIDE if self.down else 1
        return frozenset(self.cell + i * step for i in range(LENGTH[self.kind]))

    @property
    def on_board(self) -> bool:
        if not 0 <= self.cell < CELLS:
            return False
        along = self.cell // SIDE if self.down else self.cell % SIDE
        return along + LENGTH[self.kind] <= SIDE


@cache
def around(cell: int) -> frozenset[int]:
    """The cells that touch `cell`, by a side or a corner."""
    row, col = divmod(cell, SIDE)
    return frozenset(
        r * SIDE + c
        for r in range(max(row - 1, 0), min(row + 2, SIDE))
        for c in range(max(col - 1, 0), min(col + 2, SIDE))
    ) - {cell}


@cache
def beside(cell: int) -> frozenset[int]:
    """The cells that share a side with `cell`."""
    return frozenset(c for c in around(cell) if abs(c - cell) in (1, SIDE))


def halo(cells: Iterable[int]) -> frozenset[int]:
    """The cells that touch any of these, without them."""
    cells = frozenset(cells)
    return frozenset().union(*(around(c) for c in cells)) - cells


@dataclass(frozen=True)
class Spot:
    """Somewhere a ship of some length fits."""

    cell: int
    down: bool
    cells: frozenset[int]
    halo: frozenset[int]


@cache
def spots(length: int) -> tuple[Spot, ...]:
    """Every place for a ship this long. One cell long, it only lies one way."""
    out = []
    for down in (False, True) if length > 1 else (False,):
        for cell in range(CELLS):
            if (cell // SIDE if down else cell % SIDE) + length <= SIDE:
                cells = frozenset(cell + i * (SIDE if down else 1) for i in range(length))
                out.append(Spot(cell, down, cells, halo(cells)))
    return tuple(out)


def problem(ships: Sequence[Ship], fleet: Fleet, touching: bool) -> str | None:
    """Why these ships can't be a player's fleet (N2), or None if they can."""
    if sorted(s.kind for s in ships) != sorted(FLEETS[fleet]):
        return "place every ship of the fleet, once"  # (N2.1)
    taken: set[int] = set()
    for ship in ships:
        if not ship.on_board:
            return "a ship is off the board"  # (N2.2)
        if ship.cells & taken:
            return "two ships are on the same cell"  # (N2.3)
        if not touching and halo(ship.cells) & taken:
            return "two ships touch"  # (N2.4)
        taken |= ship.cells
    return None


def draw_fleet(fleet: Fleet, touching: bool, rng: random.Random) -> tuple[Ship, ...]:
    """A fleet placed at random, every way it can lie as likely as any other."""
    while True:
        ships: list[Ship] = []
        taken: frozenset[int] = frozenset()
        for kind in FLEETS[fleet]:
            spot = rng.choice(spots(LENGTH[kind]))
            if taken & (spot.cells if touching else spot.cells | spot.halo):
                break
            ships.append(Ship(kind, spot.cell, spot.down))
            taken |= spot.cells
        else:
            return tuple(ships)
