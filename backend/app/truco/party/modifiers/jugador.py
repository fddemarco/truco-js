"""Jugador: modifiers that act on one player's hand or aim at one rival (party-mode §3.1)."""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.truco.cards import NUMBERS, Card, Suit, new_deck
from app.truco.envido import said_in_order
from app.truco.hand import ENVIDO_ACTIONS
from app.truco.party.base import Grant, Kind, Modifier, Scope, register
from app.truco.party.mano import Challenge, Falsa
from app.truco.party.modifiers.common import envido_still_open, has_played, power, rivals
from app.truco.rounds import hand_winner, round_winner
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
        mano.mark(seat, taken, "robo")
        mano.mark(action.target, action.card, "robo")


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
        mano.mark(seat, new, "cambio")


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
        mano.mark(seat, new, "comodin")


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
        mano.mark(seat, new, "comodin")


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
            mano.mark(target, new, "barajar")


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
        mano.mark(action.target, card, "espia")  # its owner sees which card was seen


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
    manos = 1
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
            mano.mark(seat, new, "ancho")


@register
class CartaOculta(_Charge):
    """Mark one of your cards: it is played face down and turned up when its ronda closes."""

    id = "carta_oculta"
    power = 1

    def uses(self, contest: Contest, seat: int, mano: ManoParty) -> list[Action]:
        return [power(self.id, card=c) for c in contest.hands[seat] if c not in mano.hidden]

    def use(self, contest: Contest, seat: int, action: Action, mano: ManoParty) -> None:
        assert action.card is not None
        mano.hidden[action.card] = seat
        mano.mark(seat, action.card, "oculta")


FALSA_SANCTION = {False: 1, True: 2}  # débil, fuerte (party-mode §4.6)


class _CartaFalsa(Modifier):
    """Each team gets one: pick one of your cards and the face it shows. Rivals may challenge."""

    scope = Scope.JUGADOR
    kind = Kind.CARGA
    grant = Grant.AMBOS
    secret = True  # the table learns that the team has one in play, not whose card
    family = "carta_falsa"
    right = "desafiar"
    strong: bool = False

    def uses(self, contest: Contest, seat: int, mano: ManoParty) -> list[Action]:
        hand = contest.hands[seat]
        on_table = {c for ronda in contest.rounds for _, c in ronda}
        faces = [c for c in new_deck() if c not in hand and c not in on_table]
        return [
            power(self.id, card=card, number=f.number, suit=f.suit)
            for card in hand
            if card not in mano.falsas
            for f in faces
        ]

    def use(self, contest: Contest, seat: int, action: Action, mano: ManoParty) -> None:
        assert action.card is not None and action.number is not None and action.suit is not None
        face = Card(action.number, action.suit)
        mano.falsas[action.card] = Falsa(seat, face, self.strong)
        mano.mark(seat, action.card, "falsa")

    @classmethod
    def rights(cls, contest: Contest, seat: int, mano: ManoParty) -> list[Action]:
        """¡Es falsa!: once a mano per team, at a rival who said a tanto or played a card."""
        if team_of(seat) in mano.challenged:
            return []
        said = contest.envido is not None and contest.envido.accepted
        return [
            power("desafiar", target=r)
            for r in contest.seats
            if team_of(r) != team_of(seat) and (said or has_played(contest, r))
        ]

    @classmethod
    def exercise(cls, contest: Contest, seat: int, action: Action, mano: ManoParty) -> None:
        assert action.target is not None
        team = team_of(seat)
        mano.challenged.add(team)
        target = action.target
        caught = [c for c, f in mano.falsas.items() if f.seat == target and c not in mano.exposed]
        points = FALSA_SANCTION[cls.strong]
        mano.challenges.append(Challenge(seat, target, bool(caught), points))
        if not caught:
            contest.award(team_of(target), points)
            return
        mano.exposed.update(caught)
        for card in caught:
            mano.mark(target, card, "desenmascarada")
        _rejudge(contest)
        if not contest.finished:
            contest.award(team, points)


def _rejudge(contest: Contest) -> None:
    """A carta falsa was turned over: judge the envido and the rondas again on the real cards."""
    e = contest.envido
    if e is not None and e.accepted and e.winner_seat is not None:
        contenders = [s for s in contest.seats if s in e.tantos]
        said, winner = said_in_order(contenders, {s: contest.tanto_of(s) for s in contenders})
        if team_of(winner) != e.team:
            contest.points[e.team] -= e.points
            e.team, e.winner_seat, e.tantos = team_of(winner), winner, said
            contest.award(e.team, e.points)
    if contest.finished:
        return
    closed = contest.rounds[: len(contest.results)]
    results = [round_winner(r, team_of, contest.rank_of)[0] for r in closed]
    if results != contest.results:
        contest.results = results
        decided = hand_winner(results, team_of(contest.mano))
        if decided is not None:
            contest.finish(decided)


@register
class CartaFalsa(_CartaFalsa):
    """Débil: the face counts only for the envido."""

    id = "carta_falsa"
    power = 2


@register
class CartaFalsaFuerte(_CartaFalsa):
    """Fuerte: the face counts for the envido and the truco, and is what the table sees."""

    id = "carta_falsa_fuerte"
    power = 3
    strong = True
