import pytest

from app.truco.cards import Card, Suit
from app.truco.hand import Action, ActionKind, Contest, IllegalAction, PicaPicaHand
from app.truco.table import order_from

K = ActionKind


def c(number: int, suit: str) -> Card:
    return Card(number, Suit(suit))


# Seat 0 leads. Team 0 = seats 0, 2, 4; team 1 = seats 1, 3, 5.
HANDS = {
    0: [c(1, "sword"), c(3, "cup"), c(4, "coin")],  # tally 4
    1: [c(4, "cup"), c(5, "cup"), c(6, "cup")],  # 31
    2: [c(2, "coin"), c(12, "club"), c(4, "club")],  # 24
    3: [c(5, "coin"), c(6, "coin"), c(4, "sword")],  # 31
    4: [c(7, "coin"), c(11, "club"), c(5, "club")],  # 25
    5: [c(6, "sword"), c(10, "sword"), c(5, "sword")],  # 31
}


def full_table(scores=(0, 0)) -> Contest:
    return Contest(order_from(0), HANDS, pica_pica=False, scores=scores)


def act(contest, kind: ActionKind) -> None:
    contest.apply(Action(kind))


def play_first(contest) -> None:
    contest.apply(Action.play(contest.hands[contest.to_act][0]))


def play_out(contest) -> None:
    while not contest.finished:
        play_first(contest)


def kinds(contest) -> set[ActionKind]:
    return {a.kind for a in contest.legal_actions()}


def test_plain_hand_is_worth_one_point():
    h = full_table()
    assert h.to_act == 0
    play_out(h)
    assert h.results == [0, 0]
    assert h.winner == 0
    assert h.points == [1, 0]


def test_round_winner_starts_the_next():
    h = full_table()
    h.apply(Action.play(c(4, "coin")))  # seat 0
    for _ in range(5):
        play_first(h)
    # 7 of coins (seat 4) won the first round.
    assert h.results == [0]
    assert h.to_act == 4


def test_tie_then_hand_starts():
    duel = Contest(
        [0, 3],
        {
            0: [c(3, "coin"), c(4, "cup"), c(1, "sword")],
            3: [c(3, "cup"), c(5, "cup"), c(2, "coin")],
        },
        pica_pica=True,
    )
    play_first(duel)
    play_first(duel)
    assert duel.results == [None]
    assert duel.to_act == 0
    play_first(duel)  # 4 de copas
    play_first(duel)  # 5 de copas
    assert duel.finished and duel.winner == 1


def test_truco_accepted_is_worth_two():
    h = full_table()
    act(h, K.TRUCO)
    assert h.to_act == 1  # first rival to the chanter's right answers
    act(h, K.QUIERO)
    assert h.to_act == 0  # the singer still has to play
    play_out(h)
    assert h.points == [2, 0]


def test_truco_no_accepted_ends_the_hand():
    h = full_table()
    act(h, K.TRUCO)
    act(h, K.NO_QUIERO)
    assert h.finished
    assert h.points == [1, 0]


def test_only_the_team_that_accepted_can_raise():
    h = full_table()
    act(h, K.TRUCO)
    act(h, K.QUIERO)  # team 1 accepted
    assert K.RETRUCO not in kinds(h)  # seat 0 (team 0) is in turn
    play_first(h)
    assert h.to_act == 1
    assert K.RETRUCO in kinds(h)


def test_raise_as_answer_accepts_and_scores():
    h = full_table()
    act(h, K.TRUCO)
    act(h, K.RETRUCO)  # seat 1 raises
    assert h.to_act == 2  # next player of team 0 after seat 1
    act(h, K.VALE_CUATRO)
    assert h.to_act == 3
    assert K.VALE_CUATRO not in kinds(h) and K.TRUCO not in kinds(h)
    act(h, K.NO_QUIERO)
    assert h.points == [3, 0]


def test_envido_accepted_highest_tally_wins():
    h = full_table()
    act(h, K.ENVIDO)
    act(h, K.QUIERO)
    assert h.envido.winner_seat == 1  # 31, the first of the 31s from the opener
    assert h.points == [0, 2]
    assert K.ENVIDO not in kinds(h)


def test_strict_envido_reveals_only_what_the_table_hears():
    # 11.4/11.5: from the opener, a rival only declares to beat the best so far, else "son buenas"
    # (None); teammates of the best stay silent. Tallies kept quiet are never revealed.
    h = full_table()
    act(h, K.ENVIDO)
    act(h, K.QUIERO)
    assert h.envido.tallies == {0: 4, 1: 31, 2: None, 4: None}


def test_envido_no_accepted():
    h = full_table()
    act(h, K.ENVIDO)
    act(h, K.REAL_ENVIDO)
    act(h, K.NO_QUIERO)
    assert h.points == [0, 2]


def test_envido_tie_goes_to_hand():
    hands = {
        0: [c(7, "sword"), c(6, "sword"), c(4, "cup")],
        3: [c(7, "cup"), c(6, "cup"), c(4, "sword")],
    }
    for seats, winner in (([0, 3], 0), ([3, 0], 3)):
        duel = Contest(seats, hands, pica_pica=True)
        act(duel, K.ENVIDO)
        act(duel, K.QUIERO)
        assert duel.envido.winner_seat == winner


def test_envido_closes_after_first_round():
    h = full_table()
    for _ in range(5):
        play_first(h)
    assert K.ENVIDO in kinds(h)  # the last player of the first round can still sing
    play_first(h)
    assert K.ENVIDO not in kinds(h)


def test_envido_closes_once_truco_is_accepted():
    h = full_table()
    act(h, K.TRUCO)
    act(h, K.QUIERO)
    assert K.ENVIDO not in kinds(h)


def test_envido_goes_first_over_a_pending_truco():
    h = full_table()
    act(h, K.TRUCO)
    act(h, K.ENVIDO)  # seat 1 answers the truco with envido
    assert h.to_act == 2
    act(h, K.QUIERO)
    assert h.points == [0, 2]
    # The truco is still pending for team 1.
    assert h.to_act == 1
    assert K.QUIERO in kinds(h) and K.ENVIDO not in kinds(h)
    act(h, K.QUIERO)
    assert h.truco_accepted == 1


def test_falta_envido_in_lower_half_ends_the_match():
    h = full_table(scores=(10, 12))
    act(h, K.FALTA_ENVIDO)
    act(h, K.QUIERO)
    assert h.finished and h.match_point
    assert h.points == [0, 18]
    assert h.legal_actions() == []


def test_falta_envido_in_upper_half():
    h = full_table(scores=(20, 3))
    act(h, K.FALTA_ENVIDO)
    act(h, K.QUIERO)
    assert h.points == [0, 10]
    assert not h.finished


def test_team_fold_rejects_pending_calls():
    h = full_table()
    act(h, K.TRUCO)
    act(h, K.ENVIDO)
    act(h, K.TEAM_FOLD)  # seat 2 takes team 0 out
    assert h.finished and h.winner == 1
    assert h.points == [0, 1 + 1]  # envido no accepted + truco no accepted


def test_individual_deck_teammates_keep_playing():
    h = full_table()
    act(h, K.TRUCO)
    act(h, K.DECK)  # seat 1 leaves; the truco is still pending for team 1
    assert not h.finished
    assert h.to_act == 3
    act(h, K.QUIERO)
    play_first(h)  # seat 0
    assert h.to_act == 2  # seat 1 is skipped
    play_out(h)
    assert h.points == [2, 0]


def test_in_turn_player_leaving_passes_the_turn():
    h = full_table()
    act(h, K.DECK)
    assert h.to_act == 1


def test_team_out_by_individual_decks():
    duel = Contest([0, 3], {0: HANDS[0], 3: HANDS[3]}, pica_pica=True)
    act(duel, K.TRUCO)
    act(duel, K.QUIERO)
    act(duel, K.DECK)
    assert duel.finished and duel.winner == 1
    assert duel.points == [0, 2]


def test_pica_pica_has_no_collective_deck():
    duel = Contest([0, 3], {0: HANDS[0], 3: HANDS[3]}, pica_pica=True)
    assert K.TEAM_FOLD not in kinds(duel)
    assert K.DECK in kinds(duel)


def test_illegal_action_rejected():
    h = full_table()
    with pytest.raises(IllegalAction):
        act(h, K.QUIERO)
    with pytest.raises(IllegalAction):
        h.apply(Action.play(c(4, "cup")))  # not seat 0's card


def test_pica_pica_plays_three_duels():
    p = PicaPicaHand(HANDS, opener=0)
    assert p.pairs == [(0, 3), (1, 4), (2, 5)]
    while not p.finished:
        p.apply(Action.play(p.current.hands[p.to_act][0]))
    assert len(p.duels) == 3
    assert p.points == [3, 0]


def test_pica_pica_deck_with_pending_call_is_rejection():
    p = PicaPicaHand(HANDS, opener=0)
    act(p, K.ENVIDO)
    act(p, K.DECK)  # seat 3
    assert p.duels[0].points == [2, 0]  # envido no accepted + hand
    assert p.to_act == 1  # second duel started


def test_pica_pica_falta_envido_is_six():
    p = PicaPicaHand(HANDS, opener=0, scores=(20, 0))
    act(p, K.FALTA_ENVIDO)
    act(p, K.QUIERO)
    assert p.current.points == [0, 6]


def test_pica_pica_stops_when_a_team_reaches_30():
    p = PicaPicaHand(HANDS, opener=0, scores=(29, 0))
    act(p, K.DECK)  # seat 0 leaves the first duel, team 1 scores 1
    assert not p.finished
    act(p, K.DECK)  # seat 1 leaves the second duel, team 0 reaches 30
    assert p.finished and p.match_point
    assert len(p.duels) == 2


# --- what an envido call is worth while it waits (both modes) ---


def test_envido_stakes_while_the_call_waits():
    # Annex B.2: envido accepted = 2, no accepted = 1 to the chanter's team.
    h = full_table()
    assert h.envido_stakes() is None
    act(h, K.ENVIDO)  # seat 0, team 0
    assert h.envido_stakes() == ((2, 2), 1, 0)
    act(h, K.ENVIDO)  # seat 1 raises: envido envido
    assert h.envido_stakes() == ((4, 4), 2, 1)
    act(h, K.QUIERO)
    assert h.envido_stakes() is None


def test_falta_envido_stakes_depend_on_who_wins_it():
    # Annex B.3: both in the lower half, the falta is worth what the winner lacks.
    h = full_table(scores=(3, 10))
    act(h, K.FALTA_ENVIDO)
    assert h.envido_stakes() == ((27, 20), 1, 0)
