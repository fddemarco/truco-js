"""Canasta: a hand (deal, turns, the cut or the end of the mazo) and a partida (hands to the
target).

Rules cited as (K5.2) are in `docs/reglamento-canasta.md`.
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

TARGETS = (1500, 3000, 5000)  # (K11.1)
CUT_POINTS = 100  # (K10.3)
HIDDEN_POINTS = 100
RED_THREE_POINTS = 100  # (K4.2)
ALL_RED_THREES_POINTS = 800


class CanastaFormat(StrEnum):
    """Who plays (K2.1)."""

    PAREJAS = "parejas"  # 2 v 2, partners across
    MANO_A_MANO = "mano_a_mano"  # 1 v 1
    TRES = "tres"  # three alone


PLAYERS = {CanastaFormat.PAREJAS: 4, CanastaFormat.MANO_A_MANO: 2, CanastaFormat.TRES: 3}


def minimum(score: int) -> int:
    """The points a side opens with, by its score when the hand began (K6.5)."""
    if score < 0:
        return 15
    if score < 1500:
        return 50
    return 90 if score < 3000 else 120


@dataclass(frozen=True)
class Config:
    format: CanastaFormat = CanastaFormat.PAREJAS
    target: int = 5000  # (K11.1)

    def __post_init__(self) -> None:
        if self.target not in TARGETS:
            raise ValueError(f"target must be one of {TARGETS}")

    @property
    def players(self) -> int:
        return PLAYERS[self.format]

    @property
    def pairs(self) -> bool:
        return self.format == CanastaFormat.PAREJAS

    @property
    def teams(self) -> int:
        return 2 if self.pairs else self.players

    def team_of(self, seat: int) -> int:
        """Partners sit across (K2.1): seats 0 and 2, 1 and 3."""
        return seat % 2 if self.pairs else seat

    def partner(self, seat: int) -> int | None:
        return (seat + 2) % 4 if self.pairs else None

    @property
    def hand_size(self) -> int:
        """(K3.1)"""
        return {4: 11, 3: 13, 2: 15}[self.players]

    @property
    def draws(self) -> int:
        """Cards taken from the mazo each turn (K5.1)."""
        return 1 if self.pairs else 2

    @property
    def canastas(self) -> int:
        """What a side needs to cut (K8.2)."""
        return 2 if self.players == 2 else 1


class CanastaError(Exception):
    """A move the rules don't allow."""


class Phase(StrEnum):
    ROBAR = "robar"  # `to_act` takes from the mazo or the pozo
    JUGAR = "jugar"  # and then puts cards down, throws one or cuts
    RESPONDER = "responder"  # the partner says whether they may cut (K8.3)
    TERMINADA = "terminada"


Kind = Literal[
    "robar", "levantar", "terminar", "bajar", "tirar", "cortar", "preguntar", "responder"
]


@dataclass(frozen=True)
class Move:
    """- robar: from the mazo
    - levantar: the pozo; `lays` are the cards of the hand that go down with it, the first the
      ones that join its top card (none: it joins a juego of the side by itself)
    - terminar: with no mazo, leave the pozo and end the hand (K9.1)
    - bajar: `lays`
    - tirar: `card`
    - cortar: the whole hand goes down, as `way_out` finds
    - preguntar: may I cut? / responder: `yes` or not (K8.3)
    """

    kind: Kind
    lays: tuple[Lay, ...] = ()
    card: Card | None = None
    yes: bool = False


@dataclass(frozen=True)
class Event:
    """What happened, for the views and the log.

    - reparto: a deal (`seat` starts)
    - tres_rojo: `seat` put `cards` on the table
    - robar: `seat` drew `number` from the mazo (which are private)
    - levantar: `seat` took the pozo, `number` cards with `cards[0]` on top
    - bajar: `seat` put `cards` in the juego of `number`
    - canasta: the juego of `number` became one, `clean` or not
    - tirar: `seat` threw `cards[0]`
    - preguntar, responder (`yes`)
    - cortar: `seat` went out (`hidden`: en oculta)
    - sin_mazo: the hand ended without a cut
    - fin_mano: `points` each team scored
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
    """What a team scored in a hand (K10)."""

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
    cutter: int | None  # who went out; None: the mazo ran out
    hidden: bool  # en oculta
    counts: tuple[Count, ...]  # by team
    left: tuple[tuple[Card, ...], ...]  # the cards each seat was left with


@dataclass
class Hand:
    """One hand: from the deal to the cut or the end of the mazo (K3 to K10). `starter` plays
    first; `score` is each team's when it begins (K6.5)."""

    config: Config
    rng: random.Random
    starter: int = 0
    score: Sequence[int] = ()
    mazo: list[Card] = field(default_factory=list)
    pozo: list[Card] = field(default_factory=list)  # the last is on top
    hands: list[list[Card]] = field(default_factory=list)
    melds: list[dict[int, Meld]] = field(default_factory=list)  # by team, then number
    red_threes: list[list[Card]] = field(default_factory=list)  # by team
    minimums: list[int] = field(default_factory=list)  # by team
    to_act: int | None = None
    phase: Phase = Phase.ROBAR
    # Cards everyone saw each seat take with the pozo and not play since.
    known: list[list[Card]] = field(default_factory=list)
    events: list[Event] = field(default_factory=list)
    result: Result | None = None
    drawn: list[Card] = field(default_factory=list)  # what `to_act` just took
    answer: bool | None = None  # what the partner said this turn (K8.3)
    has_laid: list[bool] = field(default_factory=list)  # each seat, in the turns before
    _new: set[int] = field(default_factory=set)  # juegos the turn's player started in it
    _added: bool = False  # it added to an older juego this turn
    _laid: bool = False  # it put cards down, beyond taking the pozo

    def __post_init__(self) -> None:
        n, teams = self.config.players, self.config.teams
        scores = self.score or [0] * teams
        self.minimums = [minimum(s) for s in scores]
        self.melds = [{} for _ in range(teams)]
        self.red_threes = [[] for _ in range(teams)]
        self.known = [[] for _ in range(n)]
        self.has_laid = [False] * n
        self.mazo = shuffled(self.rng)
        self.hands = [[self.mazo.pop() for _ in range(self.config.hand_size)] for _ in range(n)]
        self.events.append(Event("reparto", self.starter))
        for i in range(n):
            self._put_red_threes((self.starter + i) % n)
        self.pozo = [self.mazo.pop()]
        while is_wild(self.pozo[-1]) or is_red_three(self.pozo[-1]):
            self.pozo.append(self.mazo.pop())  # (K3.3)
        self.to_act = self.starter

    # --- reading ------------------------------------------------------------------------

    @property
    def finished(self) -> bool:
        return self.result is not None

    @property
    def frozen(self) -> bool:
        """The pozo is frozen for everyone (K7.3)."""
        return any(is_wild(c) or is_red_three(c) for c in self.pozo)

    def opened(self, team: int) -> bool:
        return bool(self.melds[team])

    def frozen_for(self, team: int) -> bool:
        return self.frozen or not self.opened(team)

    def to_open(self, team: int) -> int:
        """The points the team's first juegos still need; 0 once it opened (K6.5)."""
        return 0 if self.opened(team) else self.minimums[team]

    def canastas(self, team: int) -> int:
        return sum(m.canasta for m in self.melds[team].values())

    def takes(self, seat: int) -> list[tuple[Lay, ...]]:
        """The ways `seat` could take the pozo now, the cheapest first (K7): what goes down
        from the hand with its top card."""
        if self.phase != Phase.ROBAR or seat != self.to_act or not self.pozo:
            return []
        team, top, cards = self.config.team_of(seat), self.pozo[-1], self.hands[seat]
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
        """How `seat` could cut right now (K8), if it can and may."""
        if self.phase != Phase.JUGAR or seat != self.to_act or self.answer is False:
            return None
        team = self.config.team_of(seat)
        return way_out(self.hands[seat], self.melds[team], self.config.canastas, self.to_open(team))

    def can_ask(self, seat: int) -> bool:
        """Whether `seat` may ask its partner to cut (K8.3)."""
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
        for name in ("mazo", "pozo", "has_laid", "drawn"):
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
            Phase.ROBAR: ("robar", "levantar", "terminar"),
            Phase.JUGAR: ("bajar", "tirar", "cortar", "preguntar"),
            Phase.RESPONDER: ("responder",),
        }
        if move.kind not in phases[self.phase]:
            raise CanastaError(f"you can't {move.kind} now")
        match move.kind:
            case "robar":
                self._draw(seat)
            case "levantar":
                self._take(seat, move.lays)
            case "terminar":
                if self.mazo:
                    raise CanastaError("there are cards in the mazo")
                self.end(None)
            case "bajar":
                self._lay_down(seat, move.lays)
            case "tirar":
                self._throw(seat, move.card)
            case "cortar":
                self._cut(seat)
            case "preguntar":
                self._ask(seat)
            case "responder":
                self._answer(seat, move.yes)

    def _draw(self, seat: int) -> None:
        """(K5.1), with the red threes among them (K4.1, K9.2)."""
        if not self.mazo:
            raise CanastaError("the mazo is empty")
        got: list[Card] = []
        while len(got) < self.config.draws and self.mazo:
            c = self.mazo.pop()
            if is_red_three(c):
                self._show_red_threes(seat, [c])
                if not self.mazo:
                    self.hands[seat] += got
                    self.end(None)  # (K9.2)
                    return
            else:
                got.append(c)
        self.hands[seat] += got
        self.drawn = got
        self.events.append(Event("robar", seat, number=len(got)))
        self.phase = Phase.JUGAR

    def _take_refusal(self, seat: int, lays: Sequence[Lay]) -> str | None:
        """Why `seat` can't take the pozo putting `lays` down, or None if it can (K7)."""
        team, cards = self.config.team_of(seat), self.hands[seat]
        if not self.pozo:
            return "the pozo is empty"
        top = self.pozo[-1]
        if is_wild(top) or top.number == THREE:
            return "that card can't be taken"  # (K7.4)
        if len(cards) == 1 and len(self.pozo) == 1:
            return "one card can't take a pozo of one card"  # (K7.6)
        if not lays or lays[0].number != top.number:
            return "the pozo's top card has to go down"  # (K7.1)
        twins = sum(1 for c in lays[0].cards if not is_wild(c))
        if self.frozen_for(team) and twins < 2:
            return "the pozo is frozen: it takes two natural cards"  # (K7.3)
        whole = [Lay(top.number, (*lays[0].cards, top)), *lays[1:]]
        left = len(cards) - sum(len(x.cards) for x in lays) + len(self.pozo) - 1
        return self._lay_refusal(seat, whole, [*cards, top], left)

    def _lay_refusal(
        self, seat: int, lays: Sequence[Lay], cards: Sequence[Card], left: int
    ) -> str | None:
        """Why `lays` can't go down from `cards`, leaving `left` in the hand."""
        team = self.config.team_of(seat)
        if not lays:
            return "nothing to put down"
        if len({lay.number for lay in lays}) < len(lays):
            return "a side has one juego of each number"  # (K6.3)
        down = [c for lay in lays for c in lay.cards]
        if Counter(down) - Counter(cards):
            return "you don't have those cards"
        for lay in lays:
            why = refusal(lay, self.melds[team].get(lay.number))
            if why is not None:
                return why
        if total(down) < self.to_open(team):
            return f"you need {self.to_open(team)} points to open"  # (K6.5)
        if left >= 2:
            # Black threes go down only to cut (K8.5).
            return "threes go down only to cut" if any(x.number == THREE for x in lays) else None
        # One or none left: that is cutting (K5.4).
        if self.answer is False:
            return "your partner said no"  # (K8.3)
        sizes = {n: len(m.cards) for n, m in self.melds[team].items()}
        for lay in lays:
            sizes[lay.number] = sizes.get(lay.number, 0) + len(lay.cards)
        if sum(size >= 7 for size in sizes.values()) < self.config.canastas:
            return "you need a canasta to cut: keep a card to go on"  # (K8.2)
        return None

    def _take(self, seat: int, lays: Sequence[Lay]) -> None:
        why = self._take_refusal(seat, lays)
        if why is not None:
            raise CanastaError(why)
        team, top = self.config.team_of(seat), self.pozo[-1]
        rest = self.pozo[:-1]
        self.events.append(Event("levantar", seat, (top,), len(self.pozo)))
        self.pozo = []
        self._put(seat, lays, top)
        reds = [c for c in rest if is_red_three(c)]
        if reds:
            self._show_red_threes(seat, reds)  # (K4.4)
        kept = [c for c in rest if not is_red_three(c)]
        self.hands[seat] += kept
        self.known[seat] += kept
        self.drawn = kept
        self.phase = Phase.JUGAR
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
        """Move checked `lays` to the side's juegos; `top` joins the first one."""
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
            self.events.append(Event("bajar", seat, cards, lay.number))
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
            raise CanastaError("you can't cut")  # (K8.2, K8.3)
        self._drop(seat, c)
        self.pozo.append(c)
        self.events.append(Event("tirar", seat, (c,)))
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
            self.pozo.append(way.discard)
            self.events.append(Event("tirar", seat, (way.discard,)))
        self.end(seat)

    def _ask(self, seat: int) -> None:
        if not self.can_ask(seat):
            raise CanastaError("you can't ask now")
        self.events.append(Event("preguntar", seat))
        self.phase, self.to_act = Phase.RESPONDER, self.config.partner(seat)

    def _answer(self, seat: int, yes: bool) -> None:
        asker = self.config.partner(seat)
        assert asker is not None
        self.events.append(Event("responder", seat, yes=yes))
        self.phase, self.to_act, self.answer = Phase.JUGAR, asker, yes
        if yes:
            self._cut(asker)  # it binds (K8.3), and there is nothing else to decide

    def _pass_turn(self, seat: int) -> None:
        self.has_laid[seat] = self.has_laid[seat] or bool(self._new) or self._added
        self._new, self._added, self._laid = set(), False, False
        self.drawn, self.answer = [], None
        self.to_act, self.phase = (seat + 1) % self.config.players, Phase.ROBAR
        if not self.mazo and not self.takes(self.to_act):
            self.end(None)  # (K9.1)

    def _put_red_threes(self, seat: int) -> None:
        """The deal's red threes, each changed for a card of the mazo (K4.1)."""
        reds: list[Card] = []
        cards = self.hands[seat]
        while found := [c for c in cards if is_red_three(c)]:
            for c in found:
                cards.remove(c)
                cards.append(self.mazo.pop())
            reds += found
        if reds:
            self._show_red_threes(seat, reds)

    def _show_red_threes(self, seat: int, reds: list[Card]) -> None:
        self.red_threes[self.config.team_of(seat)] += reds
        self.events.append(Event("tres_rojo", seat, tuple(reds)))

    # --- the end ------------------------------------------------------------------------

    def _hidden(self, seat: int) -> bool:
        """The whole hand in one turn, with a canasta of its own (K8.4)."""
        melds = self.melds[self.config.team_of(seat)]
        mine = any(melds[n].canasta for n in self._new)
        return mine and not self._added and not self.has_laid[seat]

    def end(self, cutter: int | None) -> None:
        """Close the hand and count it: `cutter` went out, or the mazo ran out."""
        hidden = cutter is not None and self._hidden(cutter)
        if cutter is not None:
            self.events.append(Event("cortar", cutter, hidden=hidden))
        else:
            self.events.append(Event("sin_mazo"))
        counts = tuple(self._count(t, cutter, hidden) for t in range(self.config.teams))
        self.to_act, self.phase, self.drawn = None, Phase.TERMINADA, []
        left = tuple(tuple(sorted(h, key=order)) for h in self.hands)
        self.result = Result(cutter, hidden, counts, left)
        self.events.append(Event("fin_mano", cutter, points=tuple(c.points for c in counts)))

    def _count(self, team: int, cutter: int | None, hidden: bool) -> Count:
        """(K10)"""
        melds = self.melds[team].values()
        n = len(self.red_threes[team])
        reds = ALL_RED_THREES_POINTS if n == 4 else n * RED_THREE_POINTS
        out = cutter is not None and self.config.team_of(cutter) == team
        seats = [s for s in range(self.config.players) if self.config.team_of(s) == team]
        return Count(
            cards=sum(total(m.cards) for m in melds),
            canastas=sum(m.bonus for m in melds),
            red_threes=reds if self.opened(team) else -reds,  # (K4.3)
            cut=(CUT_POINTS + (HIDDEN_POINTS if hidden else 0)) if out else 0,
            left=sum(total(self.hands[s]) for s in seats),
        )


@dataclass
class Partida:
    """Hands to the target (K11)."""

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
        """The next hand; whoever follows the last starter starts (K2.2)."""
        if self.finished:
            raise CanastaError("the partida is over")
        if self.hand is None:
            starter = self.rng.randrange(self.config.players)
        elif not self.hand.finished:
            raise CanastaError("the hand is still being played")
        else:
            starter = (self.hand.starter + 1) % self.config.players
        self.hand = Hand(self.config, self.rng, starter, tuple(self.score))
        return self.hand

    def close(self) -> None:
        """Add a finished hand's points and see whether someone won (K11.2)."""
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
