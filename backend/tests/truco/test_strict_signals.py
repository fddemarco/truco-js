import random

from app.truco.config import GameConfig
from app.truco.hand import Action, ActionKind, Contest
from app.truco.signals import Signal
from app.truco.table import order_from
from tests.truco.test_hand import HANDS

K = ActionKind


def full_table(p: float, q: float, seed: int = 0, e: float = 0) -> Contest:
    config = GameConfig(signal_notice_p=p, signal_leak_q=q, signal_error_e=e)
    return Contest(order_from(0), HANDS, pica_pica=False, config=config, rng=random.Random(seed))


def has_signal(contest: Contest) -> bool:
    return any(a.kind == K.SIGNAL for a in contest.legal_actions())


def test_signals_are_free_actions_up_to_the_limit_per_turn():
    # Strict only (14.4): signals_per_turn, 3 by default, so that a turn always ends.
    h = full_table(1, 0)
    assert has_signal(h)
    for _ in range(3):
        h.apply(Action.signalling(Signal.ANCHO_OF_SWORDS))
        assert h.to_act == 0  # the turn is not used up
    assert not has_signal(h)
    h.apply(Action.play(HANDS[0][0]))
    assert h.to_act == 1 and has_signal(h)


def test_signals_per_turn_is_configurable():
    config = GameConfig(signal_notice_p=1, signal_leak_q=0, signals_per_turn=1)
    h = Contest(order_from(0), HANDS, pica_pica=False, config=config, rng=random.Random(0))
    h.apply(Action.signalling(Signal.THREE))
    assert not has_signal(h)
    config = GameConfig(signals_per_turn=0)
    h = Contest(order_from(0), HANDS, pica_pica=False, config=config, rng=random.Random(0))
    assert not has_signal(h)


def test_a_game_pickled_before_the_count_still_signals():
    h = full_table(1, 0)
    h.__dict__.pop("_signals")
    assert has_signal(h)


def test_only_the_player_to_act_can_signal():
    h = full_table(1, 0)
    assert h.actions_for(3) == []


def test_teammates_notice_and_rivals_detect_by_chance():
    h = full_table(1, 0)
    h.apply(Action.signalling(Signal.THREE))
    assert [s.signal for s in h.signals_seen(4)] == [Signal.THREE]
    assert h.signals_seen(4)[0].seat == 0
    assert all(h.signals_seen(rival) == [] for rival in (1, 3, 5))

    h = full_table(0, 1)
    h.apply(Action.signalling(Signal.THREE))
    assert h.signals_seen(2) == [] and h.signals_seen(4) == []
    assert all(len(h.signals_seen(rival)) == 1 for rival in (3, 5))


def test_only_faces_across_the_table_are_seen():
    # 14.4 and the 3-3 layout: seat 0 sits with 1 and 2; 3, 4 and 5 are across.
    h = full_table(1, 1)
    h.apply(Action.signalling(Signal.THREE))
    assert h.signals_seen(2) == []  # teammate on the same side
    assert h.signals_seen(1) == []  # rival on the same side
    assert all(len(h.signals_seen(s)) == 1 for s in (3, 4, 5))


def test_notice_rate_follows_the_configured_probability():
    noticed = 0
    for seed in range(500):
        h = full_table(0.8, 0.15, seed)
        h.apply(Action.signalling(Signal.TWO))
        noticed += len(h.signals_seen(4))
    assert 0.74 < noticed / 500 < 0.86


def test_signal_records_the_round():
    h = full_table(1, 0)
    for _ in range(6):
        h.apply(Action.play(h.hands[h.to_act][0]))
    assert h.to_act == 0  # the 1 of swords won the first round
    h.apply(Action.signalling(Signal.THREE))
    assert h.signals_seen(4)[0].round == 1


def test_in_a_duel_only_the_rival_can_see_it():
    duel = Contest(
        [0, 3],
        {0: HANDS[0], 3: HANDS[3]},
        pica_pica=True,
        config=GameConfig(signal_notice_p=1, signal_leak_q=1),
    )
    duel.apply(Action.signalling(Signal.GOOD_ENVIDO))
    assert len(duel.signals_seen(3)) == 1
    assert duel.signals_seen(2) == []  # not in this duel


def test_only_the_official_signals_are_offered():
    # C.2/C.3: no signal for figures (08–10) nor for having no truco cards (11).
    h = full_table(1, 0)
    offered = {a.signal for a in h.legal_actions() if a.kind == K.SIGNAL}
    assert offered == set(Signal)
    assert {s.value for s in offered} == {f"signal_{n:02}" for n in (1, 2, 3, 4, 5, 6, 7, 12)}


def test_transmission_error_misreads_the_signal_for_another():
    # Strict only (C.2 signals, 14.4 who can see them): an observer who notices a signal misreads
    # it with probability e, as one of the other seven, for partners and rivals alike.
    h = full_table(1, 1, e=1)
    h.apply(Action.signalling(Signal.THREE))
    for observer in (3, 4, 5):
        [seen] = h.signals_seen(observer)
        assert seen.seat == 0 and seen.signal != Signal.THREE


def test_transmission_error_rate_and_spread():
    reads: dict[Signal, int] = {}
    for seed in range(700):
        h = full_table(1, 0, seed, e=0.5)
        h.apply(Action.signalling(Signal.TWO))
        [seen] = h.signals_seen(4)
        reads[seen.signal] = reads.get(seen.signal, 0) + 1
    assert 0.44 < reads[Signal.TWO] / 700 < 0.56
    assert set(reads) == set(Signal)  # every other signal turns up


def test_no_error_draw_when_e_is_zero():
    # e = 0 draws nothing, so games recorded before the error existed replay the same.
    a, b = full_table(0.8, 0.15, 3), full_table(0.8, 0.15, 3, e=0)
    a.apply(Action.signalling(Signal.TWO))
    b.apply(Action.signalling(Signal.TWO))
    assert a.rng.random() == b.rng.random()


def test_off_turn_signals_when_configured():
    # Strict, with signals_off_turn: the rulebook lets any active player make signals at any
    # time (14.4); the player to act still decides the game's next move.
    config = GameConfig(signal_notice_p=1, signal_leak_q=0, signals_off_turn=True)
    h = Contest(order_from(0), HANDS, pica_pica=False, config=config, rng=random.Random(0))
    off = h.actions_for(4)
    assert {a.kind for a in off} == {K.SIGNAL} and len(off) == len(Signal)
    h.apply(Action.signalling(Signal.TWO), seat=4)
    assert h.to_act == 0
    assert [s.signal for s in h.signals_seen(0)] == [Signal.TWO]  # seat 0 is across from 4
    for _ in range(2):
        h.apply(Action.signalling(Signal.TWO), seat=4)
    assert h.actions_for(4) == []  # its 3 for this turn
    h.apply(Action.play(HANDS[0][0]))
    assert len(h.actions_for(4)) == len(Signal)  # a new turn


def test_no_off_turn_signals_by_default():
    h = full_table(1, 0)
    assert h.actions_for(4) == []


def test_a_person_never_misses_a_partners_signal():
    # 14.4: what a bot signs waits for the person to look at it, so chance only settles what
    # bots notice, and what escapes to the rivals.
    h = full_table(0, 0)
    h.people = frozenset({3, 4})
    h.apply(Action.signalling(Signal.THREE))
    assert [s.signal for s in h.signals_seen(4)] == [Signal.THREE]  # a partner across
    assert h.signals_seen(2) == []  # a partner, but a bot
    assert h.signals_seen(3) == []  # a rival: only by the leak
