from collections import Counter

from app.games.stats import MatchLog, facts, furthest_behind, scorers, summaries
from app.truco.cards import Card, Suit
from app.truco.hand import Action, ActionKind, Contest


def c(number: int, suit: str) -> Card:
    return Card(number, Suit(suit))


STRONG = [c(1, "sword"), c(1, "club"), c(7, "sword")]  # the three best cards (Annex A)
WEAK = [c(4, "cup"), c(4, "coin"), c(5, "club")]
TALLY_33 = [c(7, "coin"), c(6, "coin"), c(4, "club")]


def by_key(log: MatchLog, winner: int | None = None) -> dict:
    return {f.key: f for f in facts(log, winner)}


def test_no_deal_no_facts():
    assert facts(MatchLog()) == []
    assert summaries(MatchLog()) == []


def test_luck_and_best_hands_come_from_the_cards_dealt():
    log = MatchLog()
    log.deal(1, {0: STRONG, 1: WEAK, 2: TALLY_33})
    f = by_key(log)
    assert f["luckiest"].seat == 0 and f["unluckiest"].seat == 1
    assert f["strongest_hand"].seat == 0 and f["strongest_hand"].cards == tuple(STRONG)
    assert (f["best_tally"].seat, f["best_tally"].value, f["best_tally"].hand_no) == (2, 33, 1)


def test_the_liar_sings_on_weak_hands_and_declares_false_numbers():
    log = MatchLog()
    log.deal(1, {0: STRONG, 1: WEAK, 2: TALLY_33})
    log.move(0, "truco")  # strong hand: no bluff
    log.move(1, "truco")  # weak hand: bluff
    log.move(1, "envido")  # tally 9: bluff
    log.move(2, "envido")  # 33: no bluff
    log.move(2, "declare", 33)  # the truth
    log.move(0, "declare", 30)  # tally 7: a lie
    f = by_key(log)
    assert (f["liar"].seat, f["liar"].value) == (1, 2)
    assert (f["loudest"].seat, f["loudest"].value) == (1, 2)  # truco + envido


def test_counts_skip_what_nobody_did():
    log = MatchLog()
    log.deal(1, {0: STRONG, 1: WEAK})
    log.move(1, "round")
    log.move(1, "envido_resolved")
    f = by_key(log)
    assert f["rounds"].seat == 1 and f["envido_king"].seat == 1
    assert "prudent" not in f and "liar" not in f


def test_each_player_has_their_own_summary():
    log = MatchLog()
    log.deal(1, {0: STRONG, 1: WEAK})
    log.move(1, "envido")  # tally 9: a bluff
    log.move(0, "no_quiero")
    log.move(0, "truco")
    log.move(1, "quiero")
    log.move(0, "round")
    log.move(None, "round")  # a tie is nobody's
    log.deal(2, {0: WEAK, 1: TALLY_33})
    log.move(1, "envido")
    log.move(0, "quiero")
    log.move(1, "envido_resolved")
    log.move(1, "retruco")
    log.move(0, "fold")
    zero, one = summaries(log)

    assert (zero.seat, one.seat) == (0, 1)
    assert zero.strength == round((sum(c.rank for c in STRONG + WEAK)) / 2, 1)
    assert (zero.best_hand.hand_no, zero.best_hand.cards) == (1, tuple(STRONG))
    assert (one.best_hand.hand_no, one.best_hand.cards) == (2, tuple(TALLY_33))
    assert (one.best_tally.value, one.best_tally.hand_no) == (33, 2)
    assert (zero.rounds, one.rounds) == (1, 0)
    assert (zero.envidos, one.envidos) == (0, 1)
    assert (zero.truco_calls, zero.envido_calls) == (1, 0)
    assert (one.truco_calls, one.envido_calls) == (1, 2)
    assert (zero.quieros, zero.no_quieros, zero.decks) == (1, 1, 1)
    assert (one.quieros, one.no_quieros, one.decks) == (1, 0, 0)
    assert one.bluffs >= 1 and zero.bluffs == 0


def test_the_facts_are_the_summaries_best():
    log = MatchLog()
    log.deal(1, {0: STRONG, 1: WEAK, 2: TALLY_33})
    for seat, kind in [(1, "truco"), (1, "envido"), (2, "round"), (0, "no_quiero")]:
        log.move(seat, kind)
    f = by_key(log)
    players = summaries(log)
    assert f["luckiest"].value == max(p.strength for p in players)
    assert f["strongest_hand"].cards == players[0].best_hand.cards
    assert f["best_tally"].value == players[2].best_tally.value
    assert f["liar"].value == players[1].bluffs
    assert f["loudest"].value == players[1].truco_calls + players[1].envido_calls
    assert f["rounds"].value == players[2].rounds
    assert f["prudent"].value == players[0].no_quieros + players[0].decks


# --- what only the achievements count ------------------------------------------------------------


def test_a_seat_that_never_had_its_turn_owes_no_signal():
    log = MatchLog()
    log.deal(1, {0: STRONG, 1: WEAK})
    log.turn(0)
    log.turn(0)  # its turn again, in the next round
    log.move(0, "signal")
    log.move(0, "signal")
    log.deal(2, {0: STRONG, 1: WEAK})
    log.move(0, "signal")  # the hand ended before its turn
    log.deal(3, {0: STRONG, 1: WEAK})
    log.turn(0)
    zero, one = summaries(log)
    assert (zero.signals, zero.signal_turns, zero.signal_hands) == (3, 2, 1)
    assert (one.signals, one.signal_turns, one.signal_hands) == (0, 0, 0)


def test_the_three_best_cards_are_a_feat_and_so_is_what_the_session_logged():
    log = MatchLog()
    log.deal(1, {0: STRONG, 1: WEAK})
    log.move(1, "perfect_envido")
    log.move(1, "perfect_envido")
    log.move(1, "bluff_won")
    zero, one = summaries(log)
    assert zero.feats == ("famous_hand",)
    assert (one.feats, one.good_bluffs) == (("perfect_envido",), 1)


def test_how_far_behind_each_team_was():
    assert furthest_behind([]) == (0, 0)
    assert furthest_behind([(0, 6), (0, 9), (20, 0), (10, 0)]) == (15, 15)


def play(contest: Contest, *moves: tuple[int, str]) -> Contest:
    """Each move is (seat, a card as "1e" or an action's kind)."""
    suits = {"e": Suit.SWORD, "b": Suit.CLUB, "o": Suit.COIN, "c": Suit.CUP}
    for seat, move in moves:
        if move[0].isdigit():
            action = Action(ActionKind.PLAY, Card(int(move[:-1]), suits[move[-1]]))
        else:
            action = Action(ActionKind(move))
        contest.apply(action, seat)
    return contest


def opener_of_four() -> Contest:
    return Contest(
        [0, 1, 2, 3],
        {
            0: [c(1, "sword"), c(4, "cup"), c(5, "cup")],
            1: [c(4, "coin"), c(5, "coin"), c(6, "club")],
            2: [c(7, "club"), c(6, "cup"), c(1, "club")],
            3: [c(4, "club"), c(5, "club"), c(6, "coin")],
        },
        pica_pica=False,
    )


def test_a_hand_played_out_is_whoever_won_its_last_round():
    first = [(0, "1e"), (1, "4o"), (2, "7b"), (3, "4b")]
    second = [(0, "4c"), (1, "5o"), (2, "1b"), (3, "5b")]
    assert scorers(play(opener_of_four(), *first, *second)) == {2: 1}
    truco = play(opener_of_four(), (0, "truco"), (1, "quiero"), *first, *second)
    assert scorers(truco) == {2: 2}


def test_a_refused_call_is_its_chanter_s_and_an_envido_its_tally_s():
    assert scorers(play(opener_of_four(), (0, "truco"), (1, "no_quiero"))) == {0: 1}
    # the envido is its tally's, and the truco that came after it 0's, who sang it
    hand = play(opener_of_four(), (0, "envido"), (1, "quiero"))
    assert hand.envido is not None and hand.envido.winner_seat is not None
    winner = hand.envido.winner_seat
    play(hand, (0, "truco"), (1, "no_quiero"))
    assert scorers(hand) == Counter({winner: 2}) + Counter({0: 1})
    refused = play(opener_of_four(), (0, "envido"), (1, "no_quiero"))
    assert scorers(refused) == {0: 1}


def test_points_nobody_won_are_only_of_who_is_alone():
    assert scorers(play(opener_of_four(), (0, "team_fold"))) == {}
    alone = Contest([0, 1], {0: WEAK, 1: STRONG}, pica_pica=False)
    assert scorers(play(alone, (0, "fold"))) == {1: 1}


def test_the_mvp_brought_in_the_most_points():
    log = MatchLog()
    log.deal(1, {0: STRONG, 1: WEAK, 2: TALLY_33, 3: WEAK})
    log.score([play(opener_of_four(), (0, "truco"), (1, "no_quiero"))])
    log.score(
        [play(opener_of_four(), (0, "envido"), (1, "quiero"), (0, "truco"), (1, "no_quiero"))]
    )
    # the same hand said again, not added up
    points = [p.points or 0 for p in summaries(log)]
    assert sum(points) == 3
    # of the team that won, whatever a rival brought in
    for winner in (0, 1):
        best = max(points[winner], points[winner + 2])
        mvp = by_key(log, winner).get("mvp")
        assert (mvp.value if mvp else 0) == best
        assert mvp is None or mvp.seat % 2 == winner
    assert "mvp" not in by_key(log)


def test_a_match_saved_before_the_points_has_no_mvp():
    log = MatchLog()
    del log.scored
    log.deal(1, {0: STRONG, 1: WEAK})
    log.score([])
    assert "mvp" not in by_key(log, 1)
    assert [p.points for p in summaries(log)] == [None, None]
