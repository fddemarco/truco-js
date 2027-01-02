import random
from dataclasses import replace

import pytest
from structlog.testing import capture_logs

from app.games.characters import Character
from app.games.platform import Seat
from app.games.session import GameSession
from app.truco.config import GameConfig, RuleMode
from app.truco.hand import Action, ActionKind, Contest, IllegalAction, PicaPicaHand
from app.truco.match import HandKind, Match, MatchError, ResultKind
from app.truco.signals import BodySpot, Signal, SignalEvent
from app.truco.table import order_from
from tests.truco.test_hand import HANDS

K = ActionKind
INTERACTIVE = GameConfig(mode=RuleMode.INTERACTIVE)
# Tallies: seat 0 → 4, 1 → 31, 2 → 24, 3 → 31, 4 → 25, 5 → 31.


def full_table(scores=(0, 0)) -> Contest:
    return Contest(order_from(0), HANDS, pica_pica=False, scores=scores, config=INTERACTIVE)


def act(contest, seat: int, kind: ActionKind) -> None:
    contest.apply(Action(kind), seat)


def kinds(contest, seat: int) -> set[ActionKind]:
    return {a.kind for a in contest.actions_for(seat)}


def play_out(contest) -> None:
    while not contest.finished:
        seat = contest.to_act
        contest.apply(Action.play(contest.hands[seat][0]), seat)


def envido_won_by_seat_0_bluffing(apply) -> None:
    """Seat 0 sings envido, seat 1 quiere, seat 0 declares 33 (they have 4); everyone concedes.

    `apply(action, seat)` is `Contest.apply` or `Match.play`.
    """
    apply(Action(K.ENVIDO), 0)
    apply(Action(K.QUIERO), 1)
    apply(Action.declare(33), 0)
    for seat in (1, 3, 5):
        apply(Action(K.SON_BUENAS), seat)


def test_a_silent_player_declares_once_their_team_is_behind():
    # 11.4–11.6: seat 2 stays silent while seat 0 leads; seat 3 then takes the lead, so the turn
    # comes back to seat 2. Their 31 ties seat 3's and wins, being closer to the opener; seat 5,
    # silent until then, must answer it.
    h = full_table()
    act(h, 0, K.ENVIDO)
    act(h, 1, K.QUIERO)
    h.apply(Action.declare(30), 0)
    act(h, 1, K.SON_BUENAS)
    assert h.to_act == 3  # seat 2's team leads: they stay silent
    h.apply(Action.declare(31), 3)
    act(h, 4, K.SON_BUENAS)
    assert h.to_act == 2  # behind now, seat 2 gets to speak
    h.apply(Action.declare(31), 2)
    assert h.to_act == 5
    h.apply(Action.declare(31), 5)  # a tie with seat 2, who is closer to the opener
    assert h.envido.winner_seat == 2 and h.points == [2, 0]
    assert h.envido.tallies == {0: 30, 1: None, 3: 31, 4: None, 2: 31, 5: 31}


# --- calls out of turn (13.4–13.6) ---------------------------------------------------


def test_out_of_turn_call_does_not_block_and_lapses_when_a_card_is_played():
    h = full_table()
    act(h, 3, K.ENVIDO)  # seat 0 is in turn
    assert K.PLAY in kinds(h, 0)
    h.apply(Action.play(HANDS[0][0]), 0)
    assert h.pending == [] and h.envido_calls == []
    assert K.ENVIDO in kinds(h, 1)  # the envido can be sung again


def test_raise_by_the_player_in_turn_blocks_play_and_does_not_lapse():
    # 13.2/13.5: seat 3 sings envido out of turn; seat 0, in turn, raises. The raise is a
    # call en turn: seat 0 can't play (and so make the chain lapse) until it is answered.
    h = full_table()
    act(h, 3, K.ENVIDO)
    act(h, 0, K.REAL_ENVIDO)
    assert K.PLAY not in kinds(h, 0)
    assert h.envido_calls == ["envido", "real_envido"]
    act(h, 1, K.QUIERO)
    assert h.declaration is not None  # the envido goes on to the declarations


def test_truco_raise_by_the_player_in_turn_blocks_play():
    # 13.2: seat 3 sings truco out of turn; seat 0, in turn, answers retruco (accepting the
    # truco). The retruco is sung in turn, so it must be answered before seat 0 plays.
    h = full_table()
    act(h, 3, K.TRUCO)
    act(h, 0, K.RETRUCO)
    assert K.PLAY not in kinds(h, 0)
    act(h, 1, K.QUIERO)
    assert h.truco_accepted == 2 and K.PLAY in kinds(h, 0)


def test_out_of_turn_call_can_be_answered_by_any_rival():
    h = full_table()
    act(h, 3, K.TRUCO)
    assert all(K.QUIERO in kinds(h, s) for s in (0, 2, 4))
    act(h, 4, K.QUIERO)
    assert h.truco_accepted == 1 and h.truco_holder == 0


def test_call_in_turn_blocks_play_until_answered():
    h = full_table()
    act(h, 0, K.TRUCO)
    assert K.PLAY not in kinds(h, 0)
    assert h.to_act == 1
    act(h, 5, K.QUIERO)  # any rival may answer
    assert K.PLAY in kinds(h, 0)


def test_envido_goes_first_over_pending_truco():
    h = full_table()
    act(h, 3, K.TRUCO)
    act(h, 3, K.ENVIDO)
    assert h.to_act == 0  # nothing blocks: seat 0 is in turn
    act(h, 2, K.QUIERO)  # answers the envido, not the truco
    assert h.declaration is not None
    assert h.truco_level == 1 and h.pending[0].family == "truco"


# --- irregular calls and pardon (10.3, 12.3–12.5) --------------------------------------


def test_irregular_call_can_be_objected():
    h = full_table()
    act(h, 0, K.VALE_CUATRO)  # skipping truco and retruco
    assert h.pending[0].irregular
    assert K.CHALLENGE in kinds(h, 1)
    act(h, 1, K.CHALLENGE)
    assert h.pending == [] and h.truco_level == 0


def test_irregular_call_answered_is_validated():
    h = full_table()
    act(h, 0, K.VALE_CUATRO)
    act(h, 1, K.QUIERO)
    play_out(h)
    assert h.points == [4, 0]


@pytest.mark.parametrize(("sung", "points"), [(K.RETRUCO, 2), (K.VALE_CUATRO, 3)])
def test_a_call_that_skips_a_level_is_refused_for_what_any_other_is(sung, points):
    h = full_table()  # 12.2, 12.3
    act(h, 0, sung)
    act(h, 1, K.NO_QUIERO)
    assert h.points == [points, 0]


def test_leaving_with_their_own_truco_sung_refuses_nothing():
    h = full_table()  # 8.5: it is the rivals' call that gets a no quiero
    act(h, 0, K.VALE_CUATRO)
    act(h, 0, K.TEAM_FOLD)
    assert h.points == [0, 1]


def test_raising_without_the_right_is_irregular():
    h = full_table()
    act(h, 0, K.TRUCO)
    act(h, 1, K.QUIERO)  # team 1 holds the right to raise
    act(h, 0, K.RETRUCO)
    assert h.pending[0].irregular


def test_pardon_by_agreement_undoes_the_last_call():
    h = full_table()
    act(h, 0, K.TRUCO)
    act(h, 2, K.APOLOGY)
    assert K.ACCEPT_APOLOGY in kinds(h, 1)
    act(h, 1, K.ACCEPT_APOLOGY)
    assert h.pending == [] and h.truco_level == 0


def test_pardon_must_be_immediate():
    h = full_table()
    act(h, 0, K.TRUCO)
    act(h, 1, K.QUIERO)
    assert K.APOLOGY not in kinds(h, 0)


# --- declarations (11.4–11.6) ---------------------------------------------------------


def test_declarations_in_order_from_opener():
    h = full_table()
    act(h, 0, K.ENVIDO)
    act(h, 1, K.QUIERO)
    assert h.to_act == 0
    assert K.SON_BUENAS not in kinds(h, 0)  # the hand must say a number
    h.apply(Action.declare(4), 0)
    h.apply(Action.declare(31), 1)
    h.apply(Action.declare(24), 2)  # lower: the first number said still counts
    assert h.to_act == 4  # seat 3 skipped, team 1 already holds the best
    act(h, 4, K.SON_BUENAS)
    assert h.declaration is None
    assert h.envido.winner_seat == 1
    assert h.points == [0, 2]


def test_declared_tie_goes_to_the_one_closer_to_hand():
    h = full_table()
    act(h, 0, K.ENVIDO)
    act(h, 1, K.QUIERO)
    h.apply(Action.declare(31), 0)
    h.apply(Action.declare(31), 1)
    for seat in (3, 5):
        act(h, seat, K.SON_BUENAS)
    assert h.envido.winner_seat == 0


def test_only_valid_numbers_can_be_declared():
    h = full_table()
    act(h, 0, K.ENVIDO)
    act(h, 1, K.QUIERO)
    with pytest.raises(IllegalAction):
        h.apply(Action.declare(15), 0)


# --- claims, the engine as referee (11.7, 11.8) ---------------------------------------


def test_claim_against_a_bluffing_winner_gives_the_rival_everything():
    h = full_table()
    envido_won_by_seat_0_bluffing(h.apply)
    assert h.points == [2, 0]
    act(h, 3, K.CLAIM)
    assert h.claims == [(3, True)]
    assert h.points == [0, 2]
    play_out(h)  # seat 0's team wins the rounds, but the points go to team 1
    assert h.points == [0, 3]


def test_claim_against_a_truthful_winner_has_no_effect():
    h = full_table()
    act(h, 0, K.ENVIDO)
    act(h, 1, K.QUIERO)
    h.apply(Action.declare(4), 0)
    h.apply(Action.declare(31), 1)
    act(h, 2, K.SON_BUENAS)
    act(h, 4, K.SON_BUENAS)
    act(h, 0, K.CLAIM)
    assert h.claims == [(0, False)]
    assert h.points == [0, 2]
    assert K.CLAIM not in kinds(h, 2)  # one claim per team


def test_winner_who_put_their_cards_in_the_deck_cannot_prove():
    for leave, upheld in ((K.DECK, True), (K.COVER, False)):
        h = full_table()
        act(h, 0, K.ENVIDO)
        act(h, 1, K.QUIERO)
        h.apply(Action.declare(4), 0)
        h.apply(Action.declare(31), 1)
        act(h, 2, K.SON_BUENAS)
        act(h, 4, K.SON_BUENAS)
        act(h, 1, leave)
        act(h, 0, K.CLAIM)
        assert h.claims == [(0, upheld)]


def test_false_losing_number_counts_only_when_exposed():
    for show, upheld in ((True, True), (False, False)):
        h = full_table()
        act(h, 0, K.ENVIDO)
        act(h, 1, K.QUIERO)
        h.apply(Action.declare(30), 0)  # seat 0 has 4
        h.apply(Action.declare(31), 1)
        act(h, 2, K.SON_BUENAS)
        act(h, 4, K.SON_BUENAS)
        if show:
            act(h, 0, K.SHOW)
        act(h, 1, K.CLAIM)
        assert h.claims == [(1, upheld)]


# --- pica-pica (15.5, 15.9) -----------------------------------------------------------


def test_future_duel_player_can_concede_in_advance():
    p = PicaPicaHand(HANDS, opener=0, config=INTERACTIVE)
    assert p.actions_for(2) == [Action(K.DECK)]
    p.apply(Action(K.DECK), 2)
    act(p, 0, K.DECK)  # duel 1: team 1 +1
    act(p, 1, K.DECK)  # duel 2: team 0 +1
    assert p.finished  # duel 3 was conceded by seat 2
    assert p.points == [1, 2]


def test_duel_claim_open_until_the_next_duel_starts():
    for start_next, upheld in ((False, True), (True, None)):
        p = PicaPicaHand(HANDS, opener=0, config=INTERACTIVE)
        act(p, 0, K.ENVIDO)
        act(p, 3, K.QUIERO)
        p.apply(Action.declare(33), 0)  # seat 0 has 4
        act(p, 3, K.SON_BUENAS)
        act(p, 0, K.DECK)
        assert p.duels[0].points == [2, 1]
        if start_next:
            p.apply(Action.play(HANDS[1][0]), 1)
            assert K.CLAIM not in kinds(p, 3)
            continue
        act(p, 3, K.CLAIM)
        assert p.duels[0].claims == [(3, upheld)]
        assert p.duels[0].points == [0, 3]
        assert p.current.scores == (0, 3)  # the next duel was dealt with the right score


def test_rejected_duel_claim_keeps_the_next_duel():
    # 15.9: a claim that fails moves no points, so the duel waiting to start stays as it is.
    p = PicaPicaHand(HANDS, opener=0, config=INTERACTIVE)
    act(p, 0, K.ENVIDO)
    act(p, 3, K.QUIERO)
    p.apply(Action.declare(4), 0)
    p.apply(Action.declare(31), 3)  # seat 3 has 31: a truthful winner
    act(p, 0, K.DECK)  # the winner keeps their cards, so they can still show them
    waiting = p.current
    act(p, 0, K.CLAIM)
    assert p.duels[0].claims == [(0, False)]
    assert p.current is waiting


def test_duel_claims_close_even_after_a_conceded_duel():
    # 15.5/15.9: seat 1 put their cards in the deck, so duel 2 never starts; once duel 3
    # starts, the claims on duel 1 are closed too.
    p = PicaPicaHand(HANDS, opener=0, config=INTERACTIVE)
    act(p, 1, K.DECK)  # a future duel's player concedes
    act(p, 0, K.ENVIDO)
    act(p, 3, K.QUIERO)
    p.apply(Action.declare(33), 0)
    act(p, 3, K.SON_BUENAS)
    act(p, 0, K.DECK)
    assert len(p.duels) == 3 and p.duels[0].claims_open
    p.apply(Action.play(HANDS[2][0]), 2)
    assert not p.duels[0].claims_open


def test_a_duel_settled_by_a_concession_leaves_the_claims_before_it_open():
    # 15.9: nobody has done anything in the next duel yet.
    p = PicaPicaHand(HANDS, opener=0, config=INTERACTIVE)
    act(p, 1, K.DECK)
    act(p, 0, K.ENVIDO)
    act(p, 3, K.QUIERO)
    p.apply(Action.declare(33), 0)
    act(p, 3, K.SON_BUENAS)
    act(p, 0, K.DECK)
    act(p, 3, K.CLAIM)
    assert p.duels[0].points == [0, 3]
    assert p.current.scores == (1, 3)  # the third duel, after seat 1's concession


def test_a_claim_keeps_the_interference_in_the_duel_that_waits():
    p = PicaPicaHand(HANDS, opener=0, config=INTERACTIVE)
    act(p, 0, K.ENVIDO)
    act(p, 3, K.QUIERO)
    p.apply(Action.declare(33), 0)
    act(p, 3, K.SON_BUENAS)
    act(p, 0, K.DECK)
    signal = SignalEvent(0, Signal.ANCHO_OF_SWORDS, BodySpot.EYEBROWS, 0, 400)
    assert p.record_signal(signal) == 0  # 15.6: duel 2 is team 1's, whoever wins it
    act(p, 3, K.CLAIM)
    assert p.current.forfeited_to == 1
    assert p.current.scores == (0, 3)


# --- Match: claims between hands, signals and interference ------------------------------


def interactive_match(first_dealer: int = 5) -> Match:
    return Match(first_dealer=first_dealer, rng=random.Random(1), config=INTERACTIVE)


def test_claim_after_the_hand_until_the_next_deal():
    m = interactive_match()
    m.deal(HANDS)
    envido_won_by_seat_0_bluffing(m.play)
    m.play(Action(K.TEAM_FOLD), 0)  # team 0 leaves: team 1 +1
    assert m.hand is None and m.score == [2, 1]
    assert m.actions_for(3) == [Action(K.CLAIM)]
    m.play(Action(K.CLAIM), 3)
    assert m.score == [0, 3]
    m.deal()
    assert K.CLAIM not in {a.kind for a in m.actions_for(3)}


def test_claims_wait_for_the_deal_when_the_last_duels_were_conceded():
    m = pica_pica_match()
    for seat in (3, 0, 4, 1):
        m.play(Action(K.DECK), seat)
    before = list(m.score)
    m.play(Action(K.ENVIDO), 2)
    m.play(Action(K.QUIERO), 5)
    m.play(Action.declare(33), 2)
    m.play(Action(K.SON_BUENAS), 5)
    m.play(Action(K.DECK), 2)  # with the cards that had to prove the 33
    assert m.hand is None
    m.play(Action(K.CLAIM), 5)  # 15.9
    assert m.score == [before[0], before[1] + 3]


def test_claim_can_undo_a_match_won_by_envido():
    m = interactive_match()
    m.score = [28, 0]
    m.deal(HANDS)
    envido_won_by_seat_0_bluffing(m.play)
    assert m.result.kind == ResultKind.ON_POINTS and m.score == [30, 0]
    m.play(Action(K.CLAIM), 1)
    assert m.result is None and m.score == [28, 2]


def pica_pica_match() -> Match:
    m = interactive_match(first_dealer=0)
    m.score = [4, 0]
    m.deal()
    m.play(Action(K.TEAM_FOLD))  # hand's team (1) leaves: 5-0, pica-pica next
    m.deal()  # dealer 1, hand 2: duels (2, 5), (3, 0), (4, 1)
    return m


def signal(seat: int, target: int | None = None) -> SignalEvent:
    return SignalEvent(seat, Signal.THREE, BodySpot.LOWER_LIP, 0, 400, target)


def test_signal_from_outside_the_duel_is_interference():
    m = pica_pica_match()
    m.signal(signal(0))
    assert m.warnings == [1, 0]
    m.play(Action(K.DECK), 5)  # team 1 leaves, but all points go to team 1 anyway
    assert m.hand.duels[0].points == [0, 1]


def test_interference_by_both_annuls_the_duel():
    m = pica_pica_match()
    m.signal(signal(0))
    m.signal(signal(1))
    assert m.hand.duels[0].points == [0, 0]
    assert m.warnings == [1, 1]
    assert m.hand.current.seats == [3, 0]


def test_a_second_warning_cuts_the_hand_short_without_scoring_it_again():
    seats = [Seat("human", f"J{i}", Character.ROCK) for i in range(6)]
    game = GameSession("g", INTERACTIVE, seats, random.Random(1), speed="instant")
    tokens = [game.join(s) for s in range(6)]
    m = game.match
    m.score = [4, 0]
    while m.hand_kind != HandKind.PICA_PICA:
        if m.hand is None:
            game.deal_at = 0
            game.tick(0)
        else:
            assert m.hand.to_act is not None
            game.act(tokens[m.hand.to_act], Action(K.TEAM_FOLD))
            m.score = [5, 0]
    hand, ended = m.hand, len(m.history)
    assert isinstance(hand, PicaPicaHand)
    m.warnings = [1, 1]
    seat = next(s for s in range(6) if s not in hand.current.seats)
    with capture_logs() as logs:
        game.signal(tokens[seat], Signal.THREE, BodySpot.LOWER_LIP, 400, None)
    assert m.result is not None and m.result.kind == ResultKind.PENALTY  # 19.2
    assert len(m.history) == ended
    assert [e for e in logs if e["event"] == "game.hand_finished"] == []
    assert game.table_hand() is hand  # the cards stay on the table


def test_signal_in_the_duel_is_recorded():
    m = pica_pica_match()
    m.signal(signal(2))
    assert m.warnings == [0, 0]
    assert m.hand.current.signal_events == [signal(2)]


def test_signal_rules():
    m = interactive_match()
    m.deal(HANDS)
    m.signal(signal(0, target=2))
    with pytest.raises(IllegalAction):
        m.signal(signal(0, target=1))  # aimed at a rival
    with pytest.raises(ValueError):
        SignalEvent(0, Signal.THREE, BodySpot.NOSE, 0, 400)
    strict = Match(first_dealer=5)
    strict.deal()
    with pytest.raises(MatchError):
        strict.signal(signal(0))


def bots_table(p: float, q: float, people: set[int]) -> Contest:
    """Interactive, 3 v 3: seat 0 acts, and 3, 4 and 5 are across from it."""
    config = GameConfig(mode=RuleMode.INTERACTIVE, signal_notice_p=p, signal_leak_q=q)
    h = Contest(order_from(0), HANDS, pica_pica=False, config=config, rng=random.Random(0))
    h.people = frozenset(people)
    return h


def test_interactive_bots_notice_a_timed_signal_by_chance_and_people_with_their_eyes():
    # 14.4, interactive: a person watches the signal happen; a bot can't, so it rolls for it.
    h = bots_table(1, 0, people={0, 3})
    h.record_signal(signal(0))
    assert [s.signal for s in h.signals_seen(4)] == [Signal.THREE]  # the bot partner across
    assert h.signals_seen(5) == h.signals_seen(1) == h.signals_seen(2) == []
    h = bots_table(1, 1, people={0, 3})
    h.record_signal(signal(0))
    assert len(h.signals_seen(5)) == 1  # a rival bot caught it
    assert h.signals_seen(3) == []  # a person has to be looking


def test_an_interactive_bots_signal_is_free_limited_and_only_on_its_turn():
    h = bots_table(0, 0, people={4})
    assert not any(a.kind == K.SIGNAL for a in h.legal_actions())  # no move of the game
    assert h.bot_signals(4) == []  # not its turn
    for _ in range(h.config.signals_per_turn):
        h.bot_signal(0, Signal.THREE)
        assert h.to_act == 0
    assert h.bot_signals(0) == []
    with pytest.raises(IllegalAction):
        h.bot_signal(0, Signal.THREE)
    assert len(h.signals_seen(4)) == 3  # a person never misses a partner's
    assert h.signal_events == []  # not timed: it waits until they look
    h.apply(Action.play(HANDS[0][0]), 0)
    assert h.bot_signals(1)


def test_no_bot_signals_in_a_duel_nor_in_strict_mode():
    m = pica_pica_match()
    assert m.hand.current.bot_signals(m.hand.current.to_act) == []  # 15.6
    strict = Contest(order_from(0), HANDS, pica_pica=False, rng=random.Random(0))
    assert strict.bot_signals(0) == []  # there they are moves


def test_people_in_a_duel_see_signals_with_their_eyes():
    m = pica_pica_match()
    m.hand.config = replace(m.hand.config, signal_leak_q=1)
    m.hand.current.config = m.hand.config
    m.hand.seat_people(frozenset({5}))
    m.signal(signal(2))
    assert m.hand.current.signals_seen(5) == []


@pytest.mark.parametrize("seed", range(20))
def test_random_interactive_matches_end(seed):
    rng = random.Random(seed)
    m = Match(rng=rng, config=INTERACTIVE)
    for _ in range(50_000):
        if m.finished:
            break
        if m.hand is None:
            claims = [s for s in range(6) if m.actions_for(s)]
            if claims and rng.random() < 0.3:
                m.play(Action(K.CLAIM), rng.choice(claims))
            if not m.finished:
                m.deal()
            continue
        moves = [(s, a) for s in range(6) for a in m.actions_for(s)]
        seat, action = rng.choice(moves)
        m.play(action, seat)
    assert m.finished
    assert max(m.score) == 30
