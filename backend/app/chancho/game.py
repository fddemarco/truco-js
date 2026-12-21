"""Chancho va: a round (deal, passes, the hands on the table) and a partida (rounds until
someone is the chancho).

Rules cited as (V4.2) are in `docs/reglamento-chancho-va.md`. Time is the caller's: a hand
put on the table comes with its moment `at` (ms, any clock, the same for the whole round).
"""

from __future__ import annotations

import random
from collections import Counter
from dataclasses import dataclass

from app.chancho.cards import Card, deck

WORD = "CHANCHO"  # (V8.1)
HAND_SIZE = 4  # (V3.1)
MIN_PLAYERS, MAX_PLAYERS = 3, 6  # (V2.1)
RACE_MS = 5000  # who hasn't put the hand down by then gets the letter (V6.3)


@dataclass(frozen=True)
class Config:
    players: int = 4
    eliminacion: bool = False  # (V8.3)

    def __post_init__(self) -> None:
        if not MIN_PLAYERS <= self.players <= MAX_PLAYERS:
            raise ValueError(f"chancho va is played by {MIN_PLAYERS} to {MAX_PLAYERS}")


class ChanchoError(Exception):
    """A move the rules don't allow."""


@dataclass(frozen=True)
class Event:
    """What happened, for the views and the log.

    - reparto: `seat` dealt (V3)
    - pase: everyone passed a card to the left (V4.2); `number` is the round's pass count
    - chancho: `seat` put the hand down with the four `number`s (V5)
    - mano: `seat` put the hand down after the first, `ms` later (V6.1)
    - falsa: `seat` put the hand down first without four of a kind (V7)
    - letra: `seat` got a letter; `number` is how many it has now (V6.2)
    - eliminado: `seat` completed the word and is out (V8.3)
    - resultado: the partida is over; `seat` the chancho (or, with eliminación, the winner),
      `points` every seat's letters
    """

    kind: str
    seat: int | None = None
    number: int | None = None
    ms: int | None = None
    points: tuple[int, ...] = ()


class Round:
    """One deal: passes until someone puts the hand down, then the rest follow (V4-V7).
    `seats` are the ones in play; hands are by seat (empty for a seat out)."""

    def __init__(self, players: int, seats: list[int], dealer: int, rng: random.Random) -> None:
        self.seats = list(seats)
        self.dealer = dealer
        cards = deck(len(seats))
        rng.shuffle(cards)
        self.hands: list[list[Card]] = [[] for _ in range(players)]
        order = [self.left_of(dealer, k) for k in range(1, len(seats) + 1)]
        for i, card in enumerate(cards):  # one at a time, from the dealer's left (V3.1)
            self.hands[order[i % len(order)]].append(card)
        self.choices: dict[int, Card] = {}  # this pass's chosen cards, by seat (V4.1)
        self.received: list[list[Card]] = [[] for _ in range(players)]  # from the right
        self.passes = 0
        self.first: int | None = None  # the first hand down
        self.first_at: int | None = None
        self.planted: dict[int, int] = {}  # seat -> when its hand went down
        self.falsa: int | None = None
        self.result: list[int] | None = None  # the seats that get a letter
        self.events: list[Event] = [Event("reparto", dealer)]

    # --- the table ---------------------------------------------------------------------

    def left_of(self, seat: int, k: int = 1) -> int:
        """The seat `k` places to the left among the ones in play (V2.2)."""
        i = self.seats.index(seat)
        return self.seats[(i + k) % len(self.seats)]

    def right_of(self, seat: int) -> int:
        return self.left_of(seat, len(self.seats) - 1)

    def four_of(self, seat: int) -> int | None:
        """The number the seat holds all four of, if any (V5.1)."""
        counts = Counter(c.number for c in self.hands[seat])
        number, n = counts.most_common(1)[0] if counts else (None, 0)
        return number if n == HAND_SIZE else None

    @property
    def finished(self) -> bool:
        return self.result is not None

    @property
    def passing(self) -> bool:
        """Cards still go round: nobody has put the hand down (V6.1)."""
        return self.first is None and self.result is None

    @property
    def waiting(self) -> list[int]:
        """The seats still to choose their card for this pass."""
        return [s for s in self.seats if s not in self.choices] if self.passing else []

    # --- moves -------------------------------------------------------------------------

    def choose(self, seat: int, card: Card) -> None:
        """`seat` picks the card it passes (V4.1); it may change it until the pass (V4.3).
        The pass happens once every seat has chosen (V4.2)."""
        if not self.passing:
            raise ChanchoError("no more passing: a hand is down")
        if seat not in self.seats:
            raise ChanchoError(f"seat {seat} is not playing")
        if card not in self.hands[seat]:
            raise ChanchoError(f"seat {seat} doesn't hold {card}")
        self.choices[seat] = card
        if not self.waiting:
            self._pass()

    def _pass(self) -> None:
        given = dict(self.choices)
        self.choices = {}
        for seat, card in given.items():
            self.hands[seat].remove(card)
        for seat, card in given.items():
            left = self.left_of(seat)
            self.hands[left].append(card)
            self.received[left].append(card)
        self.passes += 1
        self.events.append(Event("pase", number=self.passes))

    def plant(self, seat: int, at: int) -> None:
        """`seat` puts the hand on the table at `at`: the first with four of a kind (V5),
        without them a mano en falso (V7), or after someone else (V6)."""
        if self.finished:
            raise ChanchoError("the round is over")
        if seat not in self.seats:
            raise ChanchoError(f"seat {seat} is not playing")
        if seat in self.planted:
            raise ChanchoError(f"seat {seat} already put the hand down")
        if self.first is None or self.first_at is None:
            number = self.four_of(seat)
            if number is None:
                self.falsa = seat
                self.result = [seat]
                self.events.append(Event("falsa", seat))
                return
            self.first, self.first_at = seat, at
            self.planted[seat] = at
            self.choices = {}
            self.events.append(Event("chancho", seat, number=number))
            return
        at = max(at, self.first_at)
        self.planted[seat] = at
        self.events.append(Event("mano", seat, ms=at - self.first_at))

    def over_at(self) -> int | None:
        """When the race ends: the last hand down once all are, else the deadline (V6.3)."""
        if self.first_at is None or self.finished:
            return None
        if len(self.planted) == len(self.seats):
            return max(self.planted.values())
        return self.first_at + RACE_MS

    def resolve(self, now: int) -> bool:
        """End the race if it is over at `now`: the last hand down gets the letter, or every
        seat that missed the deadline does (V6.2, V6.3). True if it ended."""
        end = self.over_at()
        if end is None or now < end:
            return False
        missing = [s for s in self.seats if s not in self.planted]
        if missing:
            self.result = missing
        else:
            last = max(self.planted.values())
            self.result = [s for s in self.seats if self.planted[s] == last]
        return True


class Partida:
    """Rounds until someone completes CHANCHO (V8.2), or until one is left (V8.3)."""

    def __init__(self, config: Config, rng: random.Random) -> None:
        self.config = config
        self.rng = rng
        self.letters = [0] * config.players
        self.out = [False] * config.players
        self.dealer = rng.randrange(config.players)  # (V3.2)
        self.round: Round | None = None
        self.history: list[list[int]] = []  # each finished round's letters, by seat
        self.chanchos: list[int] = []  # who completed the word (V8.2)
        self.winner: int | None = None  # with eliminación, the one left (V8.3)
        self.finished = False

    @property
    def seats_in(self) -> list[int]:
        return [s for s in range(self.config.players) if not self.out[s]]

    def deal(self) -> Round:
        if self.finished:
            raise ChanchoError("the partida is over")
        if self.round is not None and not self.round.finished:
            raise ChanchoError("a round is being played")
        seats = self.seats_in
        if self.round is not None:  # the next one deals (V3.2)
            later = [s for s in seats if s > self.dealer]
            self.dealer = later[0] if later else seats[0]
        elif self.dealer not in seats:
            self.dealer = seats[0]
        self.round = Round(self.config.players, seats, self.dealer, self.rng)
        return self.round

    def close(self) -> None:
        """Give the round's letters (V6.2, V7.1) and see whether the partida is over."""
        rnd = self.round
        if rnd is None or rnd.result is None:
            raise ChanchoError("the round isn't over")
        word = len(WORD)
        for seat in rnd.result:
            self.letters[seat] += 1
            rnd.events.append(Event("letra", seat, number=self.letters[seat]))
        self.history.append(list(rnd.result))
        done = [s for s in rnd.result if self.letters[s] >= word]
        if not done:
            return
        if not self.config.eliminacion:
            self.chanchos = done
            self.finished = True
            rnd.events.append(Event("resultado", done[0], points=tuple(self.letters)))
            return
        for seat in done:
            self.out[seat] = True
            rnd.events.append(Event("eliminado", seat))
        left = self.seats_in
        if len(left) <= 1:
            self.winner = left[0] if left else None
            self.chanchos = done
            self.finished = True
            rnd.events.append(Event("resultado", self.winner, points=tuple(self.letters)))

    def standings(self) -> list[int]:
        """The seats from best to worst: fewer letters first; with eliminación, out last."""
        return sorted(range(self.config.players), key=lambda s: (self.out[s], self.letters[s]))
