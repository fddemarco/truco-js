"""Equipo: modifiers for the whole team (party-mode §3.2)."""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.truco.party.base import Grant, Kind, Modifier, Reaction, Scope, TrucoOutcome, register
from app.truco.party.mano import PowerUse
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


PASAR = "pasar"  # the answer that declines a reaction


@register
class Rebobinar(_TeamCharge):
    """Right after the team loses a ronda that doesn't decide the mano, take it back: its cards
    return to their hands and it is played again (cantos and envido stand). Offered then."""

    id = "rebobinar"
    power = 3
    passive = True  # used from its reaction, not as a move of its own

    def after_ronda(self, contest: Contest, winner: int | None, mano: ManoParty) -> None:
        if winner is None or winner == self.team or contest.finished:
            return
        if any(r.power == self.id for r in mano.reactions):
            return  # one offer a ronda
        seat = next(
            (s for s in contest.seats if team_of(s) == self.team and s in contest.active), None
        )
        if seat is None:
            return
        options = [power(self.id), power(PASAR)]
        mano.ask(Reaction(seat, self.id, options, {"by": self}))

    def react(self, contest, seat, action, mano, reaction) -> None:
        assert self.team is not None
        held = mano.run.charges[self.team]
        if action.power != self.id or self not in held:
            return
        held.remove(self)
        mano.uses.append(PowerUse(self.id, seat))
        contest.undo_last_ronda()


@register
class PaseEntreSocios(_TeamCharge):
    """Two teammates swap one card each: you pick yours and the partner, who picks theirs."""

    id = "pase_entre_socios"
    power = 2
    partners_only = True

    def uses(self, contest: Contest, seat: int, mano: ManoParty) -> list[Action]:
        mates = [
            s
            for s in contest.seats
            if s != seat
            and team_of(s) == team_of(seat)
            and s in contest.active
            and contest.hands[s]
        ]
        return [power(self.id, card=c, target=m) for c in contest.hands[seat] for m in mates]

    def use(self, contest: Contest, seat: int, action: Action, mano: ManoParty) -> None:
        assert action.target is not None
        mate = action.target
        options = [power(self.id, card=c) for c in contest.hands[mate]]
        data = {"by": self, "from": seat, "card": action.card}
        mano.ask(Reaction(mate, self.id, options, data))

    def react(self, contest, seat, action, mano, reaction) -> None:
        giver, given = reaction.data["from"], reaction.data["card"]
        back = action.card
        assert given is not None and back is not None  # both picked a card to pass
        contest.replace_card(giver, given, back)
        contest.replace_card(seat, back, given)
        mano.moved(giver, given, seat, contest.hands[seat])
        mano.moved(seat, back, giver, contest.hands[giver])
        mano.mark(giver, back, "pase")
        mano.mark(seat, given, "pase")


@register
class Escudo(_TeamCharge):
    """Stop one rival power aimed at the team; offered when one is used. No longer drawn: with
    one modifier in play at a time, no rival power is ever there to stop."""

    id = "escudo"
    drawn = False
    power = 2
    passive = True
    shields = True

    def offer(self, contest, target, seat, action, charge, mano) -> None:
        options = [power(self.id), power(PASAR)]
        data = {"by": self, "seat": seat, "action": action, "charge": charge}
        mano.ask(Reaction(target, self.id, options, data))

    def react(self, contest, seat, action, mano, reaction) -> None:
        if action.power == self.id:
            assert self.team is not None
            mano.run.charges[self.team].remove(self)
            mano.uses.append(PowerUse(self.id, seat, reaction.data["seat"]))
            return
        charge = reaction.data["charge"]
        charge.use(contest, reaction.data["seat"], reaction.data["action"], mano)
