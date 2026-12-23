"""Ludo: a partida, from the first roll to the last token home.

Rules cited as (L4.2) are in `docs/reglamento-ludo.md`.
"""

from __future__ import annotations

import random
from dataclasses import dataclass, field

from app.ludo.board import ARMS, CASA, META, SAFE, advance, square

MIN_PLAYERS, MAX_PLAYERS = 2, ARMS  # (L2.1)
SIXES = 3  # in a row: the turn is lost (L3.5)
SEEDS = 1 << 16  # a throw's seed: which way the die tumbles on screen, never what it shows


@dataclass(frozen=True)
class Config:
    players: int = 2
    fichas: int = 4  # 4 or 2 each (L1.2)
    barreras: bool = True  # (L5.1)
    premio: bool = True  # another roll for eating or getting home (L3.6)

    def __post_init__(self) -> None:
        if not MIN_PLAYERS <= self.players <= MAX_PLAYERS:
            raise ValueError(f"players must be {MIN_PLAYERS} to {MAX_PLAYERS}")
        if self.fichas not in (2, 4):
            raise ValueError("fichas must be 2 or 4")

    def arm(self, seat: int) -> int:
        """The arm of the board a seat plays from: two players sit opposite (L2.1)."""
        return seat * 2 if self.players == 2 else seat


class LudoError(Exception):
    """A move the rules don't allow."""


@dataclass(frozen=True)
class Event:
    """What happened, for the views and the log.

    - reparto: the partida starts (`seat` goes first)
    - tirar: `seat` rolled `die`; `seed` is how it tumbled
    - tres_seises: `seat`'s third six in a row: the turn is lost (L3.5)
    - pasar: `seat` can't move (L3.3)
    - mover: `seat`'s `token` went from the step `start` to `end`
    - comer: that move sent `target`'s `token` home, from its step `start` (L4.1)
    - llegar: `seat`'s `token` is on the meta
    - resultado: `seat` won
    """

    kind: str
    seat: int
    die: int | None = None
    seed: int = 0
    token: int | None = None
    start: int | None = None
    end: int | None = None
    target: int | None = None


@dataclass
class Partida:
    """Every seat's tokens, and the turn being played."""

    config: Config
    rng: random.Random
    tokens: list[list[int]] = field(default_factory=list)  # each one's step, by seat
    to_act: int | None = None
    turn: int = 0  # turns finished
    die: int | None = None  # rolled and still to be moved
    sixes: int = 0  # in a row, this turn
    winner: int | None = None
    events: list[Event] = field(default_factory=list)

    def __post_init__(self) -> None:
        self.tokens = [[CASA] * self.config.fichas for _ in range(self.config.players)]

    # --- reading ----------------------------------------------------------------------------

    @property
    def dealt(self) -> bool:
        return self.to_act is not None or self.finished

    @property
    def finished(self) -> bool:
        return self.winner is not None

    def home(self, seat: int) -> int:
        """How many of a seat's tokens are on the meta."""
        return self.tokens[seat].count(META)

    @property
    def ranking(self) -> list[int]:
        """The seats, best first (L7.2)."""
        return sorted(
            range(self.config.players),
            key=lambda s: (s != self.winner, -self.home(s), -sum(self.tokens[s]), s),
        )

    def rivals_on(self, seat: int, step: int) -> list[tuple[int, int]]:
        """The rival tokens, as (seat, token), on the square of `seat`'s `step`."""
        arm = self.config.arm
        here = square(arm(seat), step)
        if here is None:
            return []
        return [
            (rival, i)
            for rival, steps in enumerate(self.tokens)
            if rival != seat
            for i, s in enumerate(steps)
            if square(arm(rival), s) == here
        ]

    def blocked(self, seat: int, step: int) -> bool:
        """Whether a rival barrier stands on the square of `seat`'s `step` (L5.1)."""
        if not self.config.barreras:
            return False
        rivals = [rival for rival, _ in self.rivals_on(seat, step)]
        return len(set(rivals)) < len(rivals)

    def target(self, seat: int, token: int, die: int) -> int | None:
        """The step a die takes a token to; None if it can't move."""
        step = self.tokens[seat][token]
        end = advance(step, die)
        if end is None or step == CASA:  # nothing stops a token from coming out (L5.3)
            return end
        return None if any(self.blocked(seat, s) for s in range(step + 1, end + 1)) else end

    def eaten(self, seat: int, end: int) -> list[tuple[int, int]]:
        """The rival tokens, as (seat, token), that one of `seat`'s stopping at `end` eats."""
        if square(self.config.arm(seat), end) in SAFE:  # (L4.2)
            return []
        return self.rivals_on(seat, end)

    def moves(self) -> dict[int, int]:
        """The tokens that can use the die, with the step each would reach."""
        if self.to_act is None or self.die is None:
            return {}
        seat, die = self.to_act, self.die
        ends = {i: self.target(seat, i, die) for i in range(self.config.fichas)}
        return {i: end for i, end in ends.items() if end is not None}

    @property
    def forced(self) -> int | None:
        """The token to move when there is only one move: tokens together are the same."""
        moves = self.moves()
        return next(iter(moves)) if len(set(moves.values())) == 1 else None

    # --- a turn -----------------------------------------------------------------------------

    def deal(self) -> None:
        """The partida starts: who goes first is drawn (L2.2)."""
        if self.dealt:
            raise LudoError("already started")
        self.to_act = self.rng.randrange(self.config.players)
        self.events.append(Event("reparto", self.to_act))

    def roll(self, seat: int) -> int:
        """Roll the die. If it can't be used, the turn goes on or passes by itself."""
        self._turn_of(seat)
        if self.die is not None:
            raise LudoError("move a token first")
        die = self.die = self.rng.randint(1, 6)
        self.sixes = self.sixes + 1 if die == 6 else 0
        self.events.append(Event("tirar", seat, die, self.rng.randrange(SEEDS)))
        if self.sixes == SIXES:
            self.events.append(Event("tres_seises", seat))
            self._next()
        elif not self.moves():
            self.events.append(Event("pasar", seat))
            self._again() if die == 6 else self._next()  # (L3.4)
        return die

    def move(self, seat: int, token: int) -> None:
        """Move a token what the die says (L3.1), eating what is there (L4.1)."""
        self._turn_of(seat)
        if self.die is None:
            raise LudoError("roll the die first")
        end = self.moves().get(token)
        if end is None:
            raise LudoError("that token can't move")
        start = self.tokens[seat][token]
        eaten = self.eaten(seat, end)
        self.tokens[seat][token] = end
        self.events.append(Event("mover", seat, self.die, token=token, start=start, end=end))
        for rival, i in eaten:
            was, self.tokens[rival][i] = self.tokens[rival][i], CASA
            self.events.append(Event("comer", seat, token=i, start=was, end=CASA, target=rival))
        if end == META:
            self.events.append(Event("llegar", seat, token=token))
            if self.home(seat) == self.config.fichas:  # (L7.1)
                self.winner, self.to_act, self.die = seat, None, None
                self.events.append(Event("resultado", seat))
                return
        prize = self.config.premio and (bool(eaten) or end == META)  # (L3.6)
        self._again() if self.die == 6 or prize else self._next()

    # --- internals --------------------------------------------------------------------------

    def _turn_of(self, seat: int) -> None:
        if self.finished:
            raise LudoError("the partida is over")
        if self.to_act != seat:
            raise LudoError("not your turn")

    def _again(self) -> None:
        self.die = None

    def _next(self) -> None:
        assert self.to_act is not None
        self.to_act = (self.to_act + 1) % self.config.players
        self.turn += 1
        self.die, self.sixes = None, 0
