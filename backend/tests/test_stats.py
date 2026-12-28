from collections import Counter

from app.games.stats import PartidoLog, facts, furthest_behind, scorers, summaries
from app.truco.cards import Card, Suit
from app.truco.hand import Action, ActionKind, Contest


def c(number: int, suit: str) -> Card:
    return Card(number, Suit(suit))


STRONG = [c(1, "espada"), c(1, "basto"), c(7, "espada")]  # the three best cards (Anexo A)
WEAK = [c(4, "copa"), c(4, "oro"), c(5, "basto")]
TANTO_33 = [c(7, "oro"), c(6, "oro"), c(4, "basto")]


def by_key(log: PartidoLog, winner: int | None = None) -> dict:
    return {f.key: f for f in facts(log, winner)}


def test_no_deal_no_facts():
    assert facts(PartidoLog()) == []
    assert summaries(PartidoLog()) == []


def test_luck_and_best_hands_come_from_the_cards_dealt():
    log = PartidoLog()
    log.deal(1, {0: STRONG, 1: WEAK, 2: TANTO_33})
    f = by_key(log)
    assert f["manos"].value == 1
    assert f["luckiest"].seat == 0 and f["unluckiest"].seat == 1
    assert f["strongest_hand"].seat == 0 and f["strongest_hand"].cards == tuple(STRONG)
    assert (f["best_tanto"].seat, f["best_tanto"].value, f["best_tanto"].mano) == (2, 33, 1)


def test_the_liar_sings_on_weak_hands_and_declares_false_numbers():
    log = PartidoLog()
    log.deal(1, {0: STRONG, 1: WEAK, 2: TANTO_33})
    log.move(0, "truco")  # strong hand: no bluff
    log.move(1, "truco")  # weak hand: bluff
    log.move(1, "envido")  # tanto 9: bluff
    log.move(2, "envido")  # 33: no bluff
    log.move(2, "declarar", 33)  # the truth
    log.move(0, "declarar", 30)  # tanto 7: a lie
    f = by_key(log)
    assert (f["liar"].seat, f["liar"].value) == (1, 2)
    assert (f["loudest"].seat, f["loudest"].value) == (1, 2)  # truco + envido


def test_counts_skip_what_nobody_did():
    log = PartidoLog()
    log.deal(1, {0: STRONG, 1: WEAK})
    log.move(1, "ronda")
    log.move(1, "envido_resuelto")
    f = by_key(log)
    assert f["rondas"].seat == 1 and f["envido_king"].seat == 1
    assert "prudent" not in f and "liar" not in f


def test_each_player_has_their_own_summary():
    log = PartidoLog()
    log.deal(1, {0: STRONG, 1: WEAK})
    log.move(1, "envido")  # tanto 9: a bluff
    log.move(0, "no_quiero")
    log.move(0, "truco")
    log.move(1, "quiero")
    log.move(0, "ronda")
    log.move(None, "ronda")  # a parda is nobody's
    log.deal(2, {0: WEAK, 1: TANTO_33})
    log.move(1, "envido")
    log.move(0, "quiero")
    log.move(1, "envido_resuelto")
    log.move(1, "retruco")
    log.move(0, "me_voy_al_mazo")
    zero, one = summaries(log)

    assert (zero.seat, one.seat) == (0, 1)
    assert zero.strength == round((sum(c.rank for c in STRONG + WEAK)) / 2, 1)
    assert (zero.best_hand.mano, zero.best_hand.cards) == (1, tuple(STRONG))
    assert (one.best_hand.mano, one.best_hand.cards) == (2, tuple(TANTO_33))
    assert (one.best_tanto.value, one.best_tanto.mano) == (33, 2)
    assert (zero.rondas, one.rondas) == (1, 0)
    assert (zero.envidos, one.envidos) == (0, 1)
    assert (zero.truco_cantos, zero.envido_cantos) == (1, 0)
    assert (one.truco_cantos, one.envido_cantos) == (1, 2)
    assert (zero.quieros, zero.no_quieros, zero.mazos) == (1, 1, 1)
    assert (one.quieros, one.no_quieros, one.mazos) == (1, 0, 0)
    assert one.bluffs >= 1 and zero.bluffs == 0


def test_the_facts_are_the_summaries_best():
    log = PartidoLog()
    log.deal(1, {0: STRONG, 1: WEAK, 2: TANTO_33})
    for seat, kind in [(1, "truco"), (1, "envido"), (2, "ronda"), (0, "no_quiero")]:
        log.move(seat, kind)
    f = by_key(log)
    players = summaries(log)
    assert f["luckiest"].value == max(p.strength for p in players)
    assert f["strongest_hand"].cards == players[0].best_hand.cards
    assert f["best_tanto"].value == players[2].best_tanto.value
    assert f["liar"].value == players[1].bluffs
    assert f["loudest"].value == players[1].truco_cantos + players[1].envido_cantos
    assert f["rondas"].value == players[2].rondas
    assert f["prudent"].value == players[0].no_quieros + players[0].mazos


# --- what only the achievements count ------------------------------------------------------------


def test_a_seat_that_never_had_its_turn_owes_no_sena():
    log = PartidoLog()
    log.deal(1, {0: STRONG, 1: WEAK})
    log.turn(0)
    log.turn(0)  # its turn again, in the next ronda
    log.move(0, "sena")
    log.move(0, "sena")
    log.deal(2, {0: STRONG, 1: WEAK})
    log.move(0, "sena")  # the mano ended before its turn
    log.deal(3, {0: STRONG, 1: WEAK})
    log.turn(0)
    zero, one = summaries(log)
    assert (zero.senas, zero.sena_turns, zero.sena_manos) == (3, 2, 1)
    assert (one.senas, one.sena_turns, one.sena_manos) == (0, 0, 0)


def test_the_three_best_cards_are_a_feat_and_so_is_what_the_session_logged():
    log = PartidoLog()
    log.deal(1, {0: STRONG, 1: WEAK})
    log.move(1, "envido_perfecto")
    log.move(1, "envido_perfecto")
    log.move(1, "farol_ganado")
    zero, one = summaries(log)
    assert zero.feats == ("mano_sonada",)
    assert (one.feats, one.good_bluffs) == (("envido_perfecto",), 1)


def test_how_far_behind_each_team_was():
    assert furthest_behind([]) == (0, 0)
    assert furthest_behind([(0, 6), (0, 9), (20, 0), (10, 0)]) == (15, 15)


def play(contest: Contest, *moves: tuple[int, str]) -> Contest:
    """Each move is (seat, a card as "1e" or an action's kind)."""
    suits = {s.value[0]: s for s in Suit}
    for seat, move in moves:
        if move[0].isdigit():
            action = Action(ActionKind.PLAY, Card(int(move[:-1]), suits[move[-1]]))
        else:
            action = Action(ActionKind(move))
        contest.apply(action, seat)
    return contest


def mano_of_four() -> Contest:
    return Contest(
        [0, 1, 2, 3],
        {
            0: [c(1, "espada"), c(4, "copa"), c(5, "copa")],
            1: [c(4, "oro"), c(5, "oro"), c(6, "basto")],
            2: [c(7, "basto"), c(6, "copa"), c(1, "basto")],
            3: [c(4, "basto"), c(5, "basto"), c(6, "oro")],
        },
        pica_pica=False,
    )


def test_a_mano_played_out_is_whoever_won_its_last_ronda():
    first = [(0, "1e"), (1, "4o"), (2, "7b"), (3, "4b")]
    second = [(0, "4c"), (1, "5o"), (2, "1b"), (3, "5b")]
    assert scorers(play(mano_of_four(), *first, *second)) == {2: 1}
    truco = play(mano_of_four(), (0, "truco"), (1, "quiero"), *first, *second)
    assert scorers(truco) == {2: 2}


def test_a_refused_canto_is_its_chanter_s_and_an_envido_its_tanto_s():
    assert scorers(play(mano_of_four(), (0, "truco"), (1, "no_quiero"))) == {0: 1}
    # the envido is its tanto's, and the truco that came after it 0's, who sang it
    mano = play(mano_of_four(), (0, "envido"), (1, "quiero"))
    assert mano.envido is not None and mano.envido.winner_seat is not None
    winner = mano.envido.winner_seat
    play(mano, (0, "truco"), (1, "no_quiero"))
    assert scorers(mano) == Counter({winner: 2}) + Counter({0: 1})
    refused = play(mano_of_four(), (0, "envido"), (1, "no_quiero"))
    assert scorers(refused) == {0: 1}


def test_points_nobody_won_are_only_of_who_is_alone():
    assert scorers(play(mano_of_four(), (0, "nos_vamos_al_mazo"))) == {}
    alone = Contest([0, 1], {0: WEAK, 1: STRONG}, pica_pica=False)
    assert scorers(play(alone, (0, "me_voy_al_mazo"))) == {1: 1}


def test_the_mvp_brought_in_the_most_points():
    log = PartidoLog()
    log.deal(1, {0: STRONG, 1: WEAK, 2: TANTO_33, 3: WEAK})
    log.score([play(mano_of_four(), (0, "truco"), (1, "no_quiero"))])
    log.score([play(mano_of_four(), (0, "envido"), (1, "quiero"), (0, "truco"), (1, "no_quiero"))])
    # the same mano said again, not added up
    points = [p.points or 0 for p in summaries(log)]
    assert sum(points) == 3
    # of the team that won, whatever a rival brought in
    for winner in (0, 1):
        best = max(points[winner], points[winner + 2])
        mvp = by_key(log, winner).get("mvp")
        assert (mvp.value if mvp else 0) == best
        assert mvp is None or mvp.seat % 2 == winner
    assert "mvp" not in by_key(log)


def test_a_partido_saved_before_the_points_has_no_mvp():
    log = PartidoLog()
    del log.scored
    log.deal(1, {0: STRONG, 1: WEAK})
    log.score([])
    assert "mvp" not in by_key(log, 1)
    assert [p.points for p in summaries(log)] == [None, None]
