"""Modo Fiesta in chinchón (docs/party-mode.md §11): the run on the shared core and each
modifier's rule, cited from docs/reglamento-chinchon.md where a modifier changes one. Every
modifier is played to the end of whole partidas at every table size."""

import random

import pytest

from app.chinchon.game import ChinchonError, Config, Hand, Move, Partida, Phase
from app.chinchon.party import REGISTRY, ChinchonParty
from app.party.core import PartySetup
from tests.chinchon.test_game import c, cs, set_hand


def party_partida(*ids: str, players=2, seed=0, **options) -> Partida:
    config = Config(players=players, **options)
    party = ChinchonParty(PartySetup(modifiers=ids or None, seed=seed), config)
    return Partida(config, random.Random(seed), party=party)


def rigged(*ids: str, **options) -> Hand:
    """A hand with these modifiers in play."""
    config = Config(players=3, deck=48, **options)
    return Hand(config, [0, 1, 2], 2, random.Random(1), rules=[REGISTRY[i]() for i in ids])


def play_hand(partida: Partida, rng: random.Random) -> None:
    hand = partida.hand
    assert hand is not None
    for _ in range(3000):
        if hand.finished:
            break
        seat = hand.to_act
        assert seat is not None
        legal = hand.legal(seat)
        cuts = [m for m in legal if m.kind == "cortar"]
        hand.play(seat, cuts[0] if cuts else rng.choice(legal))
    assert hand.finished
    partida.close()


def test_a_run_drafts_chinchon_modifiers_with_one_score_instant_at_most():
    for seed in range(20):
        deck = ChinchonParty(PartySetup(seed=seed), Config()).schedule.deck
        assert len(deck) == 5 and set(deck) <= set(REGISTRY)
        assert sum(m in {"al_reves", "borron"} for m in deck) <= 1
        assert sum(REGISTRY[m].kind == "etapa" for m in deck) <= 3


def test_one_reveal_every_two_hands_at_the_deal():
    partida = party_partida("corte_libre", "menos_veinte")
    rng = random.Random(4)
    revealed = []
    for _ in range(4):
        if partida.finished:
            break
        hand = partida.deal()
        revealed.append(len(partida.party.revealed))  # type: ignore[union-attr]
        if hand.events[0].kind == "modificador":
            assert hand.events[0].power in ("corte_libre", "menos_veinte")
        play_hand(partida, rng)
    assert revealed[:3] == [0, 0, 1]


def test_corte_libre_cuts_with_ten_loose_points():
    """(C6.1) Five points at most, ten under Corte libre."""
    hand = rigged("corte_libre")
    set_hand(hand, 0, cs("3o 4o 5o 7c 7e 7b 9b 12c"))
    assert hand.cut_with(0, c("12c")) is not None  # 9 loose
    plain = rigged()
    set_hand(plain, 0, cs("3o 4o 5o 7c 7e 7b 9b 12c"))
    assert plain.cut_with(0, c("12c")) is None


def test_menos_veinte_scores_a_clean_cut_minus_twenty():
    """(C7.2) Minus ten, minus twenty under Menos veinte, with or without the option."""
    for menos in (True, False):
        hand = rigged("menos_veinte", menos_diez=menos)
        set_hand(hand, 0, cs("3o 4o 5o 7c 7e 7b 7o 12c"))
        hand.play(0, Move("cortar", card=c("12c")))
        assert hand.points[0] == -20


def test_pozo_cerrado_leaves_only_the_mazo():
    """(C4.1) The pozo's top card can't be taken."""
    hand = rigged("pozo_cerrado")
    seat = hand.to_act
    assert seat is not None and hand.legal(seat) == [Move("robar", "mazo")]
    with pytest.raises(ChinchonError, match="closed"):
        hand.play(seat, Move("robar", "pozo"))


def test_mazo_corto_ends_the_hand_when_the_mazo_runs_out():
    """(C7.4) No rebuilt mazo under Mazo corto."""
    hand = rigged("mazo_corto")
    hand.stock = hand.stock[:1]
    seat = hand.to_act
    assert seat is not None
    hand.play(seat, Move("robar", "mazo"))
    throw = next(x for x in hand.hands[seat] if hand.can_throw(x))
    hand.play(seat, Move("tirar", card=throw))
    assert hand.finished and not hand.rebuilt and hand.cutter is None


def test_doble_o_nada_doubles_the_count():
    hand = rigged("doble_o_nada")
    set_hand(hand, 0, cs("3o 4o 5o 7c 7e 7b 4b 12c"))
    hand.play(0, Move("cortar", card=c("12c")))
    assert hand.points[0] == 8  # 4 loose, doubled


def test_borron_takes_ten_points_off():
    partida = party_partida("borron", players=3)
    partida.scores = [40, 5, 20]
    REGISTRY["borron"](seat=0).on_reveal(partida)
    REGISTRY["borron"](seat=1).on_reveal(partida)
    assert partida.scores == [30, 0, 20]


def test_al_reves_swaps_the_most_and_the_fewest_by_fifteen_at_most():
    partida = party_partida("al_reves", players=3)
    partida.scores = [40, 32, 30]
    REGISTRY["al_reves"]().on_reveal(partida)
    assert partida.scores == [30, 32, 40]
    partida.scores = [90, 50, 10]
    partida.out = {1}
    REGISTRY["al_reves"]().on_reveal(partida)
    assert partida.scores == [75, 50, 25]


def test_segunda_vida_brings_its_holder_back_once():
    """(C8.1, C8.2) Past the limit, back with the highest score still in, once."""
    partida = party_partida("segunda_vida", players=3)
    party = partida.party
    assert party is not None
    holder = REGISTRY["segunda_vida"](seat=1)
    party.permanents.append(holder)
    partida.deal()
    partida.scores = [60, 98, 40]
    hand = partida.hand
    assert hand is not None
    hand.points = {0: 5, 1: 10, 2: 3}
    hand.phase = Phase.OVER
    partida.close()
    assert 1 not in partida.out and partida.scores[1] == 65
    assert holder not in party.permanents
    assert [e.kind for e in partida.events][-1] == "reenganche"


def test_a_sorteo_favours_the_player_with_the_most_points():
    hits = 0
    for seed in range(200):
        partida = party_partida("borron", players=2, seed=seed)
        partida.party.schedule.step = 0  # type: ignore[union-attr]
        partida.scores = [10, 90]
        partida.deal()
        hits += partida.party.revealed[0].side == 1  # type: ignore[union-attr]
    assert hits > 140  # 0.5 + 0.02 x 16 = 82%


@pytest.mark.parametrize("mod_id", sorted(REGISTRY))
@pytest.mark.parametrize("players", [2, 3, 4])
def test_every_modifier_plays_whole_partidas(mod_id, players):
    for seed in range(2):
        partida = party_partida(mod_id, players=players, seed=seed, reenganche=seed == 1)
        partida.party.schedule.step = 1  # type: ignore[union-attr]
        rng = random.Random(seed)
        for _ in range(80):
            if partida.finished:
                break
            partida.deal()
            play_hand(partida, rng)
        assert partida.finished
        assert [r.id for r in partida.party.revealed] == [mod_id]  # type: ignore[union-attr]
