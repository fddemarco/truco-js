"""What each viewer sees of a game: the per-seat `GameView`, its steps, and model conversions.

Pure functions of a `GameSession`'s state; the session holds the lock while they run.
"""

from typing import TYPE_CHECKING

from app.games.schemas import (
    ActionModel,
    ActiveModifierView,
    CardModel,
    ChainSetup,
    ChallengeView,
    DealtHandView,
    EnvidoView,
    FlorResultView,
    FlorTableView,
    FlorView,
    GameView,
    InPlayView,
    PartyView,
    PeekView,
    PendingView,
    PlayerSummaryView,
    PlayView,
    PowerUseView,
    ReactionView,
    ResultView,
    RevealView,
    RulesView,
    SeatView,
    SenaSeenView,
    SenaView,
    StatView,
    StepView,
)
from app.games.stats import DealtHand, PlayerSummary, facts, furthest_behind, summaries
from app.truco.cards import Card, Suit
from app.truco.config import RuleMode
from app.truco.flor import FlorState
from app.truco.hand import Action, Contest, PicaPicaHand
from app.truco.party.base import REGISTRY, Modifier
from app.truco.party.mano import ManoParty
from app.truco.party.run import PartyRun
from app.truco.scoring import Scoring
from app.truco.table import across, number_of, seats_across, team_of

if TYPE_CHECKING:
    from app.games.platform import Step
    from app.games.session import GameSession

MAX_EVENTS = 40
SENA_VISIBLE_MS = 6000


def to_card(model: CardModel) -> Card:
    return Card(model.number, Suit(model.suit))


def card_model(card: Card, effect: str | None = None, shown_as: Card | None = None) -> CardModel:
    return CardModel(
        number=card.number,
        suit=str(card.suit),
        effect=effect,
        shown_as=card_model(shown_as) if shown_as is not None else None,
    )


FACE_DOWN = CardModel(number=0, suit="", effect="oculta")


def played_card(party: ManoParty | None, me: int | None, owner: int, card: Card, open_: bool):
    """A card on the table as `me` sees it (Modo Fiesta): a carta oculta stays face down while
    its ronda is open, a carta falsa fuerte shows its face to everyone but its owner."""
    if party is None:
        return card_model(card)
    if open_ and card in party.hidden:
        # Face down for the others; its owner sees it, marked.
        return FACE_DOWN if party.is_hidden_from(me, card) else card_model(card, "oculta")
    falsa = party.falsas.get(card)
    if falsa is not None:
        if card in party.exposed:
            return card_model(card, "desenmascarada")
        if me == owner:
            return card_model(card, "falsa", falsa.face)
    return card_model(party.shown(me, owner, card))


def hand_card(party: ManoParty | None, me: int, card: Card) -> CardModel:
    """A card in the viewer's hand: a trucha by its face, and what powers did to it."""
    if party is None:
        return card_model(card)
    falsa = party.falsas.get(card)
    if falsa is not None and card not in party.exposed:
        return card_model(card, "falsa", falsa.face)
    return card_model(party.face(me, card), party.marks.get(me, {}).get(card))


def to_action(model: ActionModel) -> Action:
    card = to_card(model.card) if model.card else None
    return Action(
        model.kind,
        card=card,
        number=model.number,
        sena=model.sena,
        power=model.power,
        target=model.target,
        suit=Suit(model.suit) if model.suit else None,
    )


def action_model(
    action: Action, party: ManoParty | None = None, seat: int | None = None
) -> ActionModel:
    """A legal move as `seat` sees it: a carta trucha is offered by its face."""
    card = action.card
    if card is not None and party is not None and seat is not None:
        card = party.face(seat, card)
    return ActionModel(
        kind=action.kind,
        card=card_model(card) if card else None,
        number=action.number,
        sena=action.sena,
        power=action.power,
        target=action.target,
        suit=str(action.suit) if action.suit else None,
    )


def mano_party(game: "GameSession") -> ManoParty | None:
    """The Modo Fiesta state of the mano in progress, if any."""
    hand = game.match.hand
    if isinstance(hand, (Contest, PicaPicaHand)):
        return hand.party
    return None


def table_party(game: "GameSession") -> ManoParty | None:
    """The Modo Fiesta state of the mano on the table: the one in progress, or the last one
    until the next deal, like its cards (a carta falsa's face stays on the table, so the table
    still knows one was in play, and the challenges made stay listed)."""
    hand = game.table_hand()
    if isinstance(hand, (Contest, PicaPicaHand)):
        return hand.party
    return None


def _active(m: Modifier) -> ActiveModifierView:
    return ActiveModifierView(id=m.id, team=m.team, seat=m.seat, target=m.target)


def _in_play(run: PartyRun) -> InPlayView | None:
    now = run.in_play
    if now is None:
        return None
    mod = REGISTRY[now.id]
    return InPlayView(
        id=now.id,
        kind=mod.kind.value,
        team=now.team,
        manos=mod.manos,
        manos_left=run.manos_left,
        passive=mod.passive,
    )


def _secret(power: str) -> bool:
    mod = REGISTRY.get(power)
    return mod is not None and mod.secret


def party_view(run: PartyRun, mano: ManoParty | None, me: int | None) -> PartyView:
    view = PartyView(
        intensity=run.setup.intensity,
        slots=len(run.deck),
        revealed=[
            RevealView(
                id=r.id,
                team=r.team,
                at=r.at,
                score=list(r.score) if r.score else None,
                odds=r.odds,
            )
            for r in run.revealed
        ],
        next_at=run.next_at,
        in_play=_in_play(run),
        charges=[[m.id for m in run.charges[t]] for t in (0, 1)],
        tricked=run.in_play is not None and run.in_play.id == "carta_trucha",
    )
    if mano is not None:
        view.effects = [_active(m) for m in mano.effects]
        view.uses = [
            PowerUseView(
                power=u.power,
                seat=None if _secret(u.power) else u.seat,
                team=team_of(u.seat),
                target=u.target,
            )
            for u in mano.uses
        ]
        view.face_up = {s: card_model(c, "boca_arriba") for s, c in mano.face_up.items()}
        if mano.reactions:
            r = mano.reactions[0]
            view.reaction = ReactionView(seat=r.seat, power=r.power)
        if mano.flor is not None:
            f = mano.flor
            view.flor = FlorView(values=dict(f.values), team=f.team, points=f.points, mega=f.mega)
        view.challenges = [
            ChallengeView(seat=c.seat, target=c.target, upheld=c.upheld, points=c.points)
            for c in mano.challenges
        ]
        for f in mano.falsas.values():
            view.falsas[team_of(f.seat)] += 1
        if me is not None:
            view.peeks = [PeekView(seat=s, card=card_model(c)) for s, c in mano.peeks.get(me, [])]
    return view


def dealt_hand(hand: DealtHand) -> DealtHandView:
    return DealtHandView(
        value=hand.value, mano=hand.mano, cards=[card_model(c) for c in hand.cards]
    )


def player_summary(p: PlayerSummary, behind: tuple[int, int]) -> PlayerSummaryView:
    return PlayerSummaryView(
        seat=p.seat,
        strength=p.strength,
        best_hand=dealt_hand(p.best_hand),
        best_tanto=dealt_hand(p.best_tanto),
        rondas=p.rondas,
        envidos=p.envidos,
        truco_cantos=p.truco_cantos,
        envido_cantos=p.envido_cantos,
        bluffs=p.bluffs,
        quieros=p.quieros,
        no_quieros=p.no_quieros,
        mazos=p.mazos,
        good_bluffs=p.good_bluffs,
        senas=p.senas,
        sena_turns=p.sena_turns,
        sena_manos=p.sena_manos,
        behind=behind[team_of(p.seat)],
        feats=list(p.feats),
        points=p.points,
    )


def build_view(game: "GameSession", me: int | None, look: int | None, now: int) -> GameView:
    """The table as it is now for seat `me` (None: a spectator)."""
    m = game.match
    hand = m.hand
    contest = game.contest()
    seats = [seat_view(game, i, contest, now, me) for i in range(len(game.seats))]
    view = GameView(
        id=game.id,
        mode=game.config.mode,
        format=game.config.format,
        version=game.version,
        server_ms=now,
        started=game.started,
        seats=seats,
        team_names=list(game.team_names),
        score=list(m.score),
        target=game.config.scoring.target,
        malas_max=game.config.scoring.malas_max,
        hand_number=len(m.history) + (1 if hand else 0),
        hand_kind=m.hand_kind if game.started else None,
        dealer=m.dealer,
        phase=hand.phase if hand else None,
        to_act=hand.to_act if hand else None,
        can_deal=game.started and hand is None and not game.finished,
        deal_at=game.deal_at,
        result=ResultView(kind=m.result.kind, winner=m.result.winner) if m.result else None,
        events=game.events[-MAX_EVENTS:],
        me=me,
    )
    view.rules = rules_view(game.config.scoring)
    if contest is not None:
        fill_contest(view, contest, live_senas=hand is not None, now=now, me=me)
    if m.party is not None:
        view.party = party_view(m.party, table_party(game), me)
    if game.config.mode == RuleMode.INTERACTIVE and len(game.seats) > 2:
        view.looks = [s.look if s.kind == "human" else None for s in game.seats]
    if m.result is not None:
        view.stats = [
            StatView(
                key=f.key,
                seat=f.seat,
                value=f.value,
                mano=f.mano,
                cards=[card_model(c) for c in f.cards],
            )
            for f in facts(game.stats_log, m.result.winner)
        ]
        behind = furthest_behind(mano.points for mano in m.history)
        view.player_stats = [player_summary(p, behind) for p in summaries(game.stats_log)]
    if me is None:
        # A spectator watches the game as played, with no card information: señas tell
        # partners about their cards (14.4), so a spectator sees none.
        view.senas = []
    else:
        n = len(game.seats)
        if n == 2:
            focus = 1 - me  # one against one: the rival is across
        else:
            focus = look if look is not None and look in seats_across(me, n) else across(me, n)
        view.senas = [s for s in view.senas if s.seat in (me, focus)]
        party = mano_party(game)
        view.my_cards = [hand_card(party, me, c) for c in game.cards_of(me)]
        if game.started and game.ended is None:
            view.actions = [action_model(a, party, me) for a in m.actions_for(me)]
        if contest is not None and me in contest.seats:
            view.my_tanto = contest.seen_tanto(me)
            view.senas_seen = [
                SenaSeenView(seat=s.seat, sena=s.sena, ronda=s.ronda)
                for s in contest.senas_seen(me)
            ]
    return view


def rules_view(scoring: Scoring) -> RulesView:
    return RulesView(
        falta=scoring.falta,
        flor=scoring.flor,
        early_mazo=scoring.early_mazo,
        pica_pica=scoring.pica_pica,
        own_points=[
            ChainSetup(chain=list(chain), quiero=p.quiero, no_quiero=p.no_quiero)
            for chain, p in scoring.chains.items()
        ],
    )


def flor_view(flor: FlorState) -> FlorTableView:
    return FlorTableView(
        sung=list(flor.sung),
        calls=[str(c) for c in flor.calls],
        results=[
            FlorResultView(
                calls=[str(c) for c in r.calls],
                accepted=r.accepted,
                team=r.team,
                points=r.points,
                winner_seat=r.winner_seat,
                value=r.value,
            )
            for r in flor.results
        ],
    )


def steps_for(
    game: "GameSession", me: int | None, since: int | None
) -> tuple[list[StepView], GameView | None]:
    """The steps after `since`, or on arrival the current mano's (`TableGame._steps_since`)."""
    steps, base = game._steps_since(me, since, game.match.hand is not None)  # pyright: ignore[reportPrivateUsage]
    return [step_view(s, me) for s in steps], base


def step_view(step: "Step[GameView]", me: int | None) -> StepView:
    return StepView(index=step.index, seat=step.seat, events=step.events, view=step.views[me])


def fill_contest(
    view: GameView, contest: Contest, live_senas: bool, now: int, me: int | None = None
) -> None:
    view.mano = contest.mano
    view.pie = contest.seats[-1]
    if contest.pica_pica:
        view.duel = list(contest.seats)
    closed = len(contest.results)
    view.rounds = [
        [PlayView(seat=s, card=played_card(contest.party, me, s, c, i >= closed)) for s, c in ronda]
        for i, ronda in enumerate(contest.rounds)
    ]
    view.results = list(contest.results)
    view.pending = [
        PendingView(family=p.family, chanter=p.chanter, in_turn=p.in_turn, irregular=p.irregular)
        for p in contest.pending
    ]
    if contest.flor is not None:
        view.flor = flor_view(contest.flor)
        if contest.flor.chanter is not None:
            # Last: the flor is answered before any other canto.
            view.pending.append(
                PendingView(
                    family="flor", chanter=contest.flor.chanter, in_turn=True, irregular=False
                )
            )
    view.envido_calls = [str(c) for c in contest.envido_calls]
    view.truco_level = contest.truco_level
    view.truco_accepted = contest.truco_accepted
    # Each team's pie: its last player in the play order (the duelo's two in pica-pica).
    for team in (0, 1):
        view.pies[team] = next((x for x in reversed(contest.seats) if team_of(x) == team), None)
    if contest.envido:
        e = contest.envido
        view.envido = EnvidoView(
            calls=[str(c) for c in e.calls],
            accepted=e.accepted,
            team=e.team,
            points=e.points,
            winner_seat=e.winner_seat,
            tantos=dict(e.tantos),
        )
    if contest.declaration:
        view.declarations = dict(contest.declaration.declared)
    recent = now - SENA_VISIBLE_MS
    events = contest.sena_events if live_senas else []
    view.senas = [
        SenaView(
            seat=e.seat,
            sena=e.sena,
            spot=e.spot,
            target=e.target,
            start_ms=e.start_ms,
            duration_ms=e.duration_ms,
        )
        for e in events
        if e.start_ms + e.duration_ms >= recent
    ]


def seat_view(
    game: "GameSession", seat: int, contest: Contest | None, now: int, me: int | None = None
) -> SeatView:
    s = game.seats[seat]
    in_play = contest is not None and seat in contest.seats
    shown = (
        [card_model(c) for c in contest.dealt[seat]]
        if in_play and contest is not None and seat in contest.shown
        else []
    )
    return SeatView(
        seat=seat,
        team=team_of(seat),
        number=number_of(seat, len(game.seats)),
        name=s.name,
        character=s.character,
        marker=s.marker,
        kind=s.kind,
        joined=s.joined,
        online=s.online(now),
        in_play=in_play,
        active=in_play and contest is not None and seat in contest.active,
        cards_left=len(game.cards_of(seat)),
        shown=shown,
        played=game.played_as_seen(seat, me),
    )
