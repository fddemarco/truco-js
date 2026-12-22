"""Chinchón: a hand (deal, draw, discard, cut, the count) and a partida (hands until one
player is left).

Rules cited as (C6.1) are in `docs/reglamento-chinchon.md`.
"""

from __future__ import annotations

import random
from dataclasses import dataclass, field
from enum import StrEnum
from typing import TYPE_CHECKING, ClassVar, Literal

from app.chinchon.cards import Comodin, DeckSize, Piece, deck, order
from app.chinchon.melds import Arrangement, LaidDown, arrange, is_chinchon, lay_down

if TYPE_CHECKING:
    from app.chinchon.party import ChinchonModifier, ChinchonParty

HAND_SIZE = 7  # (C3.1)
MAX_CUT = 5  # loose points a cut allows (C6.1)
MENOS_DIEZ = -10  # (C7.2)
LIMITS = (100, 101)  # (C8.1)
PLAYERS = (2, 3, 4)  # (C2.1)

Source = Literal["mazo", "pozo"]


class ChinchonError(Exception):
    """A move the rules don't allow."""


@dataclass(frozen=True)
class Config:
    limits: ClassVar[tuple[int, ...]] = LIMITS

    players: int = 4
    deck: DeckSize = 50  # (C1.1)
    limit: int = 100  # (C8.1)
    menos_diez: bool = True  # (C7.2)
    reenganche: bool = False  # (C8.2)

    def __post_init__(self) -> None:
        if self.players not in PLAYERS:
            raise ValueError(f"chinchón is played by {PLAYERS[0]} to {PLAYERS[-1]}")
        if self.deck not in (40, 48, 50):
            raise ValueError("the deck has 40, 48 or 50 cards")
        if self.limit not in self.limits:
            raise ValueError(f"the limit is one of {self.limits}")

    @property
    def numbers(self) -> tuple[int, ...]:
        return order(self.deck)

    def cards(self) -> list[Piece]:
        """The deck a hand is dealt from (C1.1)."""
        return deck(self.deck)


class Phase(StrEnum):
    DRAW = "robar"  # take a card from the mazo or the pozo (C4.1)
    DISCARD = "tirar"  # throw one, or cut (C4.2)
    OVER = "terminada"


@dataclass(frozen=True)
class Move:
    """`robar` from a `source`, `tirar` a `card`, or `cortar` putting `card` face down."""

    kind: Literal["robar", "tirar", "cortar"]
    source: Source | None = None
    card: Piece | None = None


@dataclass(frozen=True)
class Event:
    """What happened, for the views and the log.

    - reparto: a deal (`seat` the dealer, `card` the first pozo)
    - robar: `seat` drew from `source` (`card` only when it was the pozo's, which all see)
    - tirar: `seat` threw `card` to the pozo
    - rearmar: the mazo ran out and the pozo became the mazo (C7.4)
    - cortar: `seat` cut (`chinchon` when it was one)
    - fin_mano: the count (`points` per seat; None for a seat out of the game)
    - modificador: Modo Fiesta revealed `power` (`seat` received it; None: the whole table),
      before the deal; `points` is the scores after it
    """

    kind: str
    seat: int | None = None
    source: Source | None = None
    card: Piece | None = None
    chinchon: bool = False
    points: tuple[int | None, ...] = ()
    power: str | None = None


@dataclass
class Hand:
    """One hand, from the deal to the count (C3 to C7), among the seats still in. Conga's
    (`app/conga/game.py`) changes how it opens, who may cut and when cards are laid off."""

    config: Config
    seats: list[int]  # the seats still in the game, in order
    dealer: int
    rng: random.Random
    stock: list[Piece] = field(default_factory=list)
    pozo: list[Piece] = field(default_factory=list)
    hands: dict[int, list[Piece]] = field(default_factory=dict)
    to_act: int | None = None
    phase: Phase = Phase.DRAW
    taken: Piece | None = None  # the card just taken from the pozo (C4.3)
    rebuilt: bool = False  # the pozo already became the mazo once (C7.4)
    events: list[Event] = field(default_factory=list)
    cutter: int | None = None
    chinchon: bool = False
    laid: dict[int, LaidDown] = field(default_factory=dict)  # each seat's hand at the end
    points: dict[int, int] = field(default_factory=dict)  # the count, by seat
    # Modo Fiesta: the modifiers in play this hand (the stage and the permanents)
    rules: list[ChinchonModifier] = field(default_factory=list)

    def __post_init__(self) -> None:
        self.stock = self.config.cards()
        self.rng.shuffle(self.stock)
        self.hands = {s: [] for s in self.seats}
        seat = self.dealer
        for _ in range(HAND_SIZE * len(self.seats)):  # one at a time (C3.1)
            seat = self._after(seat)
            self.hands[seat].append(self.stock.pop())
        self._open()

    def _open(self) -> None:
        """The first pozo, and the turn to the dealer's next (C3.1, C3.3)."""
        self.pozo = [self.stock.pop()]
        self.events.append(Event("reparto", self.dealer, card=self.pozo[-1]))
        self.to_act = self._after(self.dealer)

    def _after(self, seat: int) -> int:
        """The next seat still in the game (C3.3)."""
        i = self.seats.index(seat) if seat in self.seats else -1
        if i < 0:
            later = [s for s in self.seats if s > seat]
            return later[0] if later else self.seats[0]
        return self.seats[(i + 1) % len(self.seats)]

    # --- what a seat may do -------------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.phase == Phase.OVER

    def can_throw(self, card: Piece) -> bool:
        """A comodín never goes to the pozo (C4.4), nor the card just taken from it (C4.3)."""
        return not isinstance(card, Comodin) and card != self.taken

    def cut_with(self, seat: int, card: Piece) -> Arrangement | None:
        """How `seat` would lay down putting `card` face down, if that cut is allowed (C6.1)."""
        if seat != self.to_act or self.phase != Phase.DISCARD:
            return None
        hand = self.hands[seat]
        if card not in hand or isinstance(card, Comodin):
            return None
        rest = list(hand)
        rest.remove(card)
        laid = arrange(rest, self.config.numbers)
        limit = MAX_CUT
        for m in self.rules:
            limit = m.max_cut(limit)
        return laid if laid.points <= limit else None

    @property
    def pozo_open(self) -> bool:
        """Whether the pozo's top card may be taken (C4.1; Modo Fiesta may close it)."""
        return all(m.pozo_open() for m in self.rules)

    def legal(self, seat: int) -> list[Move]:
        if seat != self.to_act or self.finished:
            return []
        if self.phase == Phase.DRAW:
            if not self.pozo_open:
                return [Move("robar", "mazo")]
            return [Move("robar", "mazo"), Move("robar", "pozo")]
        hand = self.hands[seat]
        moves = [Move("tirar", card=c) for c in hand if self.can_throw(c)]
        moves += [Move("cortar", card=c) for c in hand if self.cut_with(seat, c) is not None]
        return moves

    # --- moves --------------------------------------------------------------------------

    def play(self, seat: int, move: Move) -> None:
        if self.finished:
            raise ChinchonError("the hand is over")
        if seat != self.to_act:
            raise ChinchonError("not your turn")
        if move.kind == "robar":
            self._draw(seat, move.source)
        elif move.kind == "tirar":
            self._throw(seat, move.card)
        elif move.kind == "cortar":
            self._cut(seat, move.card)
        else:
            raise ChinchonError(f"unknown move {move.kind}")

    def _draw(self, seat: int, source: Source | None) -> None:
        if self.phase != Phase.DRAW:
            raise ChinchonError("you already drew: throw a card or cut")
        if source == "pozo":
            if not self.pozo_open:
                raise ChinchonError("the pozo is closed this hand")
            card = self.pozo.pop()
            self.taken = card
            self.events.append(Event("robar", seat, "pozo", card))
        elif source == "mazo":
            card = self.stock.pop()  # never empty: the hand ends when it runs out (_throw)
            self.taken = None
            self.events.append(Event("robar", seat, "mazo"))
        else:
            raise ChinchonError("draw from the mazo or the pozo")
        self.hands[seat].append(card)
        self.phase = Phase.DISCARD

    def _rebuild(self) -> bool:
        """The pozo but its top card, shuffled, becomes the mazo, once (C7.4)."""
        if self.rebuilt or len(self.pozo) < 2 or not all(m.rebuild() for m in self.rules):
            return False
        self.rebuilt = True
        self.stock, self.pozo = self.pozo[:-1], self.pozo[-1:]
        self.rng.shuffle(self.stock)
        self.events.append(Event("rearmar", self.dealer))
        return True

    def _throw(self, seat: int, card: Piece | None) -> None:
        if self.phase != Phase.DISCARD:
            raise ChinchonError("draw a card first")
        hand = self.hands[seat]
        if card is None or card not in hand:
            raise ChinchonError("you don't have that card")
        if isinstance(card, Comodin):
            raise ChinchonError("a comodín can't be thrown")  # (C4.4)
        if card == self.taken:
            raise ChinchonError("you can't throw the card you took from the pozo")  # (C4.3)
        hand.remove(card)
        self.pozo.append(card)
        self.events.append(Event("tirar", seat, card=card))
        self.taken = None
        self.phase = Phase.DRAW
        self.to_act = self._after(seat)
        if not self.stock and not self._rebuild():
            self._close(None)  # the mazo ran out a second time (C7.4)

    def _cut(self, seat: int, card: Piece | None) -> None:
        if self.phase != Phase.DISCARD:
            raise ChinchonError("draw a card first")
        if card is None or card not in self.hands[seat]:
            raise ChinchonError("you don't have that card")
        laid = self.cut_with(seat, card)
        if laid is None:
            raise ChinchonError("too many points left to cut")  # (C6.1)
        self.hands[seat].remove(card)  # face down (C6.2)
        self.cutter = seat
        self.chinchon = is_chinchon(self.hands[seat], self.config.numbers)
        if self.chinchon:
            laid = Arrangement((tuple(self.hands[seat]),))
        self.events.append(Event("cortar", seat, card=card, chinchon=self.chinchon))
        self.laid[seat] = LaidDown([list(m) for m in laid.melds], [], list(laid.loose))
        self._close(seat)

    def _lays_off(self) -> bool:
        """Whether cards may be laid off on the others' juegos (C6.3)."""
        return True

    def _close(self, cutter: int | None) -> None:
        """Everyone lays down, in order from the cutter's next (C6.3) or, with no cut, from
        the seat to draw (C7.4); then the count (C7)."""
        numbers = self.config.numbers
        own = self.laid[cutter] if cutter is not None else LaidDown()
        table: list[list[Piece]] = [list(m) for m in own.melds]
        start = self._after(cutter) if cutter is not None else self.to_act
        assert start is not None
        seat = start
        for _ in range(len(self.seats)):
            if seat != cutter:
                shared = table if self._lays_off() else []
                self.laid[seat] = lay_down(self.hands[seat], shared, numbers)
            seat = self._after(seat)
        for s in self.seats:
            self.points[s] = self.laid[s].points
        if cutter is not None and not self.laid[cutter].loose:
            clean = MENOS_DIEZ if self.config.menos_diez else 0  # (C7.2, C7.3)
            for m in self.rules:
                clean = m.clean_cut(clean)
            self.points[cutter] = clean
        for m in self.rules:
            for s in self.seats:
                self.points[s] = m.points(s, self.points[s])
        self.to_act = None
        self.phase = Phase.OVER
        self.events.append(
            Event(
                "fin_mano",
                cutter,
                chinchon=self.chinchon,
                points=tuple(self.points.get(s) for s in range(self.config.players)),
            )
        )


@dataclass
class Partida:
    """Hands until one player is left (C8, C9)."""

    config: Config
    rng: random.Random
    dealer: int = -1
    scores: list[int] = field(default_factory=list)
    out: set[int] = field(default_factory=set)  # seats out of the game (C8.1)
    rejoined: set[int] = field(default_factory=set)  # seats that used their reenganche
    hand: Hand | None = None
    history: list[dict[int, int]] = field(default_factory=list)
    winner: int | None = None
    events: list[Event] = field(default_factory=list)  # eliminado, reenganche, resultado
    party: ChinchonParty | None = None  # Modo Fiesta (docs/party-mode.md §11)

    def __post_init__(self) -> None:
        self.scores = [0] * self.config.players
        if self.dealer < 0:
            self.dealer = self.rng.randrange(self.config.players)  # drawn (C3.2)

    @property
    def finished(self) -> bool:
        return self.winner is not None

    @property
    def seats_in(self) -> list[int]:
        return [s for s in range(self.config.players) if s not in self.out]

    def deal(self) -> Hand:
        """The next hand; the next seat still in deals (C3.2)."""
        if self.finished:
            raise ChinchonError("the partida is over")
        if self.hand is not None:
            if not self.hand.finished:
                raise ChinchonError("the hand is still being played")
            later = [s for s in self.seats_in if s > self.dealer]
            self.dealer = later[0] if later else self.seats_in[0]
        elif self.dealer in self.out:
            self.dealer = self.seats_in[0]
        reveals = self.party.before_deal(self) if self.party is not None else []
        rules = self.party.rules() if self.party is not None else []
        self.hand = self._new_hand(rules)
        self.hand.events[:0] = [
            Event("modificador", r.side, power=r.id, points=tuple(self.scores)) for r in reveals
        ]
        return self.hand

    def _new_hand(self, rules: list[ChinchonModifier]) -> Hand:
        return Hand(self.config, self.seats_in, self.dealer, self.rng, rules=rules)

    def close(self) -> None:
        """Add a finished hand's count: who is out, who rejoins, who won (C7 to C9)."""
        hand = self.hand
        if hand is None or not hand.finished:
            raise ChinchonError("no finished hand to close")
        if self.history and self.history[-1] is hand.points:
            return
        self.history.append(hand.points)
        for seat, p in hand.points.items():
            self.scores[seat] += p
        if self.party is not None:
            self.party.after_hand()
        if hand.chinchon and hand.cutter is not None:
            self._win(hand.cutter)  # (C7.3)
            return
        before = self.seats_in
        busted = [s for s in before if self.scores[s] > self.config.limit]  # (C8.1)
        for s in busted:
            self.out.add(s)
            self.events.append(Event("eliminado", s))
        left = self.seats_in
        if not left:
            # Everyone passed in the same hand: the fewest points, then the cutter (C9.2).
            low = min(self.scores[s] for s in before)
            tied = [s for s in before if self.scores[s] == low]
            self._win(hand.cutter if hand.cutter in tied else tied[0])
            return
        if self.config.reenganche and len(left) >= 2:  # (C8.2)
            top = max(self.scores[s] for s in left)
            for s in busted:
                if s not in self.rejoined:
                    self.rejoined.add(s)
                    self.out.discard(s)
                    self.scores[s] = top
                    self.events.append(Event("reenganche", s, points=(top,)))
        self._second_life(busted)
        if len(self.seats_in) == 1:
            self._win(self.seats_in[0])  # (C9.1)

    def _second_life(self, busted: list[int]) -> None:
        """Modo Fiesta's Segunda vida: its holder, out, comes back once with the highest score
        of those still in, as with the reenganche (C8.2)."""
        if self.party is None:
            return
        for m in list(self.party.permanents):
            for s in busted:
                if s in self.out and m.rejoin(s) and self.seats_in:
                    self.party.permanents.remove(m)
                    top = max(self.scores[t] for t in self.seats_in)
                    self.out.discard(s)
                    self.scores[s] = top
                    self.events.append(Event("reenganche", s, points=(top,), power=m.id))
                    break

    def _win(self, seat: int) -> None:
        self.winner = seat
        self.events.append(Event("resultado", seat, points=tuple(self.scores)))
