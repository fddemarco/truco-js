import random

from app.truco.config import GameConfig
from app.truco.hand import Action, ActionKind, Contest
from app.truco.signals import Sena
from app.truco.table import order_from
from tests.truco.test_hand import HANDS

K = ActionKind


def redonda(p: float, q: float, seed: int = 0, e: float = 0) -> Contest:
    config = GameConfig(sena_notice_p=p, sena_leak_q=q, sena_error_e=e)
    return Contest(order_from(0), HANDS, pica_pica=False, config=config, rng=random.Random(seed))


def has_sena(contest: Contest) -> bool:
    return any(a.kind == K.SENA for a in contest.legal_actions())


def test_senas_are_free_actions_up_to_the_limit_per_turn():
    # Strict only: the reglamento sets no limit (14.4, Anexo C); the engine caps señas per
    # turn (senas_per_turn, 3 by default) so a turn always ends.
    h = redonda(1, 0)
    assert has_sena(h)
    for _ in range(3):
        h.apply(Action.signal(Sena.ANCHO_DE_ESPADAS))
        assert h.to_act == 0  # the turn is not used up
    assert not has_sena(h)
    h.apply(Action.play(HANDS[0][0]))
    assert h.to_act == 1 and has_sena(h)


def test_senas_per_turn_is_configurable():
    config = GameConfig(sena_notice_p=1, sena_leak_q=0, senas_per_turn=1)
    h = Contest(order_from(0), HANDS, pica_pica=False, config=config, rng=random.Random(0))
    h.apply(Action.signal(Sena.TRES))
    assert not has_sena(h)
    config = GameConfig(senas_per_turn=0)
    h = Contest(order_from(0), HANDS, pica_pica=False, config=config, rng=random.Random(0))
    assert not has_sena(h)


def test_a_game_pickled_before_the_count_still_signals():
    h = redonda(1, 0)
    h.__dict__.pop("_signals")
    assert has_sena(h)


def test_only_the_player_to_act_can_signal():
    h = redonda(1, 0)
    assert h.actions_for(3) == []


def test_teammates_notice_and_rivals_detect_by_chance():
    h = redonda(1, 0)
    h.apply(Action.signal(Sena.TRES))
    assert [s.sena for s in h.senas_seen(4)] == [Sena.TRES]
    assert h.senas_seen(4)[0].seat == 0
    assert all(h.senas_seen(rival) == [] for rival in (1, 3, 5))

    h = redonda(0, 1)
    h.apply(Action.signal(Sena.TRES))
    assert h.senas_seen(2) == [] and h.senas_seen(4) == []
    assert all(len(h.senas_seen(rival)) == 1 for rival in (3, 5))


def test_only_faces_across_the_table_are_seen():
    # 14.4 and the 3-3 layout: seat 0 sits with 1 and 2; 3, 4 and 5 are across.
    h = redonda(1, 1)
    h.apply(Action.signal(Sena.TRES))
    assert h.senas_seen(2) == []  # teammate on the same side
    assert h.senas_seen(1) == []  # rival on the same side
    assert all(len(h.senas_seen(s)) == 1 for s in (3, 4, 5))


def test_notice_rate_follows_the_configured_probability():
    noticed = 0
    for seed in range(500):
        h = redonda(0.8, 0.15, seed)
        h.apply(Action.signal(Sena.DOS))
        noticed += len(h.senas_seen(4))
    assert 0.74 < noticed / 500 < 0.86


def test_sena_records_the_ronda():
    h = redonda(1, 0)
    for _ in range(6):
        h.apply(Action.play(h.hands[h.to_act][0]))
    assert h.to_act == 0  # the 1 de espadas won the first ronda
    h.apply(Action.signal(Sena.TRES))
    assert h.senas_seen(4)[0].ronda == 1


def test_in_a_duelo_only_the_rival_can_see_it():
    duel = Contest(
        [0, 3],
        {0: HANDS[0], 3: HANDS[3]},
        pica_pica=True,
        config=GameConfig(sena_notice_p=1, sena_leak_q=1),
    )
    duel.apply(Action.signal(Sena.BUEN_ENVIDO))
    assert len(duel.senas_seen(3)) == 1
    assert duel.senas_seen(2) == []  # not in this duelo


def test_only_the_official_senas_are_offered():
    # C.2/C.3: no seña for figures (08–10) nor for having no truco cards (11).
    h = redonda(1, 0)
    offered = {a.sena for a in h.legal_actions() if a.kind == K.SENA}
    assert offered == set(Sena)
    assert {s.value for s in offered} == {f"sena_{n:02}" for n in (1, 2, 3, 4, 5, 6, 7, 12)}


def test_transmission_error_misreads_the_sena_for_another():
    # Strict only (C.2 señas, 14.4 who can see them): an observer who notices a seña misreads
    # it with probability e, as one of the other seven, for partners and rivals alike.
    h = redonda(1, 1, e=1)
    h.apply(Action.signal(Sena.TRES))
    for observer in (3, 4, 5):
        [seen] = h.senas_seen(observer)
        assert seen.seat == 0 and seen.sena != Sena.TRES


def test_transmission_error_rate_and_spread():
    reads: dict[Sena, int] = {}
    for seed in range(700):
        h = redonda(1, 0, seed, e=0.5)
        h.apply(Action.signal(Sena.DOS))
        [seen] = h.senas_seen(4)
        reads[seen.sena] = reads.get(seen.sena, 0) + 1
    assert 0.44 < reads[Sena.DOS] / 700 < 0.56
    assert set(reads) == set(Sena)  # every other seña turns up


def test_no_error_draw_when_e_is_zero():
    # e = 0 draws nothing, so games recorded before the error existed replay the same.
    a, b = redonda(0.8, 0.15, 3), redonda(0.8, 0.15, 3, e=0)
    a.apply(Action.signal(Sena.DOS))
    b.apply(Action.signal(Sena.DOS))
    assert a.rng.random() == b.rng.random()


def test_off_turn_senas_when_configured():
    # Strict, with senas_off_turn: the reglamento lets any active player make señas at any
    # time (14.4); the player to act still decides the game's next move.
    config = GameConfig(sena_notice_p=1, sena_leak_q=0, senas_off_turn=True)
    h = Contest(order_from(0), HANDS, pica_pica=False, config=config, rng=random.Random(0))
    off = h.actions_for(4)
    assert {a.kind for a in off} == {K.SENA} and len(off) == len(Sena)
    h.apply(Action.signal(Sena.DOS), seat=4)
    assert h.to_act == 0
    assert [s.sena for s in h.senas_seen(0)] == [Sena.DOS]  # seat 0 is across from 4
    for _ in range(2):
        h.apply(Action.signal(Sena.DOS), seat=4)
    assert h.actions_for(4) == []  # its 3 for this turn
    h.apply(Action.play(HANDS[0][0]))
    assert len(h.actions_for(4)) == len(Sena)  # a new turn


def test_no_off_turn_senas_by_default():
    h = redonda(1, 0)
    assert h.actions_for(4) == []


def test_a_person_never_misses_a_partners_sena():
    # 14.4: what a bot signs waits for the person to look at it, so chance only settles what
    # bots notice, and what escapes to the rivals.
    h = redonda(0, 0)
    h.people = frozenset({3, 4})
    h.apply(Action.signal(Sena.TRES))
    assert [s.sena for s in h.senas_seen(4)] == [Sena.TRES]  # a partner across
    assert h.senas_seen(2) == []  # a partner, but a bot
    assert h.senas_seen(3) == []  # a rival: only by the leak
