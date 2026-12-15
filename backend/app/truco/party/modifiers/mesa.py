"""Mesa: modifiers for the whole table (party-mode §3.3)."""

from __future__ import annotations

from collections.abc import Sequence
from typing import TYPE_CHECKING

from app.truco.cards import Card
from app.truco.envido import EnvidoCall
from app.truco.hand import ActionKind
from app.truco.party.base import Grant, Kind, Modifier, Scope, TrucoOutcome, register

if TYPE_CHECKING:
    from app.truco.hand import Action, Contest
    from app.truco.match import Match
    from app.truco.party.mano import ManoParty

TRUCHA_CHANCE = 0.10
AL_REVES_CAP = 5
ROBIN_HOOD = 3
TOP = 14  # Anexo A's highest rank (the ancho de espadas)


class _Table(Modifier):
    scope = Scope.MESA
    grant = Grant.MESA


def _falta(calls: Sequence[EnvidoCall], accepted: bool) -> bool:
    """A querido falta envido: never multiplied (it is already what the leader lacks, B.3)."""
    return accepted and bool(calls) and calls[-1] == EnvidoCall.FALTA_ENVIDO


def _shift(match: Match, cap: int) -> None:
    """The leader gives the trailing team up to `cap` points; the combined score stays."""
    score = match.score
    if score[0] == score[1]:
        return
    leader = 0 if score[0] > score[1] else 1
    gap = score[leader] - score[1 - leader]
    amount = min(gap, cap)
    score[leader] -= amount
    score[1 - leader] += amount


@register
class CartaTrucha(_Table):
    """From the next deal on, each dealt card may be trucha (10%): its holder sees a fake face
    until it is played."""

    id = "carta_trucha"
    kind = Kind.PERMANENTE
    power = 2
    order = 20  # after the hooks that change cards

    def on_deal(self, mano: ManoParty) -> None:
        for seat in mano.order:
            hand = mano.hands[seat]
            faces: list[Card] = []
            for card in hand:
                if mano.rng.random() < TRUCHA_CHANCE:
                    face = mano.fake_face_for(hand, faces)
                    faces.append(face)
                    mano.fakes.setdefault(seat, {})[card] = face


@register
class AlReves(_Table):
    """The scores swap, but no score moves more than 5 points."""

    id = "al_reves"
    kind = Kind.INSTANTANEO
    power = 4

    def on_reveal(self, match: Match) -> None:
        score = match.score
        if score[0] == score[1]:
            return
        gap = abs(score[0] - score[1])
        _shift(match, min(gap, AL_REVES_CAP))


@register
class RobinHood(_Table):
    """The leading team gives up to 3 points to the trailing one (at most down to a tie)."""

    id = "robin_hood"
    kind = Kind.INSTANTANEO
    power = 2

    def on_reveal(self, match: Match) -> None:
        gap = abs(match.score[0] - match.score[1])
        _shift(match, min(ROBIN_HOOD, gap // 2))


@register
class DobleONada(_Table):
    """The next mano's points count double, except a querido falta envido."""

    id = "doble_o_nada"
    kind = Kind.ETAPA
    manos = 1
    power = 3
    order = 10

    def envido_points(self, points: int, calls: Sequence[EnvidoCall], accepted: bool) -> int:
        return points if _falta(calls, accepted) else points * 2

    def truco_points(self, points: int, outcome: TrucoOutcome, mano: ManoParty) -> int:
        return points * 2


@register
class EnvidoPicante(_Table):
    """Envido and real envido are worth double (falta envido unchanged)."""

    id = "envido_picante"
    kind = Kind.ETAPA
    power = 2
    order = 10

    def envido_points(self, points: int, calls: Sequence[EnvidoCall], accepted: bool) -> int:
        return points if _falta(calls, accepted) else points * 2


@register
class TrucoCaro(_Table):
    """Every truco level querido is worth one more: truco 3, retruco 4, vale cuatro 5."""

    id = "truco_caro"
    kind = Kind.ETAPA
    power = 2

    def truco_points(self, points: int, outcome: TrucoOutcome, mano: ManoParty) -> int:
        return points + 1 if outcome.accepted >= 1 else points


@register
class JerarquiaAlReves(_Table):
    """Anexo A upside down: the 4s are the best cards, the ancho de espadas the worst."""

    id = "jerarquia_al_reves"
    kind = Kind.ETAPA
    power = 3

    def rank(self, card: Card, rank: int) -> int:
        return TOP + 1 - rank


@register
class MuerteSubita(_Table):
    """Each mano is a single ronda; a parda goes to the mano (7)."""

    id = "muerte_subita"
    kind = Kind.ETAPA
    power = 2

    def hand_winner(self, results: Sequence[int | None], mano_team: int) -> int | None | bool:
        if not results:
            return False
        return results[0] if results[0] is not None else mano_team


@register
class BocaArriba(_Table):
    """After each deal, every player's lowest truco card is shown to the whole table."""

    id = "boca_arriba"
    kind = Kind.ETAPA
    power = 2
    order = 30  # after every hook that changes cards

    def on_deal(self, mano: ManoParty) -> None:
        for seat in mano.order:
            mano.face_up[seat] = min(mano.hands[seat], key=mano.rank)


@register
class Silencio(_Table):
    """No señas."""

    id = "silencio"
    kind = Kind.ETAPA
    power = 1
    partners_only = True

    def allows(self, contest: Contest, seat: int, action: Action) -> bool:
        return action.kind != ActionKind.SENA
