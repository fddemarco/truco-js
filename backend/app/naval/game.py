"""Batalla naval: a partida, from placing the fleets to the last ship sunk.

Rules cited as (N4.2) are in `docs/reglamento-batalla-naval.md`.
"""

from __future__ import annotations

import random
from collections.abc import Sequence
from dataclasses import dataclass, field
from enum import StrEnum

from app.naval.board import CELLS, FLEETS, Fleet, Ship, ShipKind, halo, problem

PLAYERS = 2  # (N1.1)


class Tiros(StrEnum):
    """How many shots a turn has (N4)."""

    UNO = "uno"
    REPITE = "repite"
    SALVA = "salva"


class Result(StrEnum):
    AGUA = "agua"
    TOCADO = "tocado"
    HUNDIDO = "hundido"


@dataclass(frozen=True)
class Config:
    fleet: Fleet = Fleet.CLASICA
    tiros: Tiros = Tiros.REPITE
    touching: bool = False  # the ships of a fleet may touch (N2.4)

    @property
    def ships(self) -> tuple[ShipKind, ...]:
        return FLEETS[self.fleet]


class NavalError(Exception):
    """A move the rules don't allow."""


@dataclass(frozen=True)
class Shot:
    cell: int
    result: Result
    ship: Ship | None = None  # the one it sank


@dataclass(frozen=True)
class Event:
    """What happened, for the views and the log. Nothing here tells where a ship afloat is.

    - reparto: the partida starts and both place their ships
    - colocar: `seat` has placed theirs
    - empieza: both have; `seat` shoots first
    - tirar: `seat` fired `shots`
    - resultado: `seat` won
    """

    kind: str
    seat: int | None = None
    shots: tuple[Shot, ...] = ()


@dataclass(frozen=True)
class Chart:
    """What a player knows of the rival's waters: all a bot is given to choose its shots."""

    open: frozenset[int]  # cells worth shooting at
    hits: frozenset[int]  # hits on ships still afloat
    afloat: tuple[ShipKind, ...]
    touching: bool


@dataclass
class Waters:
    """One player's board: their ships and the shots the rival fired at them."""

    ships: tuple[Ship, ...] = ()
    shots: dict[int, bool] = field(default_factory=dict)  # by cell: whether it hit

    @property
    def ready(self) -> bool:
        return bool(self.ships)

    def is_sunk(self, ship: Ship) -> bool:
        return all(self.shots.get(c) for c in ship.cells)  # (N5.3)

    @property
    def sunk(self) -> list[Ship]:
        return [s for s in self.ships if self.is_sunk(s)]

    @property
    def afloat(self) -> list[Ship]:
        return [s for s in self.ships if not self.is_sunk(s)]

    def clear(self, touching: bool) -> frozenset[int]:
        """The cells around the ships sunk, where no other can be (N5.4)."""
        if touching:
            return frozenset()
        return frozenset(c for s in self.sunk for c in halo(s.cells)) - self.shots.keys()

    def chart(self, touching: bool) -> Chart:
        sunk = {c for s in self.sunk for c in s.cells}
        return Chart(
            open=frozenset(range(CELLS)) - self.shots.keys() - self.clear(touching),
            hits=frozenset(c for c, hit in self.shots.items() if hit and c not in sunk),
            afloat=tuple(s.kind for s in self.afloat),
            touching=touching,
        )

    def take(self, cell: int) -> Shot:
        ship = next((s for s in self.ships if cell in s.cells), None)
        self.shots[cell] = ship is not None
        if ship is None:
            return Shot(cell, Result.AGUA)
        if self.is_sunk(ship):
            return Shot(cell, Result.HUNDIDO, ship)
        return Shot(cell, Result.TOCADO)


@dataclass
class Partida:
    config: Config
    rng: random.Random
    waters: list[Waters] = field(default_factory=lambda: [Waters() for _ in range(PLAYERS)])
    dealt: bool = False
    to_act: int | None = None  # who shoots; None while the ships are placed and at the end
    turn: int = 0  # volleys fired
    winner: int | None = None
    events: list[Event] = field(default_factory=list)

    # --- reading ----------------------------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.winner is not None

    @property
    def placing(self) -> list[int]:
        """Who still has to place their ships."""
        if not self.dealt:
            return []
        return [seat for seat, w in enumerate(self.waters) if not w.ready]

    def chart(self, seat: int) -> Chart:
        """What `seat` knows of the rival's waters."""
        return self.waters[1 - seat].chart(self.config.touching)

    def volley(self, seat: int) -> int:
        """How many shots `seat` fires at once (N4)."""
        if self.config.tiros != Tiros.SALVA:
            return 1
        return min(len(self.waters[seat].afloat), len(self.chart(seat).open))  # (N4.4)

    # --- moves ------------------------------------------------------------------------------

    def deal(self) -> None:
        """The partida starts: both place their ships, at the same time (N2)."""
        if self.dealt:
            raise NavalError("already started")
        self.dealt = True
        self.events.append(Event("reparto"))

    def place(self, seat: int, ships: Sequence[Ship]) -> None:
        """`seat` places the whole fleet, for good (N2.5)."""
        if not self.dealt or self.finished:
            raise NavalError("not now")
        if self.waters[seat].ready:
            raise NavalError("your ships are placed already")
        wrong = problem(ships, self.config.fleet, self.config.touching)
        if wrong:
            raise NavalError(wrong)
        order = list(ShipKind)
        placed = sorted(ships, key=lambda s: order.index(s.kind))
        self.waters[seat] = Waters(tuple(placed))
        self.events.append(Event("colocar", seat))
        if not self.placing:
            self.to_act = self.rng.randrange(PLAYERS)  # (N3.1)
            self.events.append(Event("empieza", self.to_act))

    def fire(self, seat: int, cells: Sequence[int]) -> list[Shot]:
        """`seat` fires at these cells of the rival's waters (N3, N4)."""
        if self.finished:
            raise NavalError("the partida is over")
        if self.to_act is None:
            raise NavalError("the ships aren't placed yet")
        if self.to_act != seat:
            raise NavalError("not your turn")
        chart, count = self.chart(seat), self.volley(seat)
        if len(set(cells)) != len(cells) or len(cells) != count:
            raise NavalError(f"choose {count} different cells")
        if not chart.open.issuperset(cells):
            raise NavalError("there is nothing left to find out there")  # (N3.3), (N5.4)
        rival = self.waters[1 - seat]
        shots = [rival.take(c) for c in cells]
        self.turn += 1
        self.events.append(Event("tirar", seat, tuple(shots)))
        if not rival.afloat:
            self.winner, self.to_act = seat, None  # (N6.1)
            self.events.append(Event("resultado", seat))
        elif self.config.tiros != Tiros.REPITE or shots[0].result == Result.AGUA:
            self.to_act = 1 - seat  # (N4.1), (N4.2), (N4.3)
        return shots
