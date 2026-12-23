"""Mesa: modifiers for the whole table (party-mode §3.3)."""

from __future__ import annotations

from collections.abc import Sequence
from typing import TYPE_CHECKING

from app.truco.cards import Card
from app.truco.envido import EnvidoCall
from app.truco.hand import ENVIDO_ACTIONS, ActionKind
from app.truco.party.base import Grant, Kind, Modifier, Reaction, Scope, TrucoOutcome, register
from app.truco.party.mano import Flor as FlorResult
from app.truco.party.modifiers.common import power
from app.truco.table import right_of, team_of

if TYPE_CHECKING:
    from app.truco.config import GameConfig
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
    """While in play, each dealt card may be trucha (10%): its holder sees a fake face until it
    is played."""

    id = "carta_trucha"
    kind = Kind.ETAPA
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
    manos = 1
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
    manos = 1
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


FLOR_POINTS = 3
MEGA_FLOR_POINTS = 6


def flor_value(cards: Sequence[Card]) -> int | None:
    """Three or more cards of one suit: 20 + the three best envido values of it (else None)."""
    best = None
    for suit in {c.suit for c in cards}:
        same = sorted((c.envido_value for c in cards if c.suit == suit), reverse=True)
        if len(same) >= 3:
            value = 20 + sum(same[:3])
            best = value if best is None else max(best, value)
    return best


@register
class Flor(_Table):
    """Flor is in play (not in the reglamento, 1.6): three of a suit scores 3 at the deal and
    cancels the envido; the best flor wins, the one closest to mano on a tie. Mega flor: every
    player of a team has one, worth 6."""

    id = "flor"
    kind = Kind.ETAPA
    power = 2
    order = 25  # after the hooks that change the deal

    def on_contest(self, contest: Contest, mano: ManoParty) -> None:
        values = {s: v for s in mano.order if (v := flor_value(mano.hands[s])) is not None}
        if not values:
            return
        best = max(values, key=lambda s: (values[s], -mano.order.index(s)))
        team = team_of(best)
        mates = [s for s in mano.order if team_of(s) == team]
        mega = len(mates) > 1 and all(s in values for s in mates)
        points = MEGA_FLOR_POINTS if mega else FLOR_POINTS
        mano.flor = FlorResult(values, team, points, mega)
        contest.award(team, points)

    def allows(self, contest: Contest, seat: int, action: Action) -> bool:
        party = contest.party
        flor = party is not None and party.flor is not None
        return not (flor and action.kind in ENVIDO_ACTIONS)


@register
class CuatroCartas(_Table):
    """Four cards are dealt; three rondas are played, so one stays in the hand."""

    id = "cuatro_cartas"
    kind = Kind.ETAPA
    power = 2
    order = -10  # before every hook that looks at the hands

    def on_deal(self, mano: ManoParty) -> None:
        for seat in mano.order:
            card = mano.draw()
            if card is not None:
                mano.hands[seat].append(card)


@register
class Pasala(_Table):
    """At the next deal, before anyone acts, everyone passes one card of their choice to the
    player on their right. Not where pica-pica manos alternate (15.1): two or three
    duelos would each pass their own cards."""

    id = "pasala"
    kind = Kind.INSTANTANEO
    manos = 1
    power = 2

    @classmethod
    def available(cls, config: GameConfig) -> bool:
        return not config.mixed

    def on_contest(self, contest: Contest, mano: ManoParty) -> None:
        for seat in contest.seats:
            options = [power(self.id, card=c) for c in contest.hands[seat]]
            mano.ask(Reaction(seat, self.id, options, {"by": self}))

    def react(self, contest, seat, action, mano, reaction) -> None:
        assert action.card is not None  # Pasala's options are cards
        mano.passes[seat] = action.card
        if any(r.power == self.id for r in mano.reactions):
            return
        players = len(contest.seats)
        given = dict(mano.passes)
        received = {right_of(s, players): card for s, card in given.items()}
        for s in contest.seats:
            contest.replace_card(s, given[s], received[s])
        for s in contest.seats:
            mano.moved(s, given[s], right_of(s, players), contest.hands[right_of(s, players)])
            mano.mark(right_of(s, players), given[s], "pasala")
