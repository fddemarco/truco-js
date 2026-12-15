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
from app.truco.party.base import Modifier, TrucoOutcome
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

    # --- the active rules -----------------------------------------------------------------

    def rules(self) -> list[Modifier]:
        held = [m for t in (0, 1) for m in self.run.charges[t] if m.passive]
        return sorted([*self.run.rules(), *self.effects, *held], key=lambda m: m.order)

    def rank(self, card: Card) -> int:
        value = card.rank
        for m in self.rules():
            value = m.rank(card, value)
        return value

    def tanto(self, seat: int, cards: Sequence[Card]) -> int:
        value = tanto(cards)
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
        """Strict: on your own turn, while playing (not while a canto waits), once a ronda."""
        from app.truco.hand import Phase

        return (
            not contest.config.interactive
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
        return moves

    def use(self, contest: Contest, seat: int, action: Action) -> None:
        charges = self.run.charges[team_of(seat)]
        charge = next(m for m in charges if m.id == action.power and not m.passive)
        charges.remove(charge)
        self._used.add((seat, len(contest.results)))
        self.uses.append(PowerUse(charge.id, seat, action.target))
        charge.use(contest, seat, action, self)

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

    # --- what each seat sees --------------------------------------------------------------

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
