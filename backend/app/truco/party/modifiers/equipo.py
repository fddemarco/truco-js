"""Equipo: modifiers for the whole team (party-mode §3.2)."""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.truco.party.base import Grant, Kind, Modifier, Scope, TrucoOutcome, register
from app.truco.party.modifiers.common import envido_still_open, power
from app.truco.table import team_of

if TYPE_CHECKING:
    from app.truco.hand import Action, Contest
    from app.truco.party.mano import ManoParty

MAGIC_TANTO = 3


class _TeamCharge(Modifier):
    scope = Scope.EQUIPO
    kind = Kind.CARGA
    grant = Grant.SORTEO


@register
class SeguroDeTruco(_TeamCharge):
    """Once, the team's no quiero to a truco, retruco or vale cuatro costs nothing. Passive: the
    engine spends it on the first such no quiero."""

    id = "seguro_de_truco"
    power = 2
    passive = True

    def truco_points(self, points: int, outcome: TrucoOutcome, mano: ManoParty) -> int:
        if not outcome.rejected or outcome.sung == 0 or outcome.winner == self.team:
            return points
        assert self.team is not None
        held = mano.run.charges[self.team]
        if self in held:
            held.remove(self)
        return 0


@register
class TantoMagico(_TeamCharge):
    """+3 to the team's tantos for this mano's envido; the table is told."""

    id = "tanto_magico"
    power = 2

    def uses(self, contest: Contest, seat: int, mano: ManoParty) -> list[Action]:
        return [power(self.id)] if envido_still_open(contest) else []

    def use(self, contest: Contest, seat: int, action: Action, mano: ManoParty) -> None:
        mano.effects.append(TantoMagico(team=team_of(seat), seat=seat))

    def tanto(self, seat: int, value: int) -> int:
        if self.seat is None or team_of(seat) != self.team:
            return value
        return value + MAGIC_TANTO


@register
class TrucoCargado(_TeamCharge):
    """The truco chain the team starts this mano is worth one more, querido or not."""

    id = "truco_cargado"
    power = 2

    def uses(self, contest: Contest, seat: int, mano: ManoParty) -> list[Action]:
        return [power(self.id)] if contest.truco_level == 0 else []

    def use(self, contest: Contest, seat: int, action: Action, mano: ManoParty) -> None:
        mano.effects.append(TrucoCargado(team=team_of(seat), seat=seat))

    def truco_points(self, points: int, outcome: TrucoOutcome, mano: ManoParty) -> int:
        if self.seat is None or outcome.sung == 0 or outcome.starter != self.team:
            return points
        return points + 1


@register
class SenasClaras(Modifier):
    """Strict: the team's señas always reach its partners and never its rivals."""

    id = "senas_claras"
    scope = Scope.EQUIPO
    kind = Kind.ETAPA
    grant = Grant.SORTEO
    power = 1
    partners_only = True

    def sena_chance(self, seat: int, observer: int, chance: float) -> float:
        if team_of(seat) != self.team:
            return chance
        return 1.0 if team_of(observer) == self.team else 0.0
