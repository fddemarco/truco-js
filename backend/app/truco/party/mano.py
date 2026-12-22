"""One mano of a Modo Fiesta run: what the engine asks the party during a `Contest`.

`Contest` (and `PicaPicaHand`, whose duelos share one) holds a `ManoParty` as `party` and calls
it at a few points only: legal moves, applying `usar_poder`, after every move, truco ranks,
tantos, points, the mano's winner and señas. With no party (`None`) none of this runs, so a
normal game is unchanged.

It also keeps what the mano's modifiers left on the table: the undealt deck (cards drawn by
powers come only from it, so there are never duplicates), the fake faces of cartas truchas, the
cards shown face up, what each spy saw, the powers used and the effects they left.
"""

from __future__ import annotations

import random
from collections.abc import Sequence
from dataclasses import dataclass, field
from typing import TYPE_CHECKING

from app.truco.cards import Card, new_deck
from app.truco.envido import EnvidoCall, tanto
from app.truco.party.base import REGISTRY, Modifier, Reaction, TrucoOutcome
from app.truco.table import team_of

if TYPE_CHECKING:
    from app.truco.hand import Action, Contest
    from app.truco.party.run import PartyRun


@dataclass(frozen=True)
class PowerUse:
    """A power used: public (who, which, at whom). What it moved is private (views)."""

    power: str
    seat: int
    target: int | None = None


@dataclass
class Falsa:
    """A carta falsa (party-mode §4.6): `seat` shows `face` for this real card."""

    seat: int
    face: Card
    strong: bool  # fuerte: the face counts for the truco too, and is what the table sees


@dataclass
class Flor:
    """The flores of the mano (party-mode §4.4)."""

    values: dict[int, int]  # seat -> its flor (20 + the three best of the suit)
    team: int  # the team that scores
    points: int
    mega: bool  # every player of that team has a flor


@dataclass
class Challenge:
    seat: int
    target: int
    upheld: bool
    points: int


@dataclass
class ManoParty:
    run: PartyRun
    deck: list[Card]  # undealt, top = last
    rng: random.Random
    effects: list[Modifier] = field(default_factory=list)  # left on this mano by charges
    fakes: dict[int, dict[Card, Card]] = field(default_factory=dict)  # seat -> real -> face
    face_up: dict[int, Card] = field(default_factory=dict)  # seat -> card the table sees
    peeks: dict[int, list[tuple[int, Card]]] = field(default_factory=dict)  # spy -> (seat, card)
    uses: list[PowerUse] = field(default_factory=list)
    trucha_reveals: list[tuple[int, Card, Card]] = field(default_factory=list)  # seat, real, face
    truco_starter: int | None = None  # team that sang the first truco
    _used: set[tuple[int, int]] = field(default_factory=set)  # (seat, ronda): one power a ronda
    # The deal, before the contests start: `on_deal` hooks may change it. Seats from the mano.
    hands: dict[int, list[Card]] = field(default_factory=dict)
    order: list[int] = field(default_factory=list)
    hooks: list[Modifier] = field(default_factory=list)  # the deal's hooks, for on_contest
    started: bool = False  # the first contest started
    reactions: list[Reaction] = field(default_factory=list)  # waiting for a player's choice
    marks: dict[int, dict[Card, str]] = field(default_factory=dict)  # seat -> card -> what
    hidden: dict[Card, int] = field(default_factory=dict)  # carta oculta -> its owner
    falsas: dict[Card, Falsa] = field(default_factory=dict)
    exposed: set[Card] = field(default_factory=set)  # cartas falsas a challenge turned over
    challenged: set[int] = field(default_factory=set)  # teams that challenged this mano
    challenges: list[Challenge] = field(default_factory=list)
    flor: Flor | None = None
    passes: dict[int, Card] = field(default_factory=dict)  # Pasala: seat -> card it gives

    # --- the active rules -----------------------------------------------------------------

    def rules(self) -> list[Modifier]:
        held = [m for t in (0, 1) for m in self.run.charges[t] if m.passive]
        return sorted([*self.run.rules(), *self.effects, *held], key=lambda m: m.order)

    def by_the_book(self) -> bool:
        """Whether this mano's cards, tantos and rondas are judged as the reglamento says and
        every card is what it shows, so the bots' sims can hold it. Points may still differ."""
        if self.falsas or self.hidden or any(self.fakes.values()):
            return False
        judges = ("rank", "tanto", "hand_winner")
        return all(
            getattr(type(m), j) is getattr(Modifier, j) for m in self.rules() for j in judges
        )

    def rank(self, card: Card) -> int:
        falsa = self.falsas.get(card)
        if falsa is not None and falsa.strong and card not in self.exposed:
            card = falsa.face  # a carta falsa fuerte plays as its face
        value = card.rank
        for m in self.rules():
            value = m.rank(card, value)
        return value

    def tanto(self, seat: int, cards: Sequence[Card]) -> int:
        return self.shift_tanto(seat, tanto([self.envido_face(c) for c in cards]))

    def shift_tanto(self, seat: int, value: int) -> int:
        """What the rules make of a tanto of `seat` (Tanto mágico: +3)."""
        for m in self.rules():
            value = m.tanto(seat, value)
        return value

    def envido_points(self, points: int, calls: Sequence[EnvidoCall], accepted: bool) -> int:
        for m in self.rules():
            points = m.envido_points(points, calls, accepted)
        return points

    def truco_points(self, points: int, outcome: TrucoOutcome) -> int:
        for m in self.rules():
            points = m.truco_points(points, outcome, self)
        return points

    def hand_winner(self, results: Sequence[int | None], mano_team: int) -> int | None | bool:
        for m in self.rules():
            decided = m.hand_winner(results, mano_team)
            if decided is not False:
                return decided
        return False

    def allows(self, contest: Contest, seat: int, action: Action) -> bool:
        return all(m.allows(contest, seat, action) for m in self.rules())

    def sena_chance(self, seat: int, observer: int, chance: float) -> float:
        for m in self.rules():
            chance = m.sena_chance(seat, observer, chance)
        return chance

    # --- powers -------------------------------------------------------------------------

    def can_use(self, contest: Contest, seat: int) -> bool:
        """On your own turn, while playing (not while a canto waits), once a ronda. The same in
        both modes: in interactive mode, the turn is the player due to play a card."""
        from app.truco.hand import Phase

        return (
            not self.reactions
            and contest.phase is Phase.PLAYING
            and seat == contest.turn
            and seat in contest.active
            and (seat, len(contest.results)) not in self._used
        )

    def actions(self, contest: Contest, seat: int) -> list[Action]:
        if not self.can_use(contest, seat):
            return []
        moves: list[Action] = []
        for charge in self.run.charges[team_of(seat)]:
            if not charge.passive:
                moves += charge.uses(contest, seat, self)
        for cls in self._rights():
            moves += cls.rights(contest, seat, self)
        return moves

    def _rights(self) -> list[type[Modifier]]:
        """Revealed modifiers that give every player a move (a challenge), one per kind."""
        seen: dict[str, type[Modifier]] = {}
        for r in self.run.revealed:
            cls = REGISTRY[r.id]
            if cls.right is not None:
                seen.setdefault(cls.right, cls)
        return list(seen.values())

    def handle(self, contest: Contest, seat: int, action: Action) -> None:
        """A `usar_poder` move: the answer to a reaction, a right, or a charge."""
        if self.reactions:
            reaction = self.reactions.pop(0)
            mod = reaction.data["by"]
            mod.react(contest, seat, action, self, reaction)
            return
        right = next((cls for cls in self._rights() if cls.right == action.power), None)
        if right is not None:
            self._used.add((seat, len(contest.results)))
            right.exercise(contest, seat, action, self)
            return
        self.use(contest, seat, action)

    def ask(self, reaction: Reaction) -> None:
        """Stop the mano for `reaction.seat`'s choice; `reaction.data["by"]` will get it."""
        self.reactions.append(reaction)

    def use(self, contest: Contest, seat: int, action: Action) -> None:
        charges = self.run.charges[team_of(seat)]
        charge = next(m for m in charges if m.id == action.power and not m.passive)
        charges.remove(charge)
        self._used.add((seat, len(contest.results)))
        self.uses.append(PowerUse(charge.id, seat, action.target))
        target = action.target
        if target is not None and team_of(target) != team_of(seat):
            shield = next((m for m in self.run.charges[team_of(target)] if m.shields), None)
            if shield is not None:
                # The target's team may stop it (Escudo): the power waits for their answer.
                shield.offer(contest, target, seat, action, charge, self)
                return
        charge.use(contest, seat, action, self)

    def start_contest(self, contest: Contest) -> None:
        if self.started:
            return
        self.started = True
        for m in sorted(self.hooks, key=lambda m: m.order):
            m.on_contest(contest, self)

    def after_ronda(self, contest: Contest, winner: int | None) -> None:
        held = [m for t in (0, 1) for m in self.run.charges[t]]
        for m in [*self.run.rules(), *self.effects, *held]:
            m.after_ronda(contest, winner, self)

    def mark(self, seat: int, card: Card, what: str) -> None:
        """Show `seat` that this card of theirs was touched by a power (the UI highlights it)."""
        self.marks.setdefault(seat, {})[card] = what

    def after_action(self, contest: Contest, seat: int, action: Action) -> None:
        from app.truco.hand import ActionKind

        if action.kind == ActionKind.TRUCO and self.truco_starter is None:
            self.truco_starter = team_of(seat)
        if action.kind == ActionKind.PLAY and action.card is not None:
            face = self.fakes.get(seat, {}).pop(action.card, None)
            if face is not None:
                self.trucha_reveals.append((seat, action.card, face))

    # --- cards: what the powers move ------------------------------------------------------

    def draw(self, wanted=None) -> Card | None:
        """The top undealt card, or a random undealt one that `wanted(card)` accepts."""
        if wanted is None:
            return self.deck.pop() if self.deck else None
        fits = [c for c in self.deck if wanted(c)]
        if not fits:
            return None
        card = self.rng.choice(fits)
        self.deck.remove(card)
        return card

    def moved(self, from_seat: int, card: Card, to_seat: int, hand: Sequence[Card]) -> None:
        """A card changed hands: its fake face (if any) goes with it, unless it would clash."""
        face = self.fakes.get(from_seat, {}).pop(card, None)
        self.received(to_seat, card)
        if face is not None and face not in hand and face not in self.fakes.get(to_seat, {}):
            self.fakes.setdefault(to_seat, {})[card] = face

    def received(self, seat: int, card: Card) -> None:
        """A real card entered `seat`'s hand: a fake face showing that card is dropped."""
        mine = self.fakes.get(seat, {})
        for real, face in list(mine.items()):
            if face == card:
                del mine[real]

    def discarded(self, seat: int, card: Card) -> None:
        self.fakes.get(seat, {}).pop(card, None)
        self.marks.get(seat, {}).pop(card, None)
        self.falsas.pop(card, None)
        self.hidden.pop(card, None)

    def envido_face(self, card: Card) -> Card:
        """The card the envido counts: a carta falsa's face until a challenge turns it over."""
        falsa = self.falsas.get(card)
        return falsa.face if falsa is not None and card not in self.exposed else card

    # --- what each seat sees --------------------------------------------------------------

    def is_hidden_from(self, viewer: int | None, card: Card) -> bool:
        """A carta oculta on the table, not its owner's: face down until its ronda closes."""
        owner = self.hidden.get(card)
        return owner is not None and owner != viewer

    def shown(self, viewer: int | None, owner: int, card: Card) -> Card:
        """A played card as `viewer` sees it: a carta falsa fuerte shows its face to others."""
        falsa = self.falsas.get(card)
        if falsa is None or not falsa.strong or card in self.exposed or viewer == owner:
            return card
        return falsa.face

    def face(self, seat: int, card: Card) -> Card:
        return self.fakes.get(seat, {}).get(card, card)

    def real(self, seat: int, card: Card) -> Card:
        for real, face in self.fakes.get(seat, {}).items():
            if face == card:
                return real
        return card

    def fake_face_for(self, hand: Sequence[Card], taken: Sequence[Card]) -> Card:
        """A face for a carta trucha: any card not in its holder's hand nor already a face."""
        options = [c for c in new_deck() if c not in hand and c not in taken]
        return self.rng.choice(options)
