"""Modo Fiesta for escoba (docs/party-mode.md §11): its modifiers, as hooks on a hand's count
and on the score, and the run that reveals them (the shared core in `app.party.core`: the
draft by power budget, one reveal every `target / 3` combined points at the next deal, the
sorteo that favours the team that trails).

A modifier is one class registered with `@register`: its metadata and the hooks it changes
(`on_reveal` for an instant, `count` and `resto` for the hand, `open_hands` for what the table
sees). Every hook has a neutral default.
"""

from __future__ import annotations

import random
from dataclasses import replace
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
    from app.escoba.game import Config, Count, Partida

SCORE_INSTANTS = frozenset({"al_reves", "robin_hood"})  # at most one a run
MAX_STAGES = 3  # the catalogue is small: five reveals hold up to three stages
MAX_SWING = 5  # Al revés moves no score more than this (§4.3)
ROBIN_HOOD = 2


class EscobaModifier:
    id: ClassVar[str]
    scope: ClassVar[Scope]
    kind: ClassVar[Kind]
    power: ClassVar[int]  # 1-5 (party-mode §2.1)
    grant: ClassVar[Grant]
    family: ClassVar[str | None] = None
    hands: ClassVar[int | None] = None  # a stage that lasts this many hands
    open_hands: ClassVar[bool] = False  # while active, every hand is played face up

    def __init__(self, team: int | None = None) -> None:
        self.team = team  # who received it (None: the whole table)

    def __repr__(self) -> str:
        return f"{type(self).__name__}(team={self.team})"

    @property
    def side(self) -> int | None:
        return self.team

    @classmethod
    def rarity(cls) -> str:
        return rarity_of(cls.power)

    @classmethod
    def available(cls, config: Config) -> bool:
        return True

    def on_reveal(self, partida: Partida) -> None:
        """An instant's effect on the score, before the deal."""

    def count(self, team: int, c: Count) -> Count:
        """A team's count of the hand (E8)."""
        return c

    def resto(self, team: int) -> int:
        """The team that gets the cards left on the table at the end (E7.2)."""
        return team


REGISTRY: dict[str, type[EscobaModifier]] = {}


def register(cls: type[EscobaModifier]) -> type[EscobaModifier]:
    if cls.id in REGISTRY:
        raise ValueError(f"modifier {cls.id!r} registered twice")
    if not 1 <= cls.power <= 5:
        raise ValueError(f"{cls.id}: power must be 1-5")
    REGISTRY[cls.id] = cls
    return cls


def _below_target(partida: Partida, points: int) -> int:
    """A score a modifier gives: never the target, which only the count reaches (§11.2)."""
    return max(0, min(points, partida.config.target - 1))


# --- the catalogue (§11.2) ---------------------------------------------------------------


@register
class EscobaDoble(EscobaModifier):
    """Every escoba is worth two points."""

    id = "escoba_doble"
    scope, kind, power, grant = Scope.MESA, Kind.ETAPA, 2, Grant.MESA

    def count(self, team: int, c: Count) -> Count:
        return replace(c, escobas=2 * c.escobas)


@register
class FiebreDeOro(EscobaModifier):
    """The oros and the siete de oro are worth two points each."""

    id = "fiebre_de_oro"
    scope, kind, power, grant = Scope.MESA, Kind.ETAPA, 2, Grant.MESA

    def count(self, team: int, c: Count) -> Count:
        return replace(c, oros=2 * c.oros, siete=2 * c.siete)


@register
class DobleONada(EscobaModifier):
    """The next hand's points count double."""

    id = "doble_o_nada"
    scope, kind, power, grant = Scope.MESA, Kind.ETAPA, 3, Grant.MESA
    hands = 1

    def count(self, team: int, c: Count) -> Count:
        return replace(
            c,
            cartas=2 * c.cartas,
            oros=2 * c.oros,
            siete=2 * c.siete,
            setenta=2 * c.setenta,
            escobas=2 * c.escobas,
        )


@register
class ALaVista(EscobaModifier):
    """Every hand is played face up: everyone sees everyone's cards."""

    id = "a_la_vista"
    scope, kind, power, grant = Scope.MESA, Kind.ETAPA, 2, Grant.MESA
    open_hands = True


@register
class RestoMio(EscobaModifier):
    """The cards left on the table at the end of every hand go to this team, whoever lifted
    last."""

    id = "resto_mio"
    scope, kind, power, grant = Scope.EQUIPO, Kind.PERMANENTE, 2, Grant.SORTEO

    def resto(self, team: int) -> int:
        return self.team if self.team is not None else team


@register
class Propina(EscobaModifier):
    """This team scores one point (never the winning one)."""

    id = "propina"
    scope, kind, power, grant = Scope.EQUIPO, Kind.INSTANTANEO, 1, Grant.SORTEO

    def on_reveal(self, partida: Partida) -> None:
        if self.team is not None:
            partida.score[self.team] = _below_target(partida, partida.score[self.team] + 1)


@register
class AlReves(EscobaModifier):
    """The leading and the last team swap scores, no score moving more than five points."""

    id = "al_reves"
    scope, kind, power, grant = Scope.MESA, Kind.INSTANTANEO, 4, Grant.MESA

    def on_reveal(self, partida: Partida) -> None:
        score = partida.score
        first = max(range(len(score)), key=lambda t: score[t])
        last = min(range(len(score)), key=lambda t: score[t])
        move = min(MAX_SWING, score[first] - score[last])
        score[first] -= move
        score[last] = _below_target(partida, score[last] + move)


@register
class RobinHood(EscobaModifier):
    """The leading team gives two points to the last one (never past its own score)."""

    id = "robin_hood"
    scope, kind, power, grant = Scope.MESA, Kind.INSTANTANEO, 2, Grant.MESA

    def on_reveal(self, partida: Partida) -> None:
        score = partida.score
        first = max(range(len(score)), key=lambda t: score[t])
        last = min(range(len(score)), key=lambda t: score[t])
        move = min(ROBIN_HOOD, (score[first] - score[last]) // 2)
        score[first] -= move
        score[last] += move


# --- the run -----------------------------------------------------------------------------


def reveal_step(target: int) -> int:
    """Combined points between reveals: a third of the target (5, 7 or 10)."""
    return max(1, round(target / 3))


class EscobaParty:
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
            draft(self.rng, options, setup.intensity, SCORE_INSTANTS, MAX_STAGES),
            reveal_step(config.target),
        )
        self.stage: EscobaModifier | None = None
        self.stage_left: int | None = None
        self.permanents: list[EscobaModifier] = []
        self.ledger = [0] * config.teams

    @property
    def revealed(self) -> list[Reveal]:
        return self.schedule.revealed

    def rules(self) -> list[EscobaModifier]:
        """What changes the hands now: the stage and the permanents."""
        return [*([self.stage] if self.stage else []), *self.permanents]

    def before_deal(self, partida: Partida) -> list[Reveal]:
        """Reveal what the combined score reached (§1.1): grants, instants, the new stage."""
        out = []
        for mod_id in self.schedule.due(sum(partida.score)):
            mod = REGISTRY[mod_id]
            team = (
                sorteo(self.rng, partida.score, self.ledger) if mod.grant == Grant.SORTEO else None
            )
            reveal = Reveal(mod_id, team, sum(partida.score))
            self.schedule.revealed.append(reveal)
            out.append(reveal)
            if team is not None:
                self.ledger[team] += mod.power
            instance = mod(team)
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
