"""Canasta: a hand (deal, turns, the cut or the end of the stock) and a match (hands to the
target).

Rules cited as (T5.2) are in `docs/rulebook-canasta.md`.
"""

from __future__ import annotations

import random
from collections import Counter
from collections.abc import Sequence
from dataclasses import dataclass, field
from enum import StrEnum
from typing import Literal

from app.canasta.cards import (
    THREE,
    Card,
    is_red_three,
    is_wild,
    order,
    shuffled,
    total,
    value,
)
from app.canasta.melds import Lay, Meld, WayOut, opening, refusal, way_out

TARGETS = (1500, 3000, 5000)  # (T11.1)
CUT_POINTS = 100  # (T10.3)
HIDDEN_POINTS = 100
RED_THREE_POINTS = 100  # (T4.2)
ALL_RED_THREES_POINTS = 800


class CanastaFormat(StrEnum):
    """Who plays (T2.1)."""

    PAIRS = "pairs"  # 2 v 2, partners across
    HEADS_UP = "heads_up"  # 1 v 1
    THREE = "three"  # three alone


PLAYERS = {CanastaFormat.PAIRS: 4, CanastaFormat.HEADS_UP: 2, CanastaFormat.THREE: 3}


def minimum(score: int) -> int:
    """The points a side opens with, by its score when the hand began (T6.5)."""
    if score < 0:
        return 15
    if score < 1500:
        return 50
    return 90 if score < 3000 else 120


@dataclass(frozen=True)
class Config:
    format: CanastaFormat = CanastaFormat.PAIRS
    target: int = 5000  # (T11.1)

    def __post_init__(self) -> None:
        if self.target not in TARGETS:
            raise ValueError(f"target must be one of {TARGETS}")

    @property
    def players(self) -> int:
        return PLAYERS[self.format]

    @property
    def pairs(self) -> bool:
        return self.format == CanastaFormat.PAIRS

    @property
    def teams(self) -> int:
        return 2 if self.pairs else self.players

    def team_of(self, seat: int) -> int:
        """Partners sit across (T2.1): seats 0 and 2, 1 and 3."""
        return seat % 2 if self.pairs else seat

    def partner(self, seat: int) -> int | None:
        return (seat + 2) % 4 if self.pairs else None

    @property
    def hand_size(self) -> int:
        """(T3.1)"""
        return {4: 11, 3: 13, 2: 15}[self.players]

    @property
    def draws(self) -> int:
        """Cards taken from the stock each turn (T5.1)."""
        return 1 if self.pairs else 2

    @property
    def canastas(self) -> int:
        """What a side needs to cut (T8.2)."""
        return 2 if self.players == 2 else 1


class CanastaError(Exception):
    """A move the rules don't allow."""


class Phase(StrEnum):
    DRAW = "draw"  # `to_act` takes from the stock or the pile
    PLAY = "play"  # and then puts cards down, throws one or cuts
    ANSWER = "answer"  # the partner says whether they may cut (T8.3)
    OVER = "over"


Kind = Literal["draw", "take", "finish", "lay", "discard", "cut", "ask", "answer"]


@dataclass(frozen=True)
class Move:
    """- draw: from the stock
    - take: the pile; `lays` are the cards of the hand that go down with it, the first the
      ones that join its top card (none: it joins a meld of the side by itself)
    - finish: with no stock, leave the pile and end the hand (T9.1)
    - lay: `lays`
    - discard: `card`
    - cut: the whole hand goes down, as `way_out` finds
    - ask: may I cut? / answer: `yes` or not (T8.3)
    """

    kind: Kind
    lays: tuple[Lay, ...] = ()
    card: Card | None = None
    yes: bool = False


@dataclass(frozen=True)
class Event:
    """What happened, for the views and the log.

    - deal: a deal (`seat` starts)
    - red_three: `seat` put `cards` on the table
    - draw: `seat` drew `number` from the stock (which are private)
    - take: `seat` took the pile, `number` cards with `cards[0]` on top
    - lay: `seat` put `cards` in the meld of `number`
    - canasta: the meld of `number` became one, `clean` or not
    - discard: `seat` threw `cards[0]`
    - ask, answer (`yes`)
    - cut: `seat` went out (`hidden`: en concealed)
    - no_deck: the hand ended without a cut
    - hand_end: `points` each team scored
    """

    kind: str
    seat: int | None = None
    cards: tuple[Card, ...] = ()
    number: int | None = None
    clean: bool | None = None
    yes: bool | None = None
    hidden: bool | None = None
    points: tuple[int, ...] = ()


@dataclass(frozen=True)
class Count:
    """What a team scored in a hand (T10)."""

    cards: int  # put down
    canastas: int  # the prizes
    red_threes: int  # below 0 if it never opened
    cut: int
    left: int  # the cards still in hand, to take away

    @property
    def points(self) -> int:
        return self.cards + self.canastas + self.red_threes + self.cut - self.left


@dataclass(frozen=True)
class Result:
    cutter: int | None  # who went out; None: the stock ran out
    hidden: bool  # en oculta
    counts: tuple[Count, ...]  # by team
    left: tuple[tuple[Card, ...], ...]  # the cards each seat was left with


@dataclass
class Hand:
    """One hand: from the deal to the cut or the end of the stock (T3 to T10). `starter` plays
    first; `score` is each team's when it begins (T6.5)."""

    config: Config
    rng: random.Random
    starter: int = 0
    score: Sequence[int] = ()
    stock: list[Card] = field(default_factory=list)
    pile: list[Card] = field(default_factory=list)  # the last is on top
    hands: list[list[Card]] = field(default_factory=list)
    melds: list[dict[int, Meld]] = field(default_factory=list)  # by team, then number
    red_threes: list[list[Card]] = field(default_factory=list)  # by team
    minimums: list[int] = field(default_factory=list)  # by team
    to_act: int | None = None
    phase: Phase = Phase.DRAW
    # Cards everyone saw each seat take with the pile and not play since.
    known: list[list[Card]] = field(default_factory=list)
    events: list[Event] = field(default_factory=list)
    result: Result | None = None
    drawn: list[Card] = field(default_factory=list)  # what `to_act` just took
    answer: bool | None = None  # what the partner said this turn (T8.3)
    has_laid: list[bool] = field(default_factory=list)  # each seat, in the turns before
    _new: set[int] = field(default_factory=set)  # melds the turn's player started in it
    _added: bool = False  # it added to an older meld this turn
    _laid: bool = False  # it put cards down, beyond taking the pile

    def __post_init__(self) -> None:
        n, teams = self.config.players, self.config.teams
        scores = self.score or [0] * teams
        self.minimums = [minimum(s) for s in scores]
        self.melds = [{} for _ in range(teams)]
        self.red_threes = [[] for _ in range(teams)]
        self.known = [[] for _ in range(n)]
        self.has_laid = [False] * n
        self.stock = shuffled(self.rng)
        self.hands = [[self.stock.pop() for _ in range(self.config.hand_size)] for _ in range(n)]
        self.events.append(Event("deal", self.starter))
        for i in range(n):
            self._put_red_threes((self.starter + i) % n)
        self.pile = [self.stock.pop()]
        while is_wild(self.pile[-1]) or is_red_three(self.pile[-1]):
            self.pile.append(self.stock.pop())  # (T3.3)
        self.to_act = self.starter

    # --- reading ------------------------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.result is not None

    @property
    def frozen(self) -> bool:
        """The pile is frozen for everyone (T7.3)."""
        return any(is_wild(c) or is_red_three(c) for c in self.pile)

    def opened(self, team: int) -> bool:
        return bool(self.melds[team])

    def frozen_for(self, team: int) -> bool:
        return self.frozen or not self.opened(team)

    def to_open(self, team: int) -> int:
        """The points the team's first melds still need; 0 once it opened (T6.5)."""
        return 0 if self.opened(team) else self.minimums[team]

    def canastas(self, team: int) -> int:
        return sum(m.canasta for m in self.melds[team].values())

    def takes(self, seat: int) -> list[tuple[Lay, ...]]:
        """The ways `seat` could take the pile now, the cheapest first (T7): what goes down
        from the hand with its top card."""
        if self.phase != Phase.DRAW or seat != self.to_act or not self.pile:
            return []
        team, top, cards = self.config.team_of(seat), self.pile[-1], self.hands[seat]
        same = [c for c in cards if c.number == top.number and not is_wild(c)]
        ways: list[tuple[Lay, ...]] = []
        if not self.opened(team):
            found = opening(cards, self.minimums[team], top)
            if found:
                found.sort(key=lambda lay: lay.number != top.number)
                ways.append(tuple(found))
        else:
            if top.number in self.melds[team] and not self.frozen:
                ways.append((Lay(top.number, ()),))
            elif len(same) >= 2:
                ways.append((Lay(top.number, tuple(same[:2])),))
            wilds = sorted((c for c in cards if is_wild(c)), key=value)
            if top.number not in self.melds[team] and same and wilds:
                ways.append((Lay(top.number, (same[0], wilds[0])),))
        return [w for w in ways if self._take_refusal(seat, w) is None]

    def way_out(self, seat: int) -> WayOut | None:
        """How `seat` could cut right now (T8), if it can and may."""
        if self.phase != Phase.PLAY or seat != self.to_act or self.answer is False:
            return None
        team = self.config.team_of(seat)
        return way_out(self.hands[seat], self.melds[team], self.config.canastas, self.to_open(team))

    def can_ask(self, seat: int) -> bool:
        """Whether `seat` may ask its partner to cut (T8.3)."""
        return (
            self.config.pairs
            and self.answer is None
            and not self._laid
            and len(self.hands[seat]) > 1
            and self.way_out(seat) is not None
        )

    def copy(self) -> Hand:
        """The same hand to try moves on, without its past events."""
        out = object.__new__(Hand)
        out.__dict__.update(self.__dict__)
        for name in ("stock", "pile", "has_laid", "drawn"):
            setattr(out, name, list(getattr(self, name)))
        for name in ("hands", "known", "red_threes"):
            setattr(out, name, [list(cards) for cards in getattr(self, name)])
        out.melds = [{n: Meld(n, list(m.cards)) for n, m in melds.items()} for melds in self.melds]
        out._new, out.events = set(self._new), []
        return out

    # --- playing ------------------------------------------------------------------------

    def play(self, seat: int, move: Move) -> None:
        if self.finished:
            raise CanastaError("the hand is over")
        if seat != self.to_act:
            raise CanastaError("not your turn")
        phases = {
            Phase.DRAW: ("draw", "take", "finish"),
            Phase.PLAY: ("lay", "discard", "cut", "ask"),
            Phase.ANSWER: ("answer",),
        }
        if move.kind not in phases[self.phase]:
            raise CanastaError(f"you can't {move.kind} now")
        match move.kind:
            case "draw":
                self._draw(seat)
            case "take":
                self._take(seat, move.lays)
            case "finish":
                if self.stock:
                    raise CanastaError("there are cards in the stock")
                self.end(None)
            case "lay":
                self._lay_down(seat, move.lays)
            case "discard":
                self._throw(seat, move.card)
            case "cut":
                self._cut(seat)
            case "ask":
                self._ask(seat)
            case "answer":
                self._answer(seat, move.yes)

    def _draw(self, seat: int) -> None:
        """(T5.1), with the red threes among them (T4.1, T9.2)."""
        if not self.stock:
            raise CanastaError("the stock is empty")
        got: list[Card] = []
        while len(got) < self.config.draws and self.stock:
            c = self.stock.pop()
            if is_red_three(c):
                self._show_red_threes(seat, [c])
                if not self.stock:
                    self.hands[seat] += got
                    self.end(None)  # (T9.2)
                    return
            else:
                got.append(c)
        self.hands[seat] += got
        self.drawn = got
        self.events.append(Event("draw", seat, number=len(got)))
        self.phase = Phase.PLAY

    def _take_refusal(self, seat: int, lays: Sequence[Lay]) -> str | None:
        """Why `seat` can't take the pile putting `lays` down, or None if it can (T7)."""
        team, cards = self.config.team_of(seat), self.hands[seat]
        if not self.pile:
            return "the pile is empty"
        top = self.pile[-1]
        if is_wild(top) or top.number == THREE:
            return "that card can't be taken"  # (T7.4)
        if len(cards) == 1 and len(self.pile) == 1:
            return "one card can't take a pile of one card"  # (T7.6)
        if not lays or lays[0].number != top.number:
            return "the pile's top card has to go down"  # (T7.1)
        twins = sum(1 for c in lays[0].cards if not is_wild(c))
        if self.frozen_for(team) and twins < 2:
            return "the pile is frozen: it takes two natural cards"  # (T7.3)
        whole = [Lay(top.number, (*lays[0].cards, top)), *lays[1:]]
        left = len(cards) - sum(len(x.cards) for x in lays) + len(self.pile) - 1
        return self._lay_refusal(seat, whole, [*cards, top], left)

    def _lay_refusal(
        self, seat: int, lays: Sequence[Lay], cards: Sequence[Card], left: int
    ) -> str | None:
        """Why `lays` can't go down from `cards`, leaving `left` in the hand."""
        team = self.config.team_of(seat)
        if not lays:
            return "nothing to put down"
        if len({lay.number for lay in lays}) < len(lays):
            return "a side has one meld of each number"  # (T6.3)
        down = [c for lay in lays for c in lay.cards]
        if Counter(down) - Counter(cards):
            return "you don't have those cards"
        for lay in lays:
            why = refusal(lay, self.melds[team].get(lay.number))
            if why is not None:
                return why
        if total(down) < self.to_open(team):
            return f"you need {self.to_open(team)} points to open"  # (T6.5)
        if left >= 2:
            # Black threes go down only to cut (T8.5).
            return "threes go down only to cut" if any(x.number == THREE for x in lays) else None
        # One or none left: that is cutting (T5.4).
        if self.answer is False:
            return "your partner said no"  # (T8.3)
        sizes = {n: len(m.cards) for n, m in self.melds[team].items()}
        for lay in lays:
            sizes[lay.number] = sizes.get(lay.number, 0) + len(lay.cards)
        if sum(size >= 7 for size in sizes.values()) < self.config.canastas:
            return "you need a canasta to cut: keep a card to go on"  # (T8.2)
        return None

    def _take(self, seat: int, lays: Sequence[Lay]) -> None:
        why = self._take_refusal(seat, lays)
        if why is not None:
            raise CanastaError(why)
        team, top = self.config.team_of(seat), self.pile[-1]
        rest = self.pile[:-1]
        self.events.append(Event("take", seat, (top,), len(self.pile)))
        self.pile = []
        self._put(seat, lays, top)
        reds = [c for c in rest if is_red_three(c)]
        if reds:
            self._show_red_threes(seat, reds)  # (T4.4)
        kept = [c for c in rest if not is_red_three(c)]
        self.hands[seat] += kept
        self.known[seat] += kept
        self.drawn = kept
        self.phase = Phase.PLAY
        if not self.hands[seat]:
            assert self.canastas(team) >= self.config.canastas
            self.end(seat)

    def _lay_down(self, seat: int, lays: Sequence[Lay]) -> None:
        left = len(self.hands[seat]) - sum(len(x.cards) for x in lays)
        if any(not lay.cards for lay in lays):
            raise CanastaError("nothing to put down")
        why = self._lay_refusal(seat, lays, self.hands[seat], left)
        if why is not None:
            raise CanastaError(why)
        self._laid = True
        self._put(seat, lays)
        if not self.hands[seat]:
            self.end(seat)

    def _put(self, seat: int, lays: Sequence[Lay], top: Card | None = None) -> None:
        """Move checked `lays` to the side's melds; `top` joins the first one."""
        melds = self.melds[self.config.team_of(seat)]
        for i, lay in enumerate(lays):
            for c in lay.cards:
                self._drop(seat, c)
            cards = (*lay.cards, top) if i == 0 and top is not None else lay.cards
            if lay.number not in melds:
                melds[lay.number] = Meld(lay.number)
                self._new.add(lay.number)
            elif lay.number not in self._new:
                self._added = True
            meld = melds[lay.number]
            was = meld.canasta
            meld.cards += cards
            self.events.append(Event("lay", seat, cards, lay.number))
            if meld.canasta and not was:
                self.events.append(Event("canasta", seat, number=lay.number, clean=meld.clean))

    def _drop(self, seat: int, c: Card) -> None:
        self.hands[seat].remove(c)
        if c in self.known[seat]:
            self.known[seat].remove(c)

    def _throw(self, seat: int, c: Card | None) -> None:
        cards = self.hands[seat]
        if c is None or c not in cards:
            raise CanastaError("you don't have that card")
        team = self.config.team_of(seat)
        if len(cards) == 1 and (self.answer is False or self.canastas(team) < self.config.canastas):
            raise CanastaError("you can't cut")  # (T8.2, T8.3)
        self._drop(seat, c)
        self.pile.append(c)
        self.events.append(Event("discard", seat, (c,)))
        if not cards:
            self.end(seat)
        else:
            self._pass_turn(seat)

    def _cut(self, seat: int) -> None:
        way = self.way_out(seat)
        if way is None:
            raise CanastaError("you can't cut")
        if way.lays:
            self._put(seat, way.lays)
        if way.discard is not None:
            self._drop(seat, way.discard)
            self.pile.append(way.discard)
            self.events.append(Event("discard", seat, (way.discard,)))
        self.end(seat)

    def _ask(self, seat: int) -> None:
        if not self.can_ask(seat):
            raise CanastaError("you can't ask now")
        self.events.append(Event("ask", seat))
        self.phase, self.to_act = Phase.ANSWER, self.config.partner(seat)

    def _answer(self, seat: int, yes: bool) -> None:
        asker = self.config.partner(seat)
        assert asker is not None
        self.events.append(Event("answer", seat, yes=yes))
        self.phase, self.to_act, self.answer = Phase.PLAY, asker, yes
        if yes:
            self._cut(asker)  # it binds (T8.3), and there is nothing else to decide

    def _pass_turn(self, seat: int) -> None:
        self.has_laid[seat] = self.has_laid[seat] or bool(self._new) or self._added
        self._new, self._added, self._laid = set(), False, False
        self.drawn, self.answer = [], None
        self.to_act, self.phase = (seat + 1) % self.config.players, Phase.DRAW
        if not self.stock and not self.takes(self.to_act):
            self.end(None)  # (T9.1)

    def _put_red_threes(self, seat: int) -> None:
        """The deal's red threes, each changed for a card of the stock (T4.1)."""
        reds: list[Card] = []
        cards = self.hands[seat]
        while found := [c for c in cards if is_red_three(c)]:
            for c in found:
                cards.remove(c)
                cards.append(self.stock.pop())
            reds += found
        if reds:
            self._show_red_threes(seat, reds)

    def _show_red_threes(self, seat: int, reds: list[Card]) -> None:
        self.red_threes[self.config.team_of(seat)] += reds
        self.events.append(Event("red_three", seat, tuple(reds)))

    # --- the end ------------------------------------------------------------------------

    def _hidden(self, seat: int) -> bool:
        """The whole hand in one turn, with a canasta of its own (T8.4)."""
        melds = self.melds[self.config.team_of(seat)]
        mine = any(melds[n].canasta for n in self._new)
        return mine and not self._added and not self.has_laid[seat]

    def end(self, cutter: int | None) -> None:
        """Close the hand and count it: `cutter` went out, or the stock ran out."""
        hidden = cutter is not None and self._hidden(cutter)
        if cutter is not None:
            self.events.append(Event("cut", cutter, hidden=hidden))
        else:
            self.events.append(Event("no_deck"))
        counts = tuple(self._count(t, cutter, hidden) for t in range(self.config.teams))
        self.to_act, self.phase, self.drawn = None, Phase.OVER, []
        left = tuple(tuple(sorted(h, key=order)) for h in self.hands)
        self.result = Result(cutter, hidden, counts, left)
        self.events.append(Event("hand_end", cutter, points=tuple(c.points for c in counts)))

    def _count(self, team: int, cutter: int | None, hidden: bool) -> Count:
        """(T10)"""
        melds = self.melds[team].values()
        n = len(self.red_threes[team])
        reds = ALL_RED_THREES_POINTS if n == 4 else n * RED_THREE_POINTS
        out = cutter is not None and self.config.team_of(cutter) == team
        seats = [s for s in range(self.config.players) if self.config.team_of(s) == team]
        return Count(
            cards=sum(total(m.cards) for m in melds),
            canastas=sum(m.bonus for m in melds),
            red_threes=reds if self.opened(team) else -reds,  # (T4.3)
            cut=(CUT_POINTS + (HIDDEN_POINTS if hidden else 0)) if out else 0,
            left=sum(total(self.hands[s]) for s in seats),
        )


@dataclass
class Match:
    """Hands to the target (T11)."""

    config: Config
    rng: random.Random
    score: list[int] = field(default_factory=list)
    hand: Hand | None = None
    history: list[Result] = field(default_factory=list)
    winner: int | None = None  # a team

    def __post_init__(self) -> None:
        self.score = [0] * self.config.teams

    @property
    def finished(self) -> bool:
        return self.winner is not None

    def deal(self) -> Hand:
        """The next hand; whoever follows the last starter starts (T2.2)."""
        if self.finished:
            raise CanastaError("the match is over")
        if self.hand is None:
            starter = self.rng.randrange(self.config.players)
        elif not self.hand.finished:
            raise CanastaError("the hand is still being played")
        else:
            starter = (self.hand.starter + 1) % self.config.players
        self.hand = Hand(self.config, self.rng, starter, tuple(self.score))
        return self.hand

    def close(self) -> None:
        """Add a finished hand's points and see whether someone won (T11.2)."""
        hand = self.hand
        if hand is None or hand.result is None:
            raise CanastaError("no finished hand to close")
        if self.history and self.history[-1] is hand.result:
            return
        self.history.append(hand.result)
        for team, count in enumerate(hand.result.counts):
            self.score[team] += count.points
        best = max(self.score)
        if best >= self.config.target and self.score.count(best) == 1:
            self.winner = self.score.index(best)
