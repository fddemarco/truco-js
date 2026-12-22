"""Generala: a partida, from the first roll to the last box.

Rules cited as (G3.2) are in `docs/reglamento-generala.md`.
"""

from __future__ import annotations

import random
from collections.abc import Collection
from dataclasses import dataclass, field

from app.generala.sheet import DICE, ROLLS, SIDES, Box, boxes, makes, points

MIN_PLAYERS, MAX_PLAYERS = 2, 6  # (G2.1)
SEEDS = 1 << 16  # a throw's seed: which way the dice tumble on screen, never what they show


@dataclass(frozen=True)
class Config:
    players: int = 2
    doble: bool = True  # with the doble generala's box (G1.3)

    def __post_init__(self) -> None:
        if not MIN_PLAYERS <= self.players <= MAX_PLAYERS:
            raise ValueError(f"players must be {MIN_PLAYERS} to {MAX_PLAYERS}")

    @property
    def boxes(self) -> list[Box]:
        return boxes(self.doble)


class GeneralaError(Exception):
    """A move the rules don't allow."""


@dataclass(frozen=True)
class Event:
    """What happened, for the views and the log.

    - reparto: the partida starts (`seat` goes first)
    - tirar: `seat` rolled, setting `kept` aside; `dice` is how all five lie, `seed` how they
      tumbled
    - anotar: `seat` wrote `points` in `box`
    - servida: `seat` rolled a generala at once and wins (G5.2)
    - resultado: the partida is over; `totals` by seat
    """

    kind: str
    seat: int | None = None
    dice: tuple[int, ...] = ()
    kept: tuple[int, ...] = ()
    seed: int = 0
    box: Box | None = None
    points: int = 0
    totals: tuple[int, ...] = ()


@dataclass
class Partida:
    """Every seat's sheet, and the turn being played."""

    config: Config
    rng: random.Random
    sheets: list[dict[Box, int]] = field(default_factory=list)
    to_act: int | None = None
    turn: int = 0  # turns finished
    dice: list[int] = field(default_factory=list)  # as they lie now; empty before the first roll
    kept: tuple[int, ...] = ()  # the dice (by index) set aside for the last roll
    rolls: int = 0  # taken this turn
    seed: int = 0  # of the last roll
    servida: int | None = None  # who won with a generala servida
    events: list[Event] = field(default_factory=list)

    def __post_init__(self) -> None:
        self.sheets = [{} for _ in range(self.config.players)]

    # --- reading ----------------------------------------------------------------------------

    @property
    def dealt(self) -> bool:
        return self.to_act is not None or self.finished

    @property
    def finished(self) -> bool:
        """Every box is written (G7.1), or someone rolled a generala servida (G5.2)."""
        full = all(len(sheet) == len(self.config.boxes) for sheet in self.sheets)
        return full or self.servida is not None

    @property
    def totals(self) -> list[int]:
        return [sum(sheet.values()) for sheet in self.sheets]

    @property
    def winners(self) -> list[int]:
        """Who won, once finished: several on a tie (G7.3)."""
        if not self.finished:
            return []
        if self.servida is not None:
            return [self.servida]
        totals = self.totals
        return [seat for seat, total in enumerate(totals) if total == max(totals)]

    @property
    def served(self) -> bool:
        """The dice are as the turn's first roll left them (G5.1)."""
        return self.rolls == 1

    def open(self, seat: int) -> list[Box]:
        return [box for box in self.config.boxes if box not in self.sheets[seat]]

    def worth(self, seat: int) -> dict[Box, int]:
        """What the dice on the table are worth in each open box of `seat`."""
        if not self.dice:
            return {}
        sheet = self.sheets[seat]
        return {box: points(box, self.dice, self.served, sheet) for box in self.open(seat)}

    # --- a turn -----------------------------------------------------------------------------

    def deal(self) -> None:
        """The partida starts: who goes first is drawn (G2.2)."""
        if self.dealt:
            raise GeneralaError("already started")
        self.to_act = self.rng.randrange(self.config.players)
        self.events.append(Event("reparto", self.to_act))

    def roll(self, seat: int, keep: Collection[int] = ()) -> None:
        """Roll the dice, except the ones at the indexes in `keep` (G3)."""
        self._turn_of(seat)
        kept = tuple(sorted(set(keep)))
        if self.rolls == ROLLS:
            raise GeneralaError("three rolls is all: write a box")  # (G3.2)
        if any(not 0 <= i < DICE for i in kept):
            raise GeneralaError("there are five dice")
        if kept and not self.rolls:
            raise GeneralaError("the first roll is with all five dice")  # (G3.1)
        if len(kept) == DICE:
            raise GeneralaError("leave a die to roll")
        self.dice = [self.dice[i] if i in kept else self.rng.randint(1, SIDES) for i in range(DICE)]
        self.kept, self.seed = kept, self.rng.randrange(SEEDS)
        self.rolls += 1
        self.events.append(Event("tirar", seat, tuple(self.dice), kept, self.seed))
        if self.served and makes(Box.GENERALA, self.dice):
            self.servida = seat  # (G5.2)
            self.events.append(Event("servida", seat))
            self._finish()

    def write(self, seat: int, box: Box) -> int:
        """Write the dice in a box and end the turn (G6). Returns the points."""
        self._turn_of(seat)
        if not self.rolls:
            raise GeneralaError("roll the dice first")
        if box not in self.config.boxes:
            raise GeneralaError("this partida has no doble generala")  # (G1.3)
        if box in self.sheets[seat]:
            raise GeneralaError("that box is already written")  # (G6.2)
        scored = points(box, self.dice, self.served, self.sheets[seat])
        self.sheets[seat][box] = scored
        self.events.append(Event("anotar", seat, tuple(self.dice), box=box, points=scored))
        self.turn += 1
        if self.finished:
            self._finish()
        else:
            self.to_act = (seat + 1) % self.config.players
            self.dice, self.kept, self.rolls = [], (), 0
        return scored

    # --- internals --------------------------------------------------------------------------

    def _turn_of(self, seat: int) -> None:
        if self.finished:
            raise GeneralaError("the partida is over")
        if self.to_act != seat:
            raise GeneralaError("not your turn")

    def _finish(self) -> None:
        self.to_act = None
        self.events.append(Event("resultado", totals=tuple(self.totals)))
