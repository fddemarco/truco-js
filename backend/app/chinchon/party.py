"""Modo Fiesta for chinchón (docs/party-mode.md §11): its modifiers, as hooks on a hand (what
cuts, what a cut is worth, the pozo, the mazo, the count) and on the scores, and the run that
reveals them (the shared core in `app.party.core`: the draft by power budget, one reveal every
two hands at the next deal, the sorteo that favours the player with the most points).

A modifier is one class registered with `@register`: its metadata and the hooks it changes.
Every hook has a neutral default.
"""

from __future__ import annotations

import random
from typing import TYPE_CHECKING, ClassVar

from app.party.core import (
    Grant,
    Kind,
    PartySetup,
    Reveal,
    Schedule,
    Scope,
    draft,
    rarity_of,
    sorteo,
)

if TYPE_CHECKING:
    from app.chinchon.game import Config, Partida

SCORE_INSTANTS = frozenset({"al_reves", "borron"})  # at most one a run
MAX_STAGES = 3  # the catalogue is small: five reveals hold up to three stages
REVEAL_HANDS = 2  # a reveal every two hands played
POINTS_UNIT = 5  # chinchón points per truco point in the sorteo's gap
MAX_SWING = 15  # Al revés moves no score more than this
BORRON = 10


class ChinchonModifier:
    id: ClassVar[str]
    scope: ClassVar[Scope]
    kind: ClassVar[Kind]
    power: ClassVar[int]  # 1-5 (party-mode §2.1)
    grant: ClassVar[Grant]
    family: ClassVar[str | None] = None
    hands: ClassVar[int | None] = None  # a stage that lasts this many hands

    def __init__(self, seat: int | None = None) -> None:
        self.seat = seat  # who received it (None: the whole table)

    def __repr__(self) -> str:
        return f"{type(self).__name__}(seat={self.seat})"

    @property
    def side(self) -> int | None:
        return self.seat

    @classmethod
    def rarity(cls) -> str:
        return rarity_of(cls.power)

    @classmethod
    def available(cls, config: Config) -> bool:
        return True

    def on_reveal(self, partida: Partida) -> None:
        """An instant's effect on the scores, before the deal."""

    def max_cut(self, points: int) -> int:
        """The loose points a cut allows (C6.1)."""
        return points

    def clean_cut(self, points: int) -> int:
        """What a cut with nothing loose scores (C7.2)."""
        return points

    def pozo_open(self) -> bool:
        """Whether the pozo's top card may be taken (C4.1)."""
        return True

    def rebuild(self) -> bool:
        """Whether the pozo becomes the mazo when it runs out (C7.4)."""
        return True

    def points(self, seat: int, points: int) -> int:
        """A seat's count of the hand (C7)."""
        return points

    def rejoin(self, seat: int) -> bool:
        """Whether `seat`, past the limit, comes back as with the reenganche (C8.2)."""
        return False


REGISTRY: dict[str, type[ChinchonModifier]] = {}


def register(cls: type[ChinchonModifier]) -> type[ChinchonModifier]:
    if cls.id in REGISTRY:
        raise ValueError(f"modifier {cls.id!r} registered twice")
    if not 1 <= cls.power <= 5:
        raise ValueError(f"{cls.id}: power must be 1-5")
    REGISTRY[cls.id] = cls
    return cls


# --- the catalogue (§11.3) ---------------------------------------------------------------


@register
class CorteLibre(ChinchonModifier):
    """You may cut with up to ten loose points."""

    id = "corte_libre"
    scope, kind, power, grant = Scope.MESA, Kind.ETAPA, 3, Grant.MESA

    def max_cut(self, points: int) -> int:
        return max(points, 10)


@register
class MenosVeinte(ChinchonModifier):
    """A cut with nothing loose scores -20."""

    id = "menos_veinte"
    scope, kind, power, grant = Scope.MESA, Kind.ETAPA, 2, Grant.MESA

    def clean_cut(self, points: int) -> int:
        return min(points, -20)


@register
class PozoCerrado(ChinchonModifier):
    """For one hand, nobody takes from the pozo: every card comes from the mazo."""

    id = "pozo_cerrado"
    scope, kind, power, grant = Scope.MESA, Kind.ETAPA, 2, Grant.MESA
    hands = 1

    def pozo_open(self) -> bool:
        return False


@register
class MazoCorto(ChinchonModifier):
    """The pozo never becomes the mazo: the hand ends when the mazo first runs out."""

    id = "mazo_corto"
    scope, kind, power, grant = Scope.MESA, Kind.ETAPA, 1, Grant.MESA

    def rebuild(self) -> bool:
        return False


@register
class DobleONada(ChinchonModifier):
    """The next hand's points count double (a menos diez too)."""

    id = "doble_o_nada"
    scope, kind, power, grant = Scope.MESA, Kind.ETAPA, 3, Grant.MESA
    hands = 1

    def points(self, seat: int, points: int) -> int:
        return 2 * points


@register
class Borron(ChinchonModifier):
    """This player's score drops by ten (never below 0)."""

    id = "borron"
    scope, kind, power, grant = Scope.JUGADOR, Kind.INSTANTANEO, 3, Grant.SORTEO

    def on_reveal(self, partida: Partida) -> None:
        if self.seat is not None:
            partida.scores[self.seat] = max(0, partida.scores[self.seat] - BORRON)


@register
class AlReves(ChinchonModifier):
    """The players with the most and the fewest points (of those still in) swap scores, no
    score moving more than fifteen."""

    id = "al_reves"
    scope, kind, power, grant = Scope.MESA, Kind.INSTANTANEO, 4, Grant.MESA

    def on_reveal(self, partida: Partida) -> None:
        seats = partida.seats_in
        scores = partida.scores
        high = max(seats, key=lambda s: scores[s])
        low = min(seats, key=lambda s: scores[s])
        move = min(MAX_SWING, scores[high] - scores[low])
        scores[high] -= move
        scores[low] += move


@register
class SegundaVida(ChinchonModifier):
    """Once, when this player passes the limit, they come back with the highest score of
    those still in, as with the reenganche."""

    id = "segunda_vida"
    scope, kind, power, grant = Scope.JUGADOR, Kind.PERMANENTE, 3, Grant.SORTEO

    def rejoin(self, seat: int) -> bool:
        return seat == self.seat


# --- the run -----------------------------------------------------------------------------


class ChinchonParty:
    """A run: the hidden deck, its reveals, the stage and the permanents in play."""

    def __init__(self, setup: PartySetup, config: Config) -> None:
        self.setup = setup
        self.rng = random.Random(setup.seed)
        allowed = set(setup.modifiers) if setup.modifiers is not None else None
        options = [
            m
            for m in REGISTRY.values()
            if m.available(config) and (allowed is None or m.id in allowed)
        ]
        self.schedule = Schedule(
            draft(self.rng, options, setup.intensity, SCORE_INSTANTS, MAX_STAGES), REVEAL_HANDS
        )
        self.stage: ChinchonModifier | None = None
        self.stage_left: int | None = None
        self.permanents: list[ChinchonModifier] = []
        self.ledger = [0] * config.players

    @property
    def revealed(self) -> list[Reveal]:
        return self.schedule.revealed

    def rules(self) -> list[ChinchonModifier]:
        """What changes the hands now: the stage and the permanents."""
        return [*([self.stage] if self.stage else []), *self.permanents]

    def before_deal(self, partida: Partida) -> list[Reveal]:
        """Reveal what the hands played reached (§11.1): grants, instants, the new stage."""
        played = len(partida.history)
        out = []
        for mod_id in self.schedule.due(played):
            mod = REGISTRY[mod_id]
            seat = None
            if mod.grant == Grant.SORTEO:
                seats = partida.seats_in
                # Points are bad in chinchón: the standing is minus the score.
                pick = sorteo(
                    self.rng,
                    [-partida.scores[s] for s in seats],
                    [self.ledger[s] for s in seats],
                    POINTS_UNIT,
                )
                seat = seats[pick]
            reveal = Reveal(mod_id, seat, played)
            self.schedule.revealed.append(reveal)
            out.append(reveal)
            if seat is not None:
                self.ledger[seat] += mod.power
            instance = mod(seat)
            if mod.kind == Kind.INSTANTANEO:
                instance.on_reveal(partida)
            elif mod.kind == Kind.ETAPA:
                self.stage, self.stage_left = instance, mod.hands
            else:
                self.permanents.append(instance)
        return out

    def after_hand(self) -> None:
        if self.stage_left is not None:
            self.stage_left -= 1
            if self.stage_left <= 0:
                self.stage, self.stage_left = None, None
