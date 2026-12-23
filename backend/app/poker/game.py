"""A hand of no-limit hold'em and the partida, a tournament with play chips.

`Hand` waits either for a seat (`to_act`, answered with `play`) or for the table (`due`: the
next cards, or the showdown, with `advance`), so whoever runs it can show each street apart.
Rules cited as (H5.3) are in `docs/reglamento-poker.md`.
"""

import random
from collections.abc import Sequence
from dataclasses import dataclass, field
from enum import StrEnum
from typing import Literal

from app.cards.english import EnglishCard, english_deck
from app.poker.hands import score

CHIP = 5  # the smallest chip: every amount is a multiple of it (H1.3)
MIN_PLAYERS, MAX_PLAYERS = 2, 6
STACKS = (1000, 2000, 4000)
PACES = (4, 8, 12)  # hands per level of blinds (H2.6)
SMALL_BLINDS = (10, 15, 25, 40, 60, 100, 150, 250, 400, 600, 1000)


class PokerError(ValueError):
    """A move the rules don't allow now."""


class Street(StrEnum):
    PREFLOP = "preflop"
    FLOP = "flop"
    TURN = "turn"
    RIVER = "river"


STREETS = tuple(Street)
BOARD = {Street.PREFLOP: 0, Street.FLOP: 3, Street.TURN: 4, Street.RIVER: 5}

type MoveKind = Literal["irse", "pasar", "igualar", "apostar"]


@dataclass(frozen=True)
class Move:
    """`apostar` bets or raises: `to` is what the seat has in front afterwards."""

    kind: MoveKind
    to: int = 0


IRSE, PASAR, IGUALAR = Move("irse"), Move("pasar"), Move("igualar")


@dataclass(frozen=True)
class Options:
    """What the seat to act may do. `min_to` and `max_to` are the smallest and largest bet or
    raise, or None when it can't; between them, any multiple of `CHIP`."""

    call: int  # the chips it takes to stay (0: it can check instead)
    min_to: int | None = None
    max_to: int | None = None


@dataclass(frozen=True)
class Event:
    """`reparto` (`seat`: the button), `ciega`, the moves (`apostar`, `subir`), `devolver` (what
    nobody matched goes back), `mostrar` (`cards`), `calle` (`cards` on the board) and `pozo`
    (`seat` takes `amount`)."""

    kind: str
    seat: int | None = None
    amount: int = 0  # the chips that moved
    to: int = 0  # apostar, subir: the bet it makes
    all_in: bool = False
    cards: tuple[EnglishCard, ...] = ()
    street: Street | None = None


@dataclass(frozen=True)
class Pot:
    amount: int
    seats: tuple[int, ...]  # who can win it


@dataclass(frozen=True)
class PotResult:
    amount: int
    shares: dict[int, int]  # what each winner takes


@dataclass(frozen=True)
class HandResult:
    pots: tuple[PotResult, ...]
    shown: tuple[int, ...]  # who showed their cards
    showdown: bool  # False: everyone else folded

    def won(self, seat: int) -> int:
        return sum(p.shares.get(seat, 0) for p in self.pots)


@dataclass
class Hand:
    """One hand. `stacks` is by seat, for the whole table; `seats` are the ones dealt in, in
    turn order."""

    seats: tuple[int, ...]
    stacks: list[int]
    button: int
    small_seat: int
    big_seat: int
    small: int
    big: int
    deck: list[EnglishCard]  # shuffled; cards are dealt from the end
    holes: dict[int, tuple[EnglishCard, ...]] = field(default_factory=dict)
    board: list[EnglishCard] = field(default_factory=list)
    street: Street = Street.PREFLOP
    bets: dict[int, int] = field(default_factory=dict)  # in front of each seat, this street
    totals: dict[int, int] = field(default_factory=dict)  # put in the whole hand
    folded: set[int] = field(default_factory=set)
    current: int = 0  # the bet to match
    step: int = 0  # the last full bet or raise: what the next one takes at least (H5.3)
    aggressor: int | None = None  # who bet or raised last on this street
    to_act: int | None = None
    due: bool = False  # the betting is over: `advance` deals the next cards or compares
    shown: list[int] = field(default_factory=list)
    result: HandResult | None = None
    events: list[Event] = field(default_factory=list)
    # The bet each seat last acted on, this street: whether it may raise again (H5.4).
    _acted: dict[int, int] = field(default_factory=dict)

    def __post_init__(self) -> None:
        self.events.append(Event("reparto", self.button))
        self.bets = dict.fromkeys(self.seats, 0)
        self.totals = dict.fromkeys(self.seats, 0)
        first = self._from(self.small_seat)
        cards = [self.deck.pop() for _ in range(2 * len(first))]
        self.holes = {s: (cards[i], cards[i + len(first)]) for i, s in enumerate(first)}
        for seat, blind in ((self.small_seat, self.small), (self.big_seat, self.big)):
            paid = self._put(seat, min(blind, self.stacks[seat]))
            self._event("ciega", seat, amount=paid)
        self.current = self.step = self.big  # whole, even if the blind was short (H2.5)
        self._next(self.big_seat)

    # --- the table --------------------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.result is not None

    @property
    def live(self) -> list[int]:
        """The seats that haven't folded, from the one after the button."""
        return [s for s in self._after(self.button) if s not in self.folded]

    @property
    def pot(self) -> int:
        """Every chip in the middle, the ones in front of the players too."""
        return sum(self.totals.values())

    def all_in(self, seat: int) -> bool:
        return seat in self.bets and seat not in self.folded and self.stacks[seat] == 0

    def pots(self) -> list[Pot]:
        """The main pot and the side ones, each with who can win it (H6.1). While a street is
        being bet, only what the ones before it left."""
        put = self.totals
        if self.to_act is not None:
            put = {s: t - self.bets[s] for s, t in put.items()}
        out: list[Pot] = []
        below = 0
        live = self.live
        for level in sorted({put[s] for s in live} - {0}):
            amount = sum(min(t, level) - min(t, below) for t in put.values())
            out.append(Pot(amount, tuple(s for s in live if put[s] >= level)))
            below = level
        return out

    # --- moving -----------------------------------------------------------------------

    def options(self, seat: int) -> Options | None:
        """What `seat` may do now; None when it isn't its turn."""
        if seat != self.to_act:
            return None
        call = min(self._target(seat) - self.bets[seat], self.stacks[seat])
        top = self.bets[seat] + self.stacks[seat]
        if top <= self.current or not self._rivals(seat) or not self._reopened(seat):
            return Options(call)
        return Options(call, min(self.current + self.step, top), top)

    def play(self, seat: int, move: Move) -> None:
        options = self.options(seat)
        if options is None:
            raise PokerError("it is not your turn")
        match move.kind:
            case "irse":
                if not options.call:
                    raise PokerError("you can check for free")  # (H4.4)
                self.folded.add(seat)
                self._event("irse", seat)
            case "pasar":
                if options.call:
                    raise PokerError(f"there is a bet to match: {options.call}")
                self._event("pasar", seat)
            case "igualar":
                if not options.call:
                    raise PokerError("there is nothing to match")
                self._event("igualar", seat, amount=self._put(seat, options.call))
            case "apostar":
                self._bet(seat, move.to, options)
        self._acted[seat] = self.current
        if len(self.live) == 1:
            self._refund()
            self._award()
        else:
            self._next(seat)

    def advance(self) -> None:
        """The table's part once the betting is over: the next cards, or the showdown."""
        if not self.due:
            raise PokerError("the betting isn't over")
        if self.street == Street.RIVER:
            self._award()
            return
        self.street = STREETS[STREETS.index(self.street) + 1]
        cards = [self.deck.pop() for _ in range(BOARD[self.street] - len(self.board))]
        self.board += cards
        self.bets = dict.fromkeys(self.seats, 0)
        self._acted = {}
        self.current, self.step, self.aggressor = 0, self.big, None
        self.events.append(Event("calle", cards=tuple(cards), street=self.street))
        self._next(self.button)

    # --- internals --------------------------------------------------------------------

    def _from(self, seat: int) -> list[int]:
        """The seats in turn order, starting at `seat`."""
        i = self.seats.index(seat)
        return [*self.seats[i:], *self.seats[:i]]

    def _after(self, seat: int) -> list[int]:
        first, *rest = self._from(seat)
        return [*rest, first]

    def _event(self, kind: str, seat: int, amount: int = 0, to: int = 0) -> None:
        all_in = amount > 0 and self.stacks[seat] == 0
        self.events.append(Event(kind, seat, amount, to, all_in))

    def _put(self, seat: int, amount: int) -> int:
        self.stacks[seat] -= amount
        self.bets[seat] += amount
        self.totals[seat] += amount
        return amount

    def _bet(self, seat: int, to: int, options: Options) -> None:
        low, high = options.min_to, options.max_to
        if low is None or high is None:
            raise PokerError("you can't raise now")
        if to != high and (to % CHIP or not low <= to < high):
            raise PokerError(f"bet from {low} to {high}, in chips of {CHIP}")
        kind = "subir" if self.current else "apostar"
        raised = to - self.current
        self.step = max(self.step, raised)  # a short all-in leaves it as it was (H5.4)
        self.current, self.aggressor = to, seat
        self._event(kind, seat, amount=self._put(seat, to - self.bets[seat]), to=to)

    def _rivals(self, seat: int) -> bool:
        """Whether someone else can still answer a bet (H5.5)."""
        return any(s != seat and self.stacks[s] for s in self.live)

    def _reopened(self, seat: int) -> bool:
        """Whether `seat` may raise: it hasn't acted, or since then the bet went up by a full
        raise, in one go or adding all-ins (H5.4)."""
        return seat not in self._acted or self.current - self._acted[seat] >= self.step

    def _target(self, seat: int) -> int:
        """What `seat` has to match: the bet, or what the others put if they are all in."""
        if self._rivals(seat):
            return self.current
        most = max(self.bets[s] for s in self.live if s != seat)
        return max(self.bets[seat], min(self.current, most))

    def _has_to_act(self, seat: int) -> bool:
        if not self.stacks[seat]:
            return False
        behind = self.bets[seat] < self._target(seat)
        return behind or (seat not in self._acted and self._rivals(seat))

    def _next(self, seat: int) -> None:
        """The turn goes on from `seat`, or the betting is over (H4.6)."""
        turns = (s for s in self._after(seat) if s not in self.folded and self._has_to_act(s))
        self.to_act = next(turns, None)
        self.due = self.to_act is None
        if not self.due:
            return
        self._refund()
        if sum(self.stacks[s] > 0 for s in self.live) <= 1:
            self._show_all()

    def _refund(self) -> None:
        """What nobody matched goes back (H5.6)."""
        *_, second, first = sorted(self.bets.values())
        if first > second:
            seat = next(s for s, b in self.bets.items() if b == first)
            self._put(seat, second - first)
            self.events.append(Event("devolver", seat, first - second))

    def _show(self, seat: int) -> None:
        if seat not in self.shown:
            self.shown.append(seat)
            self.events.append(Event("mostrar", seat, cards=self.holes[seat]))

    def _show_all(self) -> None:
        for seat in self.live:
            self._show(seat)

    def _award(self) -> None:
        """Each pot to its best hand (H6, H7)."""
        self.to_act, self.due = None, False
        live = self.live
        showdown = len(live) > 1
        scores = {s: score([*self.holes[s], *self.board]) if showdown else 0 for s in live}
        if showdown:
            first = self.aggressor if self.aggressor in live else live[0]
            i = live.index(first)
            best = -1
            for seat in [*live[i:], *live[:i]]:  # (H7.4)
                if scores[seat] >= best:
                    best = scores[seat]
                    self._show(seat)
        pots = []
        for pot in self.pots():
            best = max(scores[s] for s in pot.seats)
            winners = [s for s in pot.seats if scores[s] == best]  # in order from the button
            chips, extra = divmod(pot.amount // CHIP, len(winners))
            shares = {s: (chips + (i < extra)) * CHIP for i, s in enumerate(winners)}
            pots.append(PotResult(pot.amount, shares))
        self.result = HandResult(tuple(pots), tuple(self.shown), showdown)
        for seat in live:
            if won := self.result.won(seat):
                self.stacks[seat] += won
                self.events.append(Event("pozo", seat, won))


@dataclass(frozen=True)
class Config:
    players: int
    stack: int = 2000
    pace: int = 8  # hands per level

    def __post_init__(self) -> None:
        if not MIN_PLAYERS <= self.players <= MAX_PLAYERS:
            raise PokerError(f"poker takes {MIN_PLAYERS} to {MAX_PLAYERS} players")
        if self.stack not in STACKS:
            raise PokerError(f"the stack is one of {STACKS}")
        if self.pace not in PACES:
            raise PokerError(f"the blinds go up every {PACES} hands")


def blinds(level: int) -> tuple[int, int]:
    """The blinds of a level, from 0 (H2.6)."""
    last = len(SMALL_BLINDS) - 1
    small = SMALL_BLINDS[min(level, last)] * 2 ** max(0, level - last)
    return small, 2 * small


class Partida:
    """Hands until one player holds every chip (H9)."""

    def __init__(self, config: Config, rng: random.Random) -> None:
        self.config = config
        self.rng = rng
        self.stacks = [config.stack] * config.players
        self.hand: Hand | None = None
        self.played = 0  # hands closed
        self.places: dict[int, int] = {}  # where each player out finished, from 1
        self.winner: int | None = None
        self._big = rng.randrange(config.players)  # last hand's big blind: the draw (H2.1)

    @property
    def level(self) -> int:
        return self.played // self.config.pace

    @property
    def finished(self) -> bool:
        return self.winner is not None

    @property
    def playing(self) -> list[int]:
        return [s for s in range(self.config.players) if s not in self.places]

    def deal(self, deck: Sequence[EnglishCard] | None = None) -> Hand:
        """The next hand; `deck` (tests) is dealt from its end."""
        if self.finished or (self.hand is not None and not self.hand.finished):
            raise PokerError("no hand to deal now")
        # The big blind goes on to the next player; the small one and the button sit right
        # before it (H2.2, H2.4). One against one the button is the small blind (H2.3).
        seats = self.playing
        big = next((s for s in seats if s > self._big), seats[0])
        i = seats.index(big)
        small = seats[i - 1]
        button = small if len(seats) == 2 else seats[i - 2]
        self._big = big
        cards = list(deck) if deck is not None else english_deck()
        if deck is None:
            self.rng.shuffle(cards)
        self._before = list(self.stacks)
        self.hand = Hand(tuple(seats), self.stacks, button, small, big, *blinds(self.level), cards)
        return self.hand

    def close(self) -> list[int]:
        """Count the finished hand; returns who it left out, the best placed last (H9.1)."""
        hand = self.hand
        if hand is None or not hand.finished:
            raise PokerError("the hand isn't over")
        self.played += 1
        out = [s for s in hand.seats if not self.stacks[s]]
        out.sort(key=lambda s: self._before[s])
        self._place(out)
        if len(self.playing) == 1:
            self.winner = self.playing[0]
            self.places[self.winner] = 1
        return out

    def stop(self) -> None:
        """End it here: whoever is left is placed by their chips (H9.3)."""
        self._place(sorted(self.playing, key=lambda s: self.stacks[s]))
        self.winner = next(s for s, place in self.places.items() if place == 1)

    def _place(self, seats: Sequence[int]) -> None:
        """Seats that go out, the worst first."""
        for seat in seats:
            self.places[seat] = self.config.players - len(self.places)
