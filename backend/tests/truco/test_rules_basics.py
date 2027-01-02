import random

import pytest

from app.truco.cards import Card, Suit, new_deck
from app.truco.envido import EnvidoCall, can_call, envido_points, said_in_order, tally
from app.truco.rounds import hand_winner, round_winner
from app.truco.score import capped
from app.truco.table import (
    choose_first_dealer,
    duel_order,
    facing,
    number_of,
    opener_of,
    team_of,
)

E, R, F = EnvidoCall.ENVIDO, EnvidoCall.REAL_ENVIDO, EnvidoCall.FALTA_ENVIDO


def c(number: int, suit: str) -> Card:
    return Card(number, Suit(suit))


# --- cards (5.1, Annex A) ------------------------------------------------------------


def test_deck_has_40_cards_without_8_or_9():
    deck = new_deck()
    assert len(deck) == len(set(deck)) == 40
    assert not {card.number for card in deck} & {8, 9}


def test_invalid_card_rejected():
    with pytest.raises(ValueError):
        Card(8, Suit.COIN)


def test_hierarchy_order():
    ordered = [
        c(1, "sword"),
        c(1, "club"),
        c(7, "sword"),
        c(7, "coin"),
        c(3, "cup"),
        c(2, "coin"),
        c(1, "coin"),
        c(12, "club"),
        c(11, "club"),
        c(10, "club"),
        c(7, "cup"),
        c(6, "coin"),
        c(5, "coin"),
        c(4, "coin"),
    ]
    ranks = [card.rank for card in ordered]
    assert ranks == sorted(ranks, reverse=True)
    assert len(set(ranks)) == len(ranks)


@pytest.mark.parametrize(
    "a,b",
    [
        (c(3, "coin"), c(3, "sword")),
        (c(1, "coin"), c(1, "cup")),
        (c(7, "cup"), c(7, "club")),
        (c(12, "coin"), c(12, "cup")),
    ],
)
def test_same_group_cards_tie(a, b):
    assert a.rank == b.rank


# --- envido (11.1, Annex B) ------------------------------------------------------------


@pytest.mark.parametrize(
    "cards,expected",
    [
        ([c(7, "coin"), c(6, "coin"), c(1, "sword")], 33),
        ([c(10, "coin"), c(12, "coin"), c(1, "sword")], 20),
        ([c(7, "coin"), c(6, "cup"), c(1, "sword")], 7),
        ([c(10, "coin"), c(11, "cup"), c(12, "sword")], 0),
        ([c(7, "coin"), c(6, "coin"), c(5, "coin")], 33),  # no flor: best two count
        ([c(3, "coin"), c(12, "coin"), c(7, "cup")], 23),
    ],
)
def test_tally(cards, expected):
    assert tally(cards) == expected


@pytest.mark.parametrize(
    "calls,ok",
    [
        ((E,), True),
        ((E, E), True),
        ((E, E, E), False),
        ((R, E), False),
        ((F, R), False),
        ((E, E, R, F), True),
        ((R, R), False),
    ],
)
def test_valid_sequences(calls, ok):
    assert can_call(calls[:-1], calls[-1]) is ok


@pytest.mark.parametrize(
    "calls,accepted,no_accepted",
    [
        ((E,), 2, 1),
        ((R,), 3, 1),
        ((F,), None, 1),
        ((E, E), 4, 2),
        ((E, R), 5, 2),
        ((E, F), None, 2),
        ((R, F), None, 3),
        ((E, E, F), None, 4),
        ((E, E, R), 7, 4),
        ((E, R, F), None, 5),
        ((E, E, R, F), None, 7),
    ],
)
def test_envido_points_table(calls, accepted, no_accepted):
    kw = {"pica_pica": False, "scores": (0, 0), "winner": 0}
    assert envido_points(calls, False, **kw) == no_accepted
    if accepted is not None:
        assert envido_points(calls, True, **kw) == accepted


def test_falta_envido_both_in_lower_half_decides_the_match():
    assert envido_points([F], True, pica_pica=False, scores=(15, 3), winner=1) == 27


def test_falta_envido_with_upper_half_is_what_the_leader_needs():
    assert envido_points([F], True, pica_pica=False, scores=(20, 3), winner=1) == 10
    assert envido_points([E, F], True, pica_pica=False, scores=(4, 16), winner=0) == 14


def test_falta_envido_in_pica_pica_is_six():
    assert envido_points([E, E, R, F], True, pica_pica=True, scores=(20, 3), winner=1) == 6


# --- truco (12.2) and score (1.4, 1.5) ---------------------------------------------------


def test_score_is_capped_at_30():
    assert capped(28, 4) == 30


# --- rounds and ties (7.2, 7.3, 7.6) ---------------------------------------------------


def test_round_winner_highest_card():
    plays = [(0, c(4, "coin")), (1, c(1, "sword")), (2, c(3, "coin"))]
    assert round_winner(plays, team_of) == (1, 1)


def test_round_tie_between_teammates_goes_to_first_who_played():
    plays = [(0, c(3, "coin")), (1, c(2, "coin")), (2, c(3, "cup")), (3, c(4, "coin"))]
    assert round_winner(plays, team_of) == (0, 0)


def test_round_tie_between_rivals_is_tie():
    plays = [(0, c(3, "coin")), (1, c(3, "cup"))]
    assert round_winner(plays, team_of)[0] is None


P = None


@pytest.mark.parametrize(
    "results,expected",
    [
        ([P, 0], 0),
        ([P, P, 1], 1),
        ([P, P, P], "hand"),
        ([1, P], 1),
        ([0, 1, P], 0),
        ([0, 1, 1], 1),
        ([1, 1], 1),
        ([0], None),
        ([0, 1], None),
        ([P, P], None),
    ],
)
def test_ties_table(results, expected):
    hand_team = 1
    assert hand_winner(results, hand_team) == (hand_team if expected == "hand" else expected)


# --- table (3.4, 3.5, 5.2, 15.4) -------------------------------------------------------


def test_same_numbers_face_each_other_and_teams_alternate():
    for seat in range(6):
        assert number_of(facing(seat)) == number_of(seat)
        assert team_of(facing(seat)) != team_of(seat)
        assert team_of((seat + 1) % 6) != team_of(seat)
    assert sorted((team_of(s), number_of(s)) for s in range(6)) == [
        (t, n) for t in (0, 1) for n in (1, 2, 3)
    ]


def test_hand_is_right_of_dealer():
    assert opener_of(5) == 0
    assert opener_of(2) == 3


def test_duel_order_follows_the_table_from_opener():
    assert duel_order(4) == [(4, 1), (5, 2), (0, 3)]
    for a, b in duel_order(4):
        assert number_of(a) == number_of(b)


def test_first_dealer_is_a_seat():
    assert all(0 <= choose_first_dealer(random.Random(seed)) < 6 for seed in range(20))


# --- what the table hears of a strict envido (11.4–11.6) --------------------------------


def test_said_in_order_rivals_declare_only_to_beat_and_teammates_of_the_best_stay_silent():
    said, best = said_in_order([0, 1, 2, 3, 4, 5], {0: 4, 1: 31, 2: 24, 3: 31, 4: 25, 5: 31})
    assert said == {0: 4, 1: 31, 2: None, 4: None}  # 3 and 5 never reveal their 31
    assert best == 1


def test_said_in_order_a_silent_player_speaks_once_their_team_is_behind():
    # Seat 2 (33) stays silent while seat 0 leads with 20; seat 3 then leads with 25, so when
    # the turn comes round seat 2 declares and wins.
    said, best = said_in_order([0, 1, 2, 3, 4, 5], {0: 20, 1: 10, 2: 33, 3: 25, 4: 5, 5: 7})
    assert best == 2 and said[2] == 33
    assert said[1] is None and said[4] is None


def test_said_in_order_a_tie_goes_to_whoever_is_closer_to_hand():
    # 11.6: seat 2 (31) was silent; seat 3 says 31 later in the order. Seat 2 is closer to
    # hand, so their 31 beats it when they speak.
    said, best = said_in_order([0, 1, 2, 3], {0: 20, 1: 4, 2: 31, 3: 31})
    assert best == 2 and said == {0: 20, 1: None, 3: 31, 2: 31}
