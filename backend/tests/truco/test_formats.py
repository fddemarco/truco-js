"""Match formats (GameConfig.format), each played in both rule modes.

- full table: three against three, every full table hand (no pica-pica, 15.1 does not apply).
- pairs: two against two, four seats, every full table hand (not in the rulebook).
- pairs_pica_pica: two against two, full tables alternating with pica-pica (15.1), two duels.
- pica_pica: one against one, every hand a single duel between seats 0 and 1.
"""

import random

import pytest

from app.truco.config import Format, GameConfig, RuleMode
from app.truco.envido import tally
from app.truco.hand import Action, ActionKind, Contest, PicaPicaHand
from app.truco.match import HandKind, Match, MatchError
from app.truco.rounds import hand_winner
from app.truco.scoring import RULEBOOK
from app.truco.signals import BodySpot, Signal, SignalEvent
from app.truco.table import duel_order, number_of, team_of

K = ActionKind
MODES = [RuleMode.STRICT, RuleMode.INTERACTIVE]


def match(fmt: Format, mode: RuleMode, dealer: int = 0) -> Match:
    return Match(first_dealer=dealer, rng=random.Random(3), config=GameConfig(mode, format=fmt))


def kinds(m: Match, seat: int) -> set[ActionKind]:
    return {a.kind for a in m.actions_for(seat)}


@pytest.mark.parametrize("mode", MODES)
def test_full_table_never_plays_pica_pica(mode):
    m = match(Format.FULL_TABLE, mode)
    m.score = [12, 7]  # past 5 (15.1): the rulebook would alternate with pica-pica now
    m.pica_pica_started = True
    for _ in range(3):
        assert m.next_hand_kind() == HandKind.FULL_TABLE
        hand = m.deal()
        assert isinstance(hand, Contest) and len(hand.seats) == 6
        m.play(Action(K.TEAM_FOLD))
    assert m.history[-1].kind == HandKind.FULL_TABLE


@pytest.mark.parametrize("mode", MODES)
def test_pica_pica_is_one_against_one(mode):
    m = match(Format.PICA_PICA, mode, dealer=1)
    hand = m.deal()
    assert m.hand_kind == HandKind.PICA_PICA
    assert isinstance(hand, Contest) and hand.seats == [0, 1]  # hand: right of the dealer (5.5)
    assert len(hand.hands[0]) == len(hand.hands[1]) == 3
    # No partners: no folding as a team and no signals.
    moves = kinds(m, 0)
    assert K.DECK in moves
    assert K.TEAM_FOLD not in moves and K.SIGNAL not in moves
    m.play(Action(K.DECK), 0)
    assert m.score == [0, 1]
    assert m.dealer == 0  # the deck goes round the two of them (5.7)
    assert m.deal().seats == [1, 0]


@pytest.mark.parametrize("mode", MODES)
def test_pica_pica_match_is_played_to_the_target(mode):
    m = match(Format.PICA_PICA, mode)
    m.score = [27, 0]
    while not m.finished:
        hand = m.deal()
        if hand.to_act == 0:  # strict: seat 1 leaves in turn
            m.play(Action.play(hand.hands[0][0]), 0)
        m.play(Action(K.DECK), 1)  # seat 1 leaves every hand: seat 0 gets to 30
    assert m.result.winner == 0 and max(m.score) == 30


@pytest.mark.parametrize("mode", MODES)
def test_pica_pica_falta_envido_is_what_the_leader_lacks(mode):
    # Inside a pica-pica hand a duel's falta envido is 6; a whole match one against one
    # scores it like a full table hand (11.3).
    m = match(Format.PICA_PICA, mode)
    m.score = [3, 1]
    hand = m.deal()
    opener = hand.to_act
    m.play(Action(K.FALTA_ENVIDO), opener)
    m.play(Action(K.QUIERO), 1 - opener)
    while hand.envido is None:  # interactive: each says their real tally, or son buenas
        seat = hand.to_act
        truth = Action.declare(tally(hand.dealt[seat]))
        m.play(truth if truth in m.actions_for(seat) else Action(K.SON_BUENAS), seat)
    envido = hand.envido
    assert envido.accepted
    expected = RULEBOOK.envido_points(
        ["falta_envido"], True, pica_pica=False, scores=(3, 1), winner=envido.team
    )
    assert expected != 6 and envido.points == expected


def test_no_signals_one_against_one():
    m = match(Format.PICA_PICA, RuleMode.INTERACTIVE)
    m.deal()
    with pytest.raises(MatchError):
        m.signal(SignalEvent(0, Signal.THREE, BodySpot.LOWER_LIP, 0, 500))


# --- pairs: two against two -------------------------------------------------------------


@pytest.mark.parametrize("mode", MODES)
def test_pairs_deals_four_seats_and_never_plays_pica_pica(mode):
    m = match(Format.PAIRS, mode, dealer=3)
    m.score = [12, 7]  # past 5: the rulebook's pica-pica (15.1) does not apply
    m.pica_pica_started = True
    hand = m.deal()
    assert m.hand_kind == HandKind.FULL_TABLE
    assert isinstance(hand, Contest) and hand.seats == [0, 1, 2, 3]  # hand: dealer's right (5.5)
    assert all(len(hand.hands[s]) == 3 for s in range(4))
    m.play(Action(K.TEAM_FOLD), hand.to_act)  # partners: the team may leave together (8.5)
    assert m.dealer == 0  # the deck goes round the four of them (5.7)
    assert m.next_hand_kind() == HandKind.FULL_TABLE
    assert m.deal().seats == [1, 2, 3, 0]


@pytest.mark.parametrize("mode", MODES)
def test_pairs_has_partners_to_signal(mode):
    m = match(Format.PAIRS, mode)
    hand = m.deal()
    seat = hand.to_act
    moves = kinds(m, seat)
    assert K.TEAM_FOLD in moves
    if mode == RuleMode.STRICT:
        assert K.SIGNAL in moves  # 14.4, Annex C
    else:
        partner = (seat + 2) % 4
        m.signal(SignalEvent(seat, Signal.THREE, BodySpot.LOWER_LIP, 0, 500, target=partner))
        assert hand.signal_events[-1].target == partner


@pytest.mark.parametrize("mode", MODES)
def test_pairs_hand_is_won_by_rounds_between_the_two_teams(mode):
    # Each round all four play once, from the opener (7.1-7.3).
    m = match(Format.PAIRS, mode)
    hand = m.deal()
    while not hand.finished:
        seat = hand.to_act
        card = next(a for a in hand.actions_for(seat) if a.kind == K.PLAY)
        m.play(card, seat)
    assert all(len(plays) == 4 for plays in hand.rounds[: len(hand.results)])
    assert hand.winner == hand_winner(hand.results, team_of(hand.opener))
    assert sum(m.score) == 1  # truco not sung: one point (12.1)


def test_pairs_strict_signals_are_seen_only_across_the_table():
    # Two per side: 0-1 and 2-3. Seat 0 sees 2 (partner, diagonal) and 3 (rival, in front).
    m = Match(
        first_dealer=3,
        rng=random.Random(0),
        config=GameConfig(RuleMode.STRICT, format=Format.PAIRS, signal_notice_p=1, signal_leak_q=1),
    )
    hand = m.deal()
    assert hand.to_act == 0
    m.play(Action.signalling(Signal.THREE), 0)
    assert hand.signals_seen(1) == []  # beside seat 0: no face to see
    assert [s.signal for s in hand.signals_seen(2)] == [Signal.THREE]
    assert [s.signal for s in hand.signals_seen(3)] == [Signal.THREE]


@pytest.mark.parametrize("mode", MODES)
def test_pairs_match_is_played_to_the_target(mode):
    m = match(Format.PAIRS, mode)
    m.score = [29, 0]
    while not m.finished:
        hand = m.deal()
        if team_of(hand.to_act) == 0:  # team 1 leaves every hand: team 0 gets to 30
            m.play(Action.play(hand.hands[hand.to_act][0]), hand.to_act)
        m.play(Action(K.TEAM_FOLD), hand.to_act)
    assert m.result.winner == 0 and max(m.score) == 30
    assert all(r.kind == HandKind.FULL_TABLE for r in m.history)


# --- pairs_pica_pica: two against two, with pica-pica --------------------------------------


def pica_pica_hand(mode: RuleMode, dealer: int = 3, score: tuple[int, int] = (6, 3)) -> Match:
    """A 2 v 2 match whose next hand is pica-pica (15.1)."""
    m = match(Format.PAIRS_PICA_PICA, mode, dealer=(dealer - 1) % 4)
    m.deal()
    m.play(Action(K.TEAM_FOLD), m.hand.to_act)
    m.score = list(score)
    m.pica_pica_started = True
    return m


def test_two_against_two_duel_order_follows_the_table_from_opener():
    # Each player, from the opener on, against the rival of the same number (15.2, 15.4).
    assert duel_order(0, 4) == [(0, 3), (1, 2)]
    assert duel_order(1, 4) == [(1, 2), (3, 0)]  # seat 2 already played, against 1
    assert duel_order(2, 4) == [(2, 1), (3, 0)]
    assert duel_order(3, 4) == [(3, 0), (1, 2)]
    for opener in range(4):
        pairs = duel_order(opener, 4)
        assert sorted(s for pair in pairs for s in pair) == [0, 1, 2, 3]
        for a, b in pairs:
            assert team_of(a) != team_of(b) and number_of(a, 4) == number_of(b, 4)


@pytest.mark.parametrize("mode", MODES)
def test_two_against_two_alternates_full_table_and_pica_pica(mode):
    # Full tables until a team reaches 5, then one of each until a team reaches 25 (15.1).
    m = match(Format.PAIRS_PICA_PICA, mode, dealer=3)
    m.score = [4, 0]
    seen = []
    while max(m.score) < 9:
        hand = m.deal()
        seen.append(m.hand_kind)
        while m.hand is hand:
            m.play(Action(K.DECK if isinstance(hand, PicaPicaHand) else K.TEAM_FOLD), hand.to_act)
    assert seen[0] == HandKind.FULL_TABLE  # nobody had 5 yet
    first = seen.index(HandKind.PICA_PICA)
    for a, b in zip(seen[first:], seen[first + 1 :], strict=False):
        assert a != b
    m.score = [25, 3]
    assert m.next_hand_kind() == HandKind.FULL_TABLE


@pytest.mark.parametrize("mode", MODES)
def test_two_against_two_pica_pica_plays_two_duels_with_one_deal(mode):
    m = pica_pica_hand(mode)
    hand = m.deal()
    assert isinstance(hand, PicaPicaHand) and hand.pairs == [(0, 3), (1, 2)]
    dealt = {s: list(c) for s, c in hand.hands.items()}
    assert all(len(c) == 3 for c in dealt.values())
    assert hand.current.seats == [0, 3] and hand.current.pica_pica
    assert K.TEAM_FOLD not in kinds(m, 0)  # each duel is one against one (15.5)
    m.play(Action(K.DECK), 0)
    assert hand.current.seats == [1, 2]
    assert {s: list(c) for s, c in hand.current.hands.items()} == {1: dealt[1], 2: dealt[2]}
    m.play(Action(K.DECK), 1)
    assert m.hand is None  # two duels and the hand is over (15.3)
    # Seat 0 left, a point for team 1; seat 1 left, a point for team 0 (both add up).
    assert m.history[-1].points == (1, 1) and m.score == [7, 4]


@pytest.mark.parametrize("mode", MODES)
def test_two_against_two_duel_falta_envido_is_six(mode):
    m = pica_pica_hand(mode)  # 15.8, whatever the leader lacks
    hand = m.deal()
    m.play(Action(K.FALTA_ENVIDO), 0)
    m.play(Action(K.QUIERO), 3)
    duel = hand.duels[0]
    while duel.envido is None:  # interactive: each says their real tally, or son buenas
        seat = hand.to_act
        truth = Action.declare(tally(duel.dealt[seat]))
        m.play(truth if truth in m.actions_for(seat) else Action(K.SON_BUENAS), seat)
    assert duel.envido.points == 6


def test_two_against_two_a_signal_from_outside_the_duel_is_interference():
    m = pica_pica_hand(RuleMode.INTERACTIVE)  # 15.6, C.3
    hand = m.deal()
    m.signal(SignalEvent(1, Signal.THREE, BodySpot.LOWER_LIP, 0, 500, target=3))
    assert m.warnings == [0, 1]
    m.play(Action(K.DECK), 0)  # team 0 leaves, but the duel's points are its own anyway
    assert hand.duels[0].points == [1, 0]


@pytest.mark.parametrize("mode", MODES)
def test_two_against_two_with_pica_pica_is_played_to_the_target(mode):
    rng = random.Random(11)
    m = match(Format.PAIRS_PICA_PICA, mode)
    for _ in range(5000):
        if m.finished:
            break
        hand = m.hand or m.deal()
        moves = [a for a in hand.legal_actions() if a.kind in (K.PLAY, K.DECK)]
        m.play(rng.choice(moves), hand.to_act)
    assert m.finished and max(m.score) == 30
    assert {r.kind for r in m.history} == {HandKind.FULL_TABLE, HandKind.PICA_PICA}
