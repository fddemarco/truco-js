"""Jugador: modifiers that act on one player's hand or aim at one rival (party-mode §3.1)."""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.truco.cards import NUMBERS, Suit
from app.truco.hand import ENVIDO_ACTIONS
from app.truco.party.base import Grant, Kind, Modifier, Scope, register
from app.truco.party.modifiers.common import envido_still_open, has_played, power, rivals
from app.truco.table import team_of

if TYPE_CHECKING:
    from app.truco.hand import Action, Contest
    from app.truco.party.mano import ManoParty

TOP_RANK = 10  # the 3s (Anexo A): Ancho asegurado deals one card at least this strong


class _Charge(Modifier):
    scope = Scope.JUGADOR
    kind = Kind.CARGA
    grant = Grant.SORTEO


@register
class Robo(_Charge):
    """Swap one of your cards with a random unplayed card of a rival you choose."""

    id = "robo"
    power = 4

    def uses(self, contest: Contest, seat: int, mano: ManoParty) -> list[Action]:
        return [
            power(self.id, card=card, target=rival)
            for card in contest.hands[seat]
            for rival in rivals(contest, seat)
        ]

    def use(self, contest: Contest, seat: int, action: Action, mano: ManoParty) -> None:
        assert action.card is not None and action.target is not None
        taken = mano.rng.choice(contest.hands[action.target])
        contest.replace_card(seat, action.card, taken)
        contest.replace_card(action.target, taken, action.card)
        mano.moved(seat, action.card, action.target, contest.hands[action.target])
        mano.moved(action.target, taken, seat, contest.hands[seat])


@register
class Cambio(_Charge):
    """Discard one of your cards and draw a new one from the undealt deck."""

    id = "cambio"
    power = 2

    def uses(self, contest: Contest, seat: int, mano: ManoParty) -> list[Action]:
        if not mano.deck:
            return []
        return [power(self.id, card=card) for card in contest.hands[seat]]

    def use(self, contest: Contest, seat: int, action: Action, mano: ManoParty) -> None:
        assert action.card is not None
        new = mano.draw()
        assert new is not None
        contest.replace_card(seat, action.card, new)
        mano.discarded(seat, action.card)
        mano.received(seat, new)


@register
class ComodinBlanco(_Charge):
    """One of your cards becomes a card of the suit you choose; the number is drawn."""

    id = "comodin_blanco"
    power = 2

    def uses(self, contest: Contest, seat: int, mano: ManoParty) -> list[Action]:
        suits = [s for s in Suit if any(c.suit == s for c in mano.deck)]
        return [power(self.id, card=card, suit=s) for card in contest.hands[seat] for s in suits]

    def use(self, contest: Contest, seat: int, action: Action, mano: ManoParty) -> None:
        assert action.card is not None
        new = mano.draw(lambda c: c.suit == action.suit)
        assert new is not None
        contest.replace_card(seat, action.card, new)
        mano.discarded(seat, action.card)
        mano.received(seat, new)


@register
class ComodinNegro(_Charge):
    """One of your cards becomes a card of the number you choose; the suit is drawn."""

    id = "comodin_negro"
    power = 3

    def uses(self, contest: Contest, seat: int, mano: ManoParty) -> list[Action]:
        numbers = [n for n in NUMBERS if any(c.number == n for c in mano.deck)]
        return [
            power(self.id, card=card, number=n) for card in contest.hands[seat] for n in numbers
        ]

    def use(self, contest: Contest, seat: int, action: Action, mano: ManoParty) -> None:
        assert action.card is not None
        new = mano.draw(lambda c: c.number == action.number)
        assert new is not None
        contest.replace_card(seat, action.card, new)
        mano.discarded(seat, action.card)
        mano.received(seat, new)


@register
class BarajarDeNuevo(_Charge):
    """A rival who hasn't played yet this mano gets a whole new hand."""

    id = "barajar_de_nuevo"
    power = 3

    def uses(self, contest: Contest, seat: int, mano: ManoParty) -> list[Action]:
        return [
            power(self.id, target=rival)
            for rival in rivals(contest, seat)
            if not has_played(contest, rival) and len(mano.deck) >= len(contest.hands[rival])
        ]

    def use(self, contest: Contest, seat: int, action: Action, mano: ManoParty) -> None:
        assert action.target is not None
        target = action.target
        for old in list(contest.hands[target]):
            new = mano.draw()
            assert new is not None
            contest.replace_card(target, old, new)
            mano.discarded(target, old)
            mano.received(target, new)


@register
class Espia(_Charge):
    """See one random unplayed card of a rival you choose (only you)."""

    id = "espia"
    power = 2

    def uses(self, contest: Contest, seat: int, mano: ManoParty) -> list[Action]:
        return [power(self.id, target=rival) for rival in rivals(contest, seat)]

    def use(self, contest: Contest, seat: int, action: Action, mano: ManoParty) -> None:
        assert action.target is not None
        card = mano.rng.choice(contest.hands[action.target])
        mano.peeks.setdefault(seat, []).append((action.target, card))


@register
class Mudo(_Charge):
    """A rival you choose can't sing envido this mano (they may still answer one)."""

    id = "mudo"
    power = 2

    def uses(self, contest: Contest, seat: int, mano: ManoParty) -> list[Action]:
        if not envido_still_open(contest) or contest.envido_calls:
            return []
        return [power(self.id, target=r) for r in rivals(contest, seat, with_cards=False)]

    def use(self, contest: Contest, seat: int, action: Action, mano: ManoParty) -> None:
        mano.effects.append(Mudo(team=team_of(seat), seat=seat, target=action.target))

    def allows(self, contest: Contest, seat: int, action: Action) -> bool:
        if self.seat is None or seat != self.target:
            return True
        return action.kind not in ENVIDO_ACTIONS or contest.pending_canto() is not None


@register
class AnchoAsegurado(Modifier):
    """At the next deal, the team's player closest to mano gets a card at least as good as a 3."""

    id = "ancho_asegurado"
    scope = Scope.JUGADOR
    kind = Kind.INSTANTANEO
    grant = Grant.SORTEO
    power = 3

    def on_deal(self, mano: ManoParty) -> None:
        seat = next((s for s in mano.order if team_of(s) == self.team), None)
        if seat is None:
            return
        hand = mano.hands[seat]
        if any(c.rank >= TOP_RANK for c in hand):
            return
        new = mano.draw(lambda c: c.rank >= TOP_RANK)
        if new is not None:
            worst = min(hand, key=lambda c: c.rank)
            hand[hand.index(worst)] = new
