"""Modo Fiesta in escoba (docs/party-mode.md §11): the run on the shared core and each
modifier's rule. Every modifier is played to the end of whole partidas in every format."""

import random

import pytest

from app.escoba.game import Config, Count, EscobaFormat, Partida
from app.escoba.party import REGISTRY, EscobaParty, reveal_step
from app.party.core import BUDGETS, Intensity, PartySetup

FORMATS = list(EscobaFormat)


def party_partida(*ids: str, fmt=EscobaFormat.MANO_A_MANO, target=15, seed=0) -> Partida:
    config = Config(fmt, target)
    party = EscobaParty(PartySetup(modifiers=ids or None, seed=seed), config)
    return Partida(config, random.Random(seed), party=party)


def play_hand(partida: Partida, rng: random.Random) -> None:
    hand = partida.hand
    assert hand is not None
    while not hand.finished:
        seat = hand.to_act
        assert seat is not None
        hand.play(seat, rng.choice(hand.legal(seat)))
    partida.close()


def test_a_run_drafts_escoba_modifiers_within_the_budget():
    for seed in range(20):
        party = EscobaParty(PartySetup(seed=seed), Config())
        deck = party.schedule.deck
        assert len(deck) == 5 and len(set(deck)) == 5 and set(deck) <= set(REGISTRY)
        low, high, _ = BUDGETS[Intensity.NORMAL]
        assert low - 2 <= sum(REGISTRY[m].power for m in deck) <= high + 2
        assert sum(m in {"al_reves", "robin_hood"} for m in deck) <= 1
        assert sum(REGISTRY[m].kind == "etapa" for m in deck) <= 3


def test_the_same_seed_draws_the_same_deck():
    a = EscobaParty(PartySetup(seed=7), Config())
    b = EscobaParty(PartySetup(seed=7), Config())
    assert a.schedule.deck == b.schedule.deck


@pytest.mark.parametrize(("target", "step"), [(15, 5), (21, 7), (30, 10)])
def test_one_reveal_every_third_of_the_target_at_the_deal(target, step):
    assert reveal_step(target) == step
    partida = party_partida("escoba_doble", "fiebre_de_oro", target=target)
    partida.deal()
    assert not partida.party.revealed  # type: ignore[union-attr]
    play_hand(partida, random.Random(1))
    partida.score = [step, 0]
    hand = partida.deal()
    assert hand.events[0].kind == "modificador" and hand.events[0].power in REGISTRY
    assert len(partida.party.revealed) == 1  # type: ignore[union-attr]


def test_escoba_doble_counts_each_escoba_twice():
    mod = REGISTRY["escoba_doble"]()
    assert mod.count(0, Count(escobas=2, oros=1)).total == 5


def test_fiebre_de_oro_doubles_the_oros_and_the_siete():
    mod = REGISTRY["fiebre_de_oro"]()
    assert mod.count(0, Count(oros=1, siete=1, cartas=1)).total == 5


def test_doble_o_nada_doubles_one_hand_then_ends():
    partida = party_partida("doble_o_nada")
    partida.party.schedule.step = 1  # type: ignore[union-attr]
    partida.deal()
    play_hand(partida, random.Random(2))
    partida.score = [1, 0]
    hand = partida.deal()
    assert [type(m).__name__ for m in hand.rules] == ["DobleONada"]
    play_hand(partida, random.Random(3))
    assert hand.result is not None
    assert all(c.total % 2 == 0 for c in hand.result)
    assert partida.party.stage is None  # type: ignore[union-attr]


def test_resto_mio_gives_the_rest_to_its_team():
    mod = REGISTRY["resto_mio"](team=1)
    assert mod.resto(0) == 1 and mod.resto(1) == 1


def test_propina_scores_one_but_never_the_winning_point():
    partida = party_partida("propina")
    mod = REGISTRY["propina"](team=0)
    partida.score = [3, 9]
    mod.on_reveal(partida)
    assert partida.score == [4, 9]
    partida.score = [14, 0]
    mod.on_reveal(partida)
    assert partida.score == [14, 0]


@pytest.mark.parametrize(
    ("before", "after"), [([9, 6], [6, 9]), ([12, 2], [7, 7]), ([4, 4], [4, 4])]
)
def test_al_reves_swaps_the_leader_and_the_last_by_five_at_most(before, after):
    partida = party_partida("al_reves")
    partida.score = list(before)
    REGISTRY["al_reves"]().on_reveal(partida)
    assert partida.score == after


def test_robin_hood_gives_two_points_never_past_the_leader():
    partida = party_partida("robin_hood", fmt=EscobaFormat.TRES)
    partida.score = [10, 3, 6]
    REGISTRY["robin_hood"]().on_reveal(partida)
    assert partida.score == [8, 5, 6]
    partida.score = [5, 4, 4]
    REGISTRY["robin_hood"]().on_reveal(partida)
    assert partida.score == [5, 4, 4]


def test_a_sorteo_modifier_goes_to_some_team_and_its_ledger():
    partida = party_partida("resto_mio")
    partida.party.schedule.step = 1  # type: ignore[union-attr]
    partida.score = [0, 6]
    partida.deal()
    (reveal,) = partida.party.revealed  # type: ignore[union-attr]
    assert reveal.side in (0, 1)
    assert partida.party.ledger[reveal.side] == 2  # type: ignore[union-attr]
    assert partida.hand.rules[0].team == reveal.side  # type: ignore[union-attr]


@pytest.mark.parametrize("mod_id", sorted(REGISTRY))
@pytest.mark.parametrize("fmt", FORMATS)
def test_every_modifier_plays_whole_partidas(mod_id, fmt):
    for seed in range(3):
        partida = party_partida(mod_id, fmt=fmt, seed=seed)
        partida.party.schedule.step = 1  # type: ignore[union-attr]
        rng = random.Random(seed)
        for _ in range(60):
            if partida.finished:
                break
            partida.deal()
            play_hand(partida, rng)
            assert all(s >= 0 for s in partida.score)
        assert partida.finished
        assert [r.id for r in partida.party.revealed] == [mod_id]  # type: ignore[union-attr]
