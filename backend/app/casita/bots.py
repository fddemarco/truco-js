"""Casita robada's server bots, at three levels, each a pure function of the hand as one seat
sees it (its cards, the table, the casitas and the cards that were face up; never another
seat's hand or the stock).

- `facil`: a random legal move.
- `normal`: takes what gains the most cards now (a casita stolen counts twice: its owner
  loses it too), and leaves on the table a card at random.
- `dificil`: remembers the cards that went by. It deals the ones it hasn't seen at random
  many times, plays each deal to the end of the hand as `normal` would, and picks the move
  that wins the most.
"""

import random
from collections.abc import Sequence
from enum import StrEnum

from app.cards import new_deck
from app.casita.game import HAND_SIZE, Card, Hand, Move, MoveKind

DEALS = 150  # the deals `dificil` imagines per move (about 30 ms at most)


class CasitaLevel(StrEnum):
    FACIL = "facil"
    NORMAL = "normal"
    DIFICIL = "dificil"


def _gain(hand: Hand, move: Move) -> int:
    """The cards a move wins over the others."""
    match move.kind:
        case MoveKind.LEVANTAR:
            return 1 + sum(c.number == move.card.number for c in hand.table)
        case MoveKind.ROBAR:
            assert move.target is not None
            return 1 + 2 * len(hand.casitas[move.target])
        case MoveKind.AGREGAR:
            return 1
        case _:
            return 0


def _greedy(hand: Hand, legal: list[Move], rng: random.Random) -> Move:
    best = max(_gain(hand, m) for m in legal)
    return rng.choice([m for m in legal if _gain(hand, m) == best])


class _Sim:
    """A hand by numbers only (suits never matter, R1.2), light enough to play thousands."""

    __slots__ = ("hands", "last", "n", "size", "stock", "table", "top")

    def __init__(
        self,
        hands: Sequence[Sequence[int]],
        stock: Sequence[int],
        table: dict[int, int],
        top: Sequence[int],
        size: Sequence[int],
        last: int | None,
    ) -> None:
        self.n = len(hands)
        self.hands = [list(h) for h in hands]
        self.stock = list(stock)
        self.table = dict(table)  # how many of each number
        self.top = list(top)  # each casita's number in sight; 0: none
        self.size = list(size)
        self.last = last

    def do(self, seat: int, number: int, kind: MoveKind, target: int | None) -> None:
        self.hands[seat].remove(number)
        if kind == MoveKind.TIRAR:
            self.table[number] = self.table.get(number, 0) + 1
            return
        gained = 1
        if kind == MoveKind.LEVANTAR:
            gained += self.table.pop(number)
            self.last = seat
        elif target is not None:
            gained += self.size[target]
            self.size[target] = self.top[target] = 0
            self.last = seat
        self.size[seat] += gained
        self.top[seat] = number

    def greedy(self, seat: int) -> None:
        """What `normal` would play."""
        best, pick = 0, (self.hands[seat][0], MoveKind.TIRAR, None)
        for number in self.hands[seat]:
            if number in self.table and self.table[number] + 1 > best:
                best, pick = self.table[number] + 1, (number, MoveKind.LEVANTAR, None)
            for other, top in enumerate(self.top):
                if top != number:
                    continue
                if other == seat:
                    if best < 1:
                        best, pick = 1, (number, MoveKind.AGREGAR, None)
                elif 1 + 2 * self.size[other] > best:
                    best, pick = 1 + 2 * self.size[other], (number, MoveKind.ROBAR, other)
        self.do(seat, *pick)

    def finish(self, seat: int, first: int) -> list[int]:
        """Play on from `seat` to the end; `first` opens every deal. The casitas' sizes."""
        while True:
            while any(self.hands):
                self.greedy(seat)
                seat = (seat + 1) % self.n
            if not self.stock:
                break
            for i in range(self.n):
                self.hands[i] = [self.stock.pop() for _ in range(HAND_SIZE)]
            seat = first
        if self.last is not None:
            self.size[self.last] += sum(self.table.values())  # (R6.2)
        return self.size


def _worth(sizes: list[int], seat: int) -> float:
    """1 for winning the hand (a tie wins nothing), and a little for the cards ahead."""
    rival = max(s for i, s in enumerate(sizes) if i != seat)
    return (sizes[seat] > rival) + 0.5 * (sizes[seat] == rival) + 0.01 * (sizes[seat] - rival)


def _search(hand: Hand, seat: int, legal: list[Move], rng: random.Random) -> Move:
    known = {*hand.seen, *hand.hands[seat]}
    unseen = [c.number for c in new_deck(Card) if c not in known]
    n = hand.config.players
    table: dict[int, int] = {}
    for c in hand.table:
        table[c.number] = table.get(c.number, 0) + 1
    tops = [hand.top(i) for i in range(n)]
    top = [t.number if t else 0 for t in tops]
    size = [len(c) for c in hand.casitas]
    mine = [c.number for c in hand.hands[seat]]
    worth = [0.0] * len(legal)
    for _ in range(DEALS):
        # The same deal for every move, so they are compared on equal luck.
        rng.shuffle(unseen)
        at, hands = 0, []
        for i in range(n):
            held = 0 if i == seat else len(hand.hands[i])
            hands.append(mine if i == seat else unseen[at : at + held])
            at += held
        for i, move in enumerate(legal):
            sim = _Sim(hands, unseen[at:], table, top, size, hand.last_taker)
            sim.do(seat, move.card.number, move.kind, move.target)
            sizes = sim.finish((seat + 1) % n, (hand.dealer + 1) % n)
            worth[i] += _worth(sizes, seat)
    return legal[worth.index(max(worth))]


def choose(hand: Hand, seat: int, level: CasitaLevel, rng: random.Random) -> Move:
    """The bot's move for `seat`, always one of `hand.legal(seat)`."""
    legal = hand.legal(seat)
    if not legal:
        raise ValueError(f"seat {seat} has no move")
    if level == CasitaLevel.FACIL:
        return rng.choice(legal)
    if level == CasitaLevel.NORMAL:
        return _greedy(hand, legal, rng)
    # Two cards of a number do the same: one of them is enough.
    distinct = list({(m.card.number, m.kind, m.target): m for m in reversed(legal)}.values())
    return distinct[0] if len(distinct) == 1 else _search(hand, seat, distinct, rng)
