"""Modo Fiesta (docs/party-mode.md): the run (draft, reveals, grants) and each modifier.

Party games are strict mode only for now (party-mode §7), so every test here is strict. Rules
cited are the reglamento's: 7 (rondas and pardas), 11 (envido, B.3 falta envido), 12 (truco),
14.4 (señas), 1.4 (malas/buenas).
"""

import random

import pytest

from app.bots.settings import PRESETS
from app.bots.strategy import choose_action
from app.party.core import BUDGETS, DECK_SIZE, trailing_odds
from app.truco.cards import Card, Suit, new_deck
from app.truco.config import Format, GameConfig, RuleMode
from app.truco.hand import Action, ActionKind, Contest, IllegalAction, Phase
from app.truco.match import Match
from app.truco.party.base import REGISTRY, Grant, Kind, Modifier
from app.truco.party.run import InPlay, PartyRun, catalogue, draft, reveal_step
from app.truco.party.setup import Intensity, PartySetup
from app.truco.scoring import Scoring

K = ActionKind
ONE_V_ONE = GameConfig(format=Format.PICA_PICA, party=PartySetup(seed=0))
PAREJAS = GameConfig(format=Format.PAREJAS, party=PartySetup(seed=0))


def c(number: int, suit: str) -> Card:
    return Card(number, Suit(suit))


# Seat 0 is mano. Tantos: seat 0 has 4 + 7 de oro = 31? no: 1 espada, 7 oro, 4 copa -> 7.
HANDS = {
    0: [c(1, "espada"), c(7, "oro"), c(4, "copa")],  # best 14, tanto 7
    1: [c(3, "basto"), c(5, "basto"), c(6, "copa")],  # tanto 28
}


def run_with(*charges: tuple[str, int], config: GameConfig = ONE_V_ONE) -> PartyRun:
    """A run with no hidden deck and these charges (modifier id, team)."""
    run = PartyRun(PartySetup(modifiers=(), seed=1), config)
    for mod_id, team in charges:
        run.charges[team].append(REGISTRY[mod_id](team=team))
    return run


def duel(run: PartyRun, hands=HANDS, config: GameConfig = ONE_V_ONE, scores=(0, 0)) -> Contest:
    hands = {s: list(h) for s, h in hands.items()}
    dealt = {card for h in hands.values() for card in h}
    deck = [card for card in new_deck() if card not in dealt]
    run.rng.shuffle(deck)
    order = sorted(hands)
    mano = run.start_mano(hands, order, deck)
    return Contest(order, mano.hands, pica_pica=False, scores=scores, config=config, party=mano)


def powers(contest: Contest, seat: int, power: str | None = None) -> list[Action]:
    return [
        a
        for a in contest.actions_for(seat)
        if a.kind == K.PODER and (power is None or a.power == power)
    ]


def stage(run: PartyRun, mod_id: str) -> None:
    run.stage = REGISTRY[mod_id]()


def play_lowest_out(contest: Contest) -> None:
    while not contest.finished:
        seat = contest.to_act
        assert seat is not None
        cards = contest.hands[seat]
        contest.apply(Action.play(min(cards, key=lambda x: x.rank)), seat)


# --- the catalogue ------------------------------------------------------------------------


def test_every_modifier_declares_its_metadata():
    assert len(REGISTRY) >= 20
    for mod_id, cls in REGISTRY.items():
        assert cls.id == mod_id
        assert 1 <= cls.power <= 5
        assert isinstance(cls.kind, Kind) and isinstance(cls.grant, Grant)


def test_a_new_modifier_plugs_in_with_one_class():
    from app.truco.party.base import register

    @register
    class Prueba(Modifier):
        id = "prueba_test"
        scope = REGISTRY["silencio"].scope
        kind = Kind.ETAPA
        grant = Grant.MESA
        power = 1

        def rank(self, card, rank):
            return 1

    try:
        run = run_with()
        stage(run, "prueba_test")
        contest = duel(run)
        contest.apply(Action.play(c(1, "espada")))
        contest.apply(Action.play(c(3, "basto")))
        assert contest.results == [None]  # every card ranks 1: a parda (7.2)
    finally:
        del REGISTRY["prueba_test"]


# --- the draft (§1.2, §2.2) ---------------------------------------------------------------


@pytest.mark.parametrize("intensity", list(Intensity))
@pytest.mark.parametrize("fmt", [Format.PICA_PICA, Format.PAREJAS, Format.REDONDA])
def test_the_deck_fits_the_intensity_budget(intensity, fmt):
    config = GameConfig(format=fmt)
    low, high, legendaries = BUDGETS[intensity]
    for seed in range(40):
        deck = draft(random.Random(seed), config, PartySetup(intensity=intensity))
        mods = [REGISTRY[m] for m in deck]
        assert len(deck) == DECK_SIZE == len(set(deck))
        assert low <= sum(m.power for m in mods) <= high
        assert sum(m.rarity() == "legendaria" for m in mods) <= legendaries
        assert all(m.rarity() != "legendaria" for m in mods[:2])  # escalates
        assert sum(m.id in ("al_reves", "robin_hood", "doble_o_nada") for m in mods) <= 1
        assert all(m.available(config) for m in mods)


def test_partner_modifiers_are_never_drawn_one_against_one():
    for seed in range(60):
        deck = draft(random.Random(seed), ONE_V_ONE, PartySetup(intensity=Intensity.CAOS))
        assert not any(REGISTRY[m].partners_only for m in deck)


def test_the_same_seed_draws_the_same_deck_and_an_allowlist_limits_it():
    a = PartyRun(PartySetup(seed=7), ONE_V_ONE).deck
    assert a == PartyRun(PartySetup(seed=7), ONE_V_ONE).deck
    only = ("robo", "espia")
    assert sorted(PartyRun(PartySetup(modifiers=only, seed=1), ONE_V_ONE).deck) == sorted(only)


def test_a_party_doesnt_change_the_deal():
    """The run has its own random stream: the same seed deals the same cards (§1.2)."""
    plain = Match(first_dealer=0, rng=random.Random(5), config=GameConfig(format=Format.PICA_PICA))
    party = Match(first_dealer=0, rng=random.Random(5), config=ONE_V_ONE)
    assert plain.deal().dealt == party.deal().dealt


# --- reveals and grants (§1.1, §1.4, §2.3) ------------------------------------------------


def test_a_reveal_comes_at_the_deal_after_each_ten_combined_points():
    m = Match(first_dealer=0, rng=random.Random(1), config=ONE_V_ONE)
    assert m.party is not None and m.party.next_at == 10
    m.score = [6, 3]
    m.deal()
    assert m.party.revealed == []
    m.hand = None
    m.score = [6, 4]  # 10 combined
    m.deal()
    assert [r.at for r in m.party.revealed] == [10]
    assert m.party.next_at == 20


# --- one in play at a time, for a number of manos (§1.3) -----------------------------------


def run_match(*mods: str, score=(6, 4)) -> Match:
    """A partido whose deck is `mods`, in that order, with `score` before the first deal."""
    m = Match(first_dealer=0, rng=random.Random(1), config=ONE_V_ONE)
    assert m.party is not None
    m.party.deck = list(mods)
    m.score = list(score)
    return m


def deal_again(m: Match) -> PartyRun:
    m.hand = None
    m.deal()
    assert m.party is not None
    return m.party


def test_every_modifier_lasts_a_few_manos():
    for cls in REGISTRY.values():
        assert 1 <= cls.manos <= 3
        assert cls.kind != Kind.PERMANENTE


def test_a_stage_ends_after_its_manos():
    m = run_match("truco_caro")
    for left in (3, 2, 1):
        run = deal_again(m)
        assert run.in_play == InPlay("truco_caro", None, left)
        assert [r.id for r in run.rules()] == ["truco_caro"]
    run = deal_again(m)
    assert run.in_play is None and run.rules() == []


def test_a_carta_trucha_ends_like_any_other_rule():
    m = run_match("carta_trucha")
    for _ in range(4):
        run = deal_again(m)
    assert run.in_play is None and run.mano.fakes == {}


def test_a_power_not_used_in_time_is_lost():
    m = run_match("espia")
    for _ in range(3):
        run = deal_again(m)
        assert sum(map(len, run.charges.values())) == 1
    run = deal_again(m)
    assert run.in_play is None and run.charges == {0: [], 1: []}


def test_a_used_power_is_over_at_the_next_deal():
    m = run_match("tanto_magico")
    run = deal_again(m)
    run.charges = {0: [], 1: []}  # used: it stays in play for the rest of its mano
    assert run.in_play is not None and run.manos_left == 1
    assert deal_again(m).in_play is None


def test_a_power_for_both_teams_lasts_while_one_still_holds_it():
    m = run_match("carta_falsa")
    run = deal_again(m)
    run.charges[0].clear()
    run = deal_again(m)
    assert run.in_play == InPlay("carta_falsa", None, 2)
    assert [x.id for x in run.charges[1]] == ["carta_falsa"]


def test_two_modifiers_never_stack():
    """23 combined points cross two marks: the second waits for the first to end."""
    m = run_match("truco_caro", "envido_picante", score=(21, 2))
    for _ in range(3):
        run = deal_again(m)
        assert [r.id for r in run.revealed] == ["truco_caro"]
        assert run.next_at == 20  # reached, and waiting
    run = deal_again(m)
    assert [r.id for r in run.revealed] == ["truco_caro", "envido_picante"]
    assert [r.id for r in run.rules()] == ["envido_picante"]
    assert run.in_play == InPlay("envido_picante", None, 3)


def test_a_game_saved_with_modifiers_stacked_drops_them_at_the_next_deal():
    """Runs pickled before modifiers lasted a number of manos have no `in_play`."""
    m = run_match(score=(0, 0))
    run = deal_again(m)
    del run.in_play
    run.charges[0] = [REGISTRY["robo"](team=0), REGISTRY["escudo"](team=0)]
    stage(run, "truco_caro")
    run = deal_again(m)
    assert run.in_play is None and run.rules() == [] and run.charges == {0: [], 1: []}


def test_escudo_is_no_longer_drawn():
    """With one in play at a time, there is never a rival power for it to stop."""
    assert "escudo" not in {cls.id for cls in catalogue()}
    only = PartySetup(modifiers=("escudo", "robo"), seed=1)
    assert PartyRun(only, ONE_V_ONE).deck == ["robo"]


def test_the_reveal_step_follows_the_target():
    assert reveal_step(30) == 10
    assert reveal_step(15) == 5
    config = GameConfig(format=Format.PICA_PICA, scoring=Scoring(target=15), party=PartySetup())
    assert Match(config=config).party.step == 5


def test_the_sorteo_favours_the_trailing_team():
    assert trailing_odds(0) == 0.5
    assert trailing_odds(10) == pytest.approx(0.7)
    assert trailing_odds(40) == pytest.approx(0.9)
    run = run_with()
    robo = REGISTRY["robo"]
    got = [run._grant(robo, [20, 0])[0] for _ in range(2000)]
    assert 0.85 < got.count(1) / len(got) < 0.95
    run.ledger = [0, 10]  # team 1 already received far more power: back to a coin flip
    got = [run._grant(robo, [20, 0])[0] for _ in range(2000)]
    assert 0.45 < got.count(1) / len(got) < 0.55


def test_a_reveal_keeps_why_its_team_got_it():
    """The score at the sorteo and the chance that team had (§1.4)."""
    chances = set()
    for seed in range(20):
        m = run_match("espia", score=(12, 2))
        m.party.rng.seed(seed)
        (reveal,) = deal_again(m).revealed
        assert reveal.score == (12, 2)
        assert reveal.odds == pytest.approx(0.7 if reveal.team == 1 else 0.3)
        chances.add(reveal.team)
    assert chances == {0, 1}
    (table,) = deal_again(run_match("al_reves", score=(12, 2))).revealed
    assert table.team is None and table.score is None and table.odds is None


def test_ambos_gives_each_team_a_charge_and_mesa_none():
    run = run_with()
    m = Match(config=ONE_V_ONE)
    run._activate(REGISTRY["espia"], 1, m)
    assert [x.id for x in run.charges[1]] == ["espia"] and run.charges[0] == []
    assert run.ledger == [0, 2]
    run._activate(REGISTRY["envido_picante"], None, m)
    assert run.stage is not None and run.ledger == [0, 2]


# --- powers: timing (§4.1) ----------------------------------------------------------------


def test_a_power_is_used_on_your_own_turn_once_a_ronda_and_doesnt_pass_the_turn():
    run = run_with(("espia", 0), ("cambio", 0), ("espia", 1))
    contest = duel(run)
    assert powers(contest, 1) == []  # not seat 1's turn
    contest.apply(powers(contest, 0, "espia")[0])
    assert contest.to_act == 0
    assert powers(contest, 0) == []  # one power a ronda
    contest.apply(Action.play(c(4, "copa")))
    assert powers(contest, 1, "espia")


def test_no_power_while_a_canto_waits():
    run = run_with(("espia", 1))
    contest = duel(run)
    contest.apply(Action(K.TRUCO))
    assert contest.phase is Phase.ANSWERING and powers(contest, 1) == []


def test_a_power_not_held_is_illegal():
    contest = duel(run_with())
    with pytest.raises(IllegalAction):
        contest.apply(Action(K.PODER, power="espia", target=1))


# --- jugador (§3.1) -----------------------------------------------------------------------


def test_robo_swaps_your_card_with_a_random_one_of_the_rival():
    run = run_with(("robo", 0))
    contest = duel(run)
    contest.apply(Action(K.PODER, card=c(4, "copa"), power="robo", target=1))
    assert c(4, "copa") in contest.hands[1]
    assert len(contest.hands[0]) == len(contest.hands[1]) == 3
    taken = next(x for x in contest.hands[0] if x not in HANDS[0])
    assert taken in HANDS[1]
    assert run.charges[0] == []  # spent


def test_a_changed_hand_counts_for_the_envido_while_it_is_open():
    """The tanto is the hand when the envido is resolved (party-mode §4.2, 11.1)."""
    run = run_with(("comodin_blanco", 0))
    contest = duel(run, {0: [c(7, "oro"), c(4, "copa"), c(12, "basto")], 1: HANDS[1]})
    before = contest.tanto_of(0)
    contest.apply(Action(K.PODER, card=c(12, "basto"), power="comodin_blanco", suit=Suit.ORO))
    new = next(x for x in contest.hands[0] if x.suit == Suit.ORO and x != c(7, "oro"))
    assert contest.tanto_of(0) == 20 + 7 + (new.number if new.number < 10 else 0)
    assert contest.tanto_of(0) >= before


def test_cambio_and_comodines_draw_only_undealt_cards():
    run = run_with(("cambio", 0), ("comodin_negro", 1))
    contest = duel(run)
    party = contest.party
    deck = len(party.deck)
    contest.apply(Action(K.PODER, card=c(4, "copa"), power="cambio"))
    assert len(party.deck) == deck - 1 and c(4, "copa") not in contest.hands[0]
    contest.apply(Action.play(contest.hands[0][0]))
    contest.apply(Action(K.PODER, card=c(6, "copa"), power="comodin_negro", number=1))
    ones = [x for x in contest.hands[1] if x.number == 1]
    assert ones and ones[0] != c(1, "espada")  # the ancho de espadas is in seat 0's hand
    everything = [x for h in contest.hands.values() for x in h] + party.deck
    assert len(everything) == len(set(everything))


def test_comodin_negro_is_not_offered_for_a_number_with_no_card_left():
    hands = {
        0: [c(1, "espada"), c(1, "basto"), c(1, "oro")],
        1: [c(1, "copa"), c(2, "oro"), c(3, "oro")],
    }
    contest = duel(run_with(("comodin_negro", 0)), hands)
    assert not [a for a in powers(contest, 0) if a.number == 1]


def test_barajar_de_nuevo_deals_the_rival_a_new_hand_before_they_play():
    run = run_with(("barajar_de_nuevo", 0))
    contest = duel(run)
    contest.apply(Action(K.PODER, power="barajar_de_nuevo", target=1))
    assert not set(contest.hands[1]) & set(HANDS[1])
    assert len(contest.hands[1]) == 3


def test_barajar_de_nuevo_is_not_offered_once_the_rival_played():
    run = run_with(("espia", 1), ("barajar_de_nuevo", 0))
    contest = duel(run)
    contest.apply(Action.play(c(4, "copa")))
    contest.apply(Action.play(c(6, "copa")))  # seat 1 played: ronda goes to seat 1
    assert contest.to_act == 1
    contest.apply(Action.play(c(5, "basto")))
    assert powers(contest, 0, "barajar_de_nuevo") == []


def test_espia_shows_the_spy_one_rival_card():
    run = run_with(("espia", 0))
    contest = duel(run)
    contest.apply(Action(K.PODER, power="espia", target=1))
    ((seat, card),) = contest.party.peeks[0]
    assert seat == 1 and card in HANDS[1]


def test_mudo_stops_the_target_singing_envido_but_not_answering():
    run = run_with(("mudo", 0))
    contest = duel(run)
    contest.apply(Action(K.PODER, power="mudo", target=1))
    contest.apply(Action.play(c(4, "copa")))
    assert not {K.ENVIDO, K.REAL_ENVIDO, K.FALTA_ENVIDO} & {a.kind for a in contest.actions_for(1)}
    run2 = run_with(("mudo", 1))
    contest = duel(run2)
    contest.apply(Action(K.ENVIDO))  # seat 0 sings before anything
    assert K.QUIERO in {a.kind for a in contest.actions_for(1)}


def test_ancho_asegurado_deals_a_card_at_least_as_good_as_a_3():
    run = run_with()
    run._at_deal.append(REGISTRY["ancho_asegurado"](team=1))
    weak = {0: HANDS[0], 1: [c(4, "basto"), c(5, "oro"), c(6, "basto")]}
    contest = duel(run, weak)
    assert max(x.rank for x in contest.hands[1]) >= 10
    assert c(4, "basto") not in contest.hands[1]  # the weakest one went


# --- equipo (§3.2) ------------------------------------------------------------------------


def test_seguro_de_truco_makes_one_no_quiero_free():
    run = run_with(("seguro_de_truco", 1))
    contest = duel(run)
    contest.apply(Action(K.TRUCO))
    contest.apply(Action(K.NO_QUIERO))
    assert contest.points == [0, 0]
    assert run.charges[1] == []
    contest = duel(run)  # spent: the next no quiero costs 1 (12.2)
    contest.apply(Action(K.TRUCO))
    contest.apply(Action(K.NO_QUIERO))
    assert contest.points == [1, 0]


def test_tanto_magico_adds_three_to_the_team_and_can_win_the_envido():
    run = run_with(("tanto_magico", 0))
    hands = {
        0: [c(7, "oro"), c(6, "oro"), c(1, "espada")],
        1: [c(7, "copa"), c(6, "copa"), c(5, "basto")],
    }
    contest = duel(run, hands)  # 33 v 33: the mano would win the tie anyway
    contest.apply(Action(K.PODER, power="tanto_magico"))
    assert contest.tanto_of(0) == 36 and contest.tanto_of(1) == 33
    contest.apply(Action(K.ENVIDO))
    contest.apply(Action(K.QUIERO))
    assert contest.envido is not None and contest.envido.team == 0
    assert contest.envido.tantos[0] == 36


def test_truco_cargado_adds_one_to_the_chain_the_team_starts():
    run = run_with(("truco_cargado", 0))
    contest = duel(run)
    contest.apply(Action(K.PODER, power="truco_cargado"))
    contest.apply(Action(K.TRUCO))
    contest.apply(Action(K.NO_QUIERO))
    assert contest.points == [2, 0]  # 1 for the no quiero, +1


def test_truco_cargado_does_nothing_for_a_chain_the_rivals_start():
    run = run_with(("truco_cargado", 0))
    contest = duel(run)
    contest.apply(Action(K.PODER, power="truco_cargado"))
    contest.apply(Action.play(c(4, "copa")))
    contest.apply(Action(K.TRUCO))
    contest.apply(Action(K.NO_QUIERO))
    assert contest.points == [0, 1]


def test_senas_claras_reach_partners_always_and_rivals_never():
    """Strict señas (14.4): the chances are 1 for partners and 0 for rivals."""
    run = run_with(config=PAREJAS)
    run.stage = REGISTRY["senas_claras"](team=0)
    hands = {
        0: HANDS[0],
        1: HANDS[1],
        2: [c(2, "oro"), c(2, "copa"), c(4, "oro")],
        3: [c(5, "oro"), c(5, "copa"), c(6, "oro")],
    }
    contest = duel(run, hands, config=PAREJAS)
    assert contest.party.sena_chance(0, 2, 0.8) == 1.0
    assert contest.party.sena_chance(0, 1, 0.15) == 0.0
    assert contest.party.sena_chance(1, 0, 0.15) == 0.15


# --- mesa (§3.3) --------------------------------------------------------------------------


def test_carta_trucha_shows_its_holder_a_fake_face_until_it_is_played():
    run = run_with()
    contest = duel(run)
    party = contest.party
    party.fakes[0] = {c(4, "copa"): c(3, "espada")}
    assert c(3, "espada") in contest.seen_hand(0) and c(4, "copa") not in contest.seen_hand(0)
    assert contest.real_card(0, c(3, "espada")) == c(4, "copa")
    contest.apply(Action.play(c(4, "copa")))  # played by its face: the real card lands
    assert party.trucha_reveals == [(0, c(4, "copa"), c(3, "espada"))]
    contest.apply(Action.play(c(6, "copa")))
    assert contest.results == [1]  # judged on the real 4 (7.2)


def test_carta_trucha_marks_about_one_card_in_ten():
    run = run_with()
    stage(run, "carta_trucha")
    fakes = 0
    for _ in range(300):
        contest = duel(run)
        for seat, faces in contest.party.fakes.items():
            fakes += len(faces)
            for real, face in faces.items():
                assert face not in contest.hands[seat] and real in contest.hands[seat]
    assert 0.06 < fakes / 1800 < 0.14


@pytest.mark.parametrize(
    ("before", "after"),
    [([12, 9], [9, 12]), ([25, 5], [20, 10]), ([8, 8], [8, 8]), ([3, 7], [7, 3])],
)
def test_al_reves_swaps_the_scores_moving_none_more_than_five(before, after):
    m = Match(config=ONE_V_ONE)
    m.score = list(before)
    REGISTRY["al_reves"]().on_reveal(m)
    assert m.score == after and sum(m.score) == sum(before)


@pytest.mark.parametrize(
    ("before", "after"), [([20, 4], [17, 7]), ([11, 9], [10, 10]), ([5, 5], [5, 5])]
)
def test_robin_hood_gives_up_to_three_points_at_most_down_to_a_tie(before, after):
    m = Match(config=ONE_V_ONE)
    m.score = list(before)
    REGISTRY["robin_hood"]().on_reveal(m)
    assert m.score == after


def test_doble_o_nada_doubles_one_mano_but_not_a_falta_envido():
    run = run_with()
    stage(run, "doble_o_nada")
    contest = duel(run)
    contest.apply(Action(K.ENVIDO))
    contest.apply(Action(K.NO_QUIERO))
    assert contest.points == [2, 0]  # envido no querido: 1, doubled
    contest.apply(Action(K.TRUCO))
    contest.apply(Action(K.QUIERO))
    play_lowest_out(contest)
    assert sum(contest.points) == 2 + 4  # truco querido: 2, doubled
    assert REGISTRY["doble_o_nada"].manos == 1
    contest = duel(run, scores=(3, 3))
    contest.apply(Action(K.FALTA_ENVIDO))
    contest.apply(Action(K.QUIERO))
    assert contest.envido is not None and contest.envido.points == 27  # B.3: not doubled


def test_envido_picante_doubles_envido_and_real_envido():
    run = run_with()
    stage(run, "envido_picante")
    contest = duel(run)
    contest.apply(Action(K.REAL_ENVIDO))
    contest.apply(Action(K.QUIERO))
    assert contest.envido is not None and contest.envido.points == 6


@pytest.mark.parametrize(
    ("calls", "answer", "points"),
    [([K.TRUCO], K.QUIERO, 3), ([K.TRUCO], K.NO_QUIERO, 1), ([K.TRUCO, K.RETRUCO], K.NO_QUIERO, 3)],
)
def test_truco_caro_makes_every_querido_level_worth_one_more(calls, answer, points):
    run = run_with()
    stage(run, "truco_caro")
    contest = duel(run)
    for call in calls:
        contest.apply(Action(call))
    contest.apply(Action(answer))
    play_lowest_out(contest)
    assert sum(contest.points) == points


def test_jerarquia_al_reves_makes_a_4_beat_the_ancho_de_espadas():
    run = run_with()
    stage(run, "jerarquia_al_reves")
    contest = duel(
        run,
        {
            0: [c(1, "espada"), c(7, "oro"), c(12, "oro")],
            1: [c(4, "copa"), c(5, "basto"), c(6, "copa")],
        },
    )
    contest.apply(Action.play(c(1, "espada")))
    contest.apply(Action.play(c(4, "copa")))
    assert contest.results == [1]


def test_muerte_subita_plays_one_ronda_and_a_parda_goes_to_the_mano():
    run = run_with()
    stage(run, "muerte_subita")
    contest = duel(run)
    contest.apply(Action.play(c(4, "copa")))
    contest.apply(Action.play(c(3, "basto")))
    assert contest.finished and contest.winner == 1
    contest = duel(
        run,
        {0: [c(3, "oro"), c(4, "oro"), c(5, "oro")], 1: [c(3, "copa"), c(4, "copa"), c(5, "copa")]},
    )
    contest.apply(Action.play(c(3, "oro")))
    contest.apply(Action.play(c(3, "copa")))
    assert contest.finished and contest.winner == 0  # parda: the mano (7.6)


def test_boca_arriba_shows_each_lowest_card():
    run = run_with()
    stage(run, "boca_arriba")
    contest = duel(run)
    assert contest.party.face_up == {0: c(4, "copa"), 1: c(5, "basto")}


def test_silencio_takes_the_senas_away():
    run = run_with(config=PAREJAS)
    stage(run, "silencio")
    hands = {
        0: HANDS[0],
        1: HANDS[1],
        2: [c(2, "oro"), c(2, "copa"), c(4, "oro")],
        3: [c(5, "oro"), c(5, "copa"), c(6, "oro")],
    }
    contest = duel(run, hands, config=PAREJAS)
    assert K.SENA not in {a.kind for a in contest.actions_for(0)}


# --- whole partidos -----------------------------------------------------------------------


@pytest.mark.parametrize("mode", list(RuleMode))
@pytest.mark.parametrize("fmt", list(Format))
def test_random_party_partidos_always_end(fmt, mode):
    for seed in range(12):
        rng = random.Random(seed)
        party = PartySetup(intensity=Intensity.CAOS, seed=seed)
        config = GameConfig(format=fmt, mode=mode, party=party)
        m = Match(rng=random.Random(seed), config=config)
        for _ in range(2000):
            if m.finished:
                break
            if m.hand is None:
                m.deal()
            seat = m.hand.to_act
            legal = m.actions_for(seat)
            uses = [a for a in legal if a.kind == K.PODER]
            m.play(rng.choice(uses) if uses and rng.random() < 0.5 else rng.choice(legal), seat)
        assert m.finished
        assert len(m.party.revealed) <= DECK_SIZE


@pytest.mark.parametrize("mode", list(RuleMode))
@pytest.mark.parametrize("fmt", [Format.PICA_PICA, Format.PAREJAS, Format.REGLAMENTO])
def test_server_bots_play_party_partidos_with_every_modifier(fmt, mode):
    settings = PRESETS[0].settings
    for seed in range(4):
        party = PartySetup(intensity=Intensity.CAOS, seed=seed)
        config = GameConfig(format=fmt, mode=mode, party=party)
        rng = random.Random(seed)
        m = Match(rng=random.Random(seed), config=config)
        for _ in range(3000):
            if m.finished:
                break
            if m.hand is None:
                m.deal()
                for t in (0, 1):  # every charge at every deal, so the bots get to use them
                    m.party.charges[t] = [
                        cls(team=t) for cls in REGISTRY.values() if cls.kind == Kind.CARGA
                    ]
                if m.finished:
                    break
            seat = m.hand.to_act
            m.play(choose_action(m.hand, settings, rng, seat), seat)
        assert m.finished


# --- reactions: a power that waits for a player's choice (§4.1) ----------------------------

PAREJAS_HANDS = {
    0: [c(1, "espada"), c(7, "oro"), c(4, "copa")],
    1: [c(3, "basto"), c(5, "basto"), c(6, "copa")],
    2: [c(2, "oro"), c(2, "copa"), c(4, "oro")],
    3: [c(5, "oro"), c(5, "copa"), c(6, "oro")],
}


def test_escudo_stops_a_rival_power_aimed_at_its_team():
    run = run_with(("robo", 0), ("escudo", 1))
    contest = duel(run)
    contest.apply(Action(K.PODER, card=c(4, "copa"), power="robo", target=1))
    assert contest.to_act == 1  # the target's team answers first
    assert {a.power for a in contest.actions_for(1)} == {"escudo", "pasar"}
    contest.apply(Action(K.PODER, power="escudo"), 1)
    assert contest.hands[0] == HANDS[0] and contest.hands[1] == HANDS[1]  # nothing moved
    assert run.charges == {0: [], 1: []}  # both spent
    assert contest.to_act == 0


def test_declining_the_escudo_lets_the_power_through():
    run = run_with(("robo", 0), ("escudo", 1))
    contest = duel(run)
    contest.apply(Action(K.PODER, card=c(4, "copa"), power="robo", target=1))
    contest.apply(Action(K.PODER, power="pasar"), 1)
    assert c(4, "copa") in contest.hands[1]
    assert [m.id for m in run.charges[1]] == ["escudo"]  # kept for later


def test_rebobinar_takes_back_a_lost_ronda():
    """The ronda is played again (7): its cards return to their hands, cantos stand."""
    run = run_with(("rebobinar", 0))
    contest = duel(run)
    contest.apply(Action.play(c(4, "copa")))
    contest.apply(Action.play(c(3, "basto")))  # seat 1 wins the first ronda
    assert contest.to_act == 0 and {a.power for a in contest.actions_for(0)} == {
        "rebobinar",
        "pasar",
    }
    contest.apply(Action(K.PODER, power="rebobinar"), 0)
    assert contest.results == [] and contest.rounds == [[]]
    assert sorted(contest.hands[0], key=str) == sorted(HANDS[0], key=str)
    assert contest.to_act == 0  # who started the ronda starts it again
    assert run.charges[0] == []


def test_rebobinar_is_not_offered_for_the_ronda_that_decides_the_mano():
    run = run_with(("rebobinar", 1))
    contest = duel(run)
    contest.apply(Action.play(c(1, "espada")))
    contest.apply(Action.play(c(6, "copa")))  # seat 0 wins: seat 1's team is offered
    contest.apply(Action(K.PODER, power="pasar"), 1)
    contest.apply(Action.play(c(7, "oro")))
    contest.apply(Action.play(c(5, "basto")))  # seat 0 wins again: the mano is decided
    assert contest.finished and contest.winner == 0


def test_pase_entre_socios_swaps_a_card_each_way():
    run = run_with(("pase_entre_socios", 0), config=PAREJAS)
    contest = duel(run, PAREJAS_HANDS, config=PAREJAS)
    contest.apply(Action(K.PODER, card=c(4, "copa"), power="pase_entre_socios", target=2))
    assert contest.to_act == 2
    contest.apply(Action(K.PODER, power="pase_entre_socios", card=c(2, "oro")), 2)
    assert c(2, "oro") in contest.hands[0] and c(4, "copa") in contest.hands[2]
    assert contest.party.marks[0][c(2, "oro")] == "pase"
    assert contest.to_act == 0


def test_pasala_passes_a_chosen_card_to_the_right():
    run = run_with(config=PAREJAS)
    run._at_deal.append(REGISTRY["pasala"]())
    contest = duel(run, PAREJAS_HANDS, config=PAREJAS)
    gives = {0: c(4, "copa"), 1: c(6, "copa"), 2: c(4, "oro"), 3: c(6, "oro")}
    for seat in (0, 1, 2, 3):
        assert contest.to_act == seat
        contest.apply(Action(K.PODER, power="pasala", card=gives[seat]), seat)
    for seat, card in gives.items():
        assert card in contest.hands[(seat + 1) % 4]
    assert contest.to_act == 0 and contest.phase is Phase.PLAYING


def test_pasala_is_never_drawn_with_the_reglamentos_pica_pica_manos():
    assert not REGISTRY["pasala"].available(GameConfig(format=Format.REGLAMENTO))


# --- cards with a secret ------------------------------------------------------------------


def test_carta_oculta_is_face_down_for_the_others_until_its_ronda_closes():
    run = run_with(("carta_oculta", 0))
    contest = duel(run)
    contest.apply(Action(K.PODER, power="carta_oculta", card=c(1, "espada")))
    contest.apply(Action.play(c(1, "espada")))
    assert contest.table_seen(1) == [] and contest.table_seen(0) == [c(1, "espada")]
    assert contest.party.is_hidden_from(1, c(1, "espada"))
    contest.apply(Action.play(c(3, "basto")))
    assert contest.results == [0]  # judged on the real card once turned up (7.2)


@pytest.mark.parametrize("mod_id", ["carta_falsa", "carta_falsa_fuerte"])
def test_a_carta_falsa_fakes_the_envido(mod_id):
    """11.1: the tanto counts the face; both teams get one (Ambos)."""
    run = run_with((mod_id, 0))
    contest = duel(run)
    before = contest.tanto_of(0)
    contest.apply(Action(K.PODER, power=mod_id, card=c(4, "copa"), number=6, suit=Suit.ORO))
    assert contest.tanto_of(0) == 33 and before == 7
    assert REGISTRY[mod_id].grant == Grant.AMBOS and REGISTRY[mod_id].secret


def test_a_carta_falsa_fuerte_plays_as_its_face_and_shows_it():
    run = run_with(("carta_falsa_fuerte", 0))
    contest = duel(run)
    contest.apply(
        Action(K.PODER, power="carta_falsa_fuerte", card=c(4, "copa"), number=1, suit=Suit.BASTO)
    )
    contest.apply(Action.play(c(4, "copa")))
    assert contest.table_seen(1) == [c(1, "basto")]
    contest.apply(Action.play(c(3, "basto")))
    assert contest.results == [0]  # the face (ancho de bastos) beats the 3


def _caught_setup(mod_id: str) -> tuple[PartyRun, Contest]:
    run = run_with((mod_id, 0))
    run.in_play = InPlay(mod_id, None, 3)
    contest = duel(run)
    contest.apply(Action(K.PODER, power=mod_id, card=c(4, "copa"), number=1, suit=Suit.BASTO))
    contest.apply(Action.play(c(4, "copa")))
    return run, contest


def test_es_falsa_caught_judges_again_and_sanctions_the_faker():
    run, contest = _caught_setup("carta_falsa_fuerte")
    contest.apply(Action.play(c(6, "copa")))  # seat 0 wins the ronda with the fake ancho
    assert contest.results == [0]
    contest.apply(Action.play(c(7, "oro")))  # seat 0 leads the second ronda
    contest.apply(Action(K.PODER, power="desafiar", target=0), 1)
    assert contest.results == [1]  # the real 4 loses to the 6
    assert contest.points[1] == 2  # fuerte: a sanction of 2
    assert contest.party.challenges[0].upheld


def test_es_falsa_missed_costs_the_challenger():
    run = run_with()
    run.in_play = InPlay("carta_falsa", None, 3)
    contest = duel(run)
    contest.apply(Action.play(c(4, "copa")))
    contest.apply(Action(K.PODER, power="desafiar", target=0), 1)
    assert contest.points == [1, 0]  # débil: 1 to the falsely accused
    assert not powers(contest, 1, "desafiar")  # once a mano per team


def test_carta_falsa_and_its_fuerte_variant_never_share_a_deck():
    for seed in range(60):
        deck = draft(random.Random(seed), ONE_V_ONE, PartySetup(intensity=Intensity.CAOS))
        assert not {"carta_falsa", "carta_falsa_fuerte"} <= set(deck)


# --- flor and four cards ------------------------------------------------------------------


def test_flor_scores_three_at_the_deal_and_cancels_the_envido():
    """Flor is not in the reglamento (1.6): a party rule."""
    run = run_with()
    stage(run, "flor")
    hands = {0: [c(7, "oro"), c(6, "oro"), c(5, "oro")], 1: HANDS[1]}
    contest = duel(run, hands)
    assert contest.points == [3, 0]
    assert contest.party.flor.values == {0: 38}
    assert not {K.ENVIDO, K.REAL_ENVIDO, K.FALTA_ENVIDO} & {a.kind for a in contest.actions_for(0)}


def test_the_best_flor_wins_and_mega_flor_is_worth_six():
    run = run_with(config=PAREJAS)
    stage(run, "flor")
    hands = {
        0: [c(1, "oro"), c(2, "oro"), c(3, "oro")],  # 26
        1: [c(7, "copa"), c(6, "copa"), c(5, "copa")],  # 38
        2: [c(4, "espada"), c(5, "espada"), c(12, "espada")],  # 29
        3: [c(1, "basto"), c(2, "basto"), c(4, "basto")],  # 27
    }
    contest = duel(run, hands, config=PAREJAS)
    f = contest.party.flor
    assert f.team == 1 and f.mega and contest.points == [0, 6]


def test_cuatro_cartas_deals_four_and_plays_three_rondas():
    run = run_with()
    stage(run, "cuatro_cartas")
    contest = duel(run)
    assert len(contest.hands[0]) == len(contest.hands[1]) == 4
    play_lowest_out(contest)
    assert contest.finished and all(len(h) >= 1 for h in contest.hands.values())


# --- interactive mode: the engine as referee (Modo Fiesta in both modes) --------------------

INTERACTIVE = GameConfig(
    format=Format.PICA_PICA, mode=RuleMode.INTERACTIVE, party=PartySetup(seed=0)
)


def test_powers_are_used_in_interactive_mode_on_the_players_turn():
    run = run_with(("espia", 0), ("espia", 1), config=INTERACTIVE)
    contest = duel(run, config=INTERACTIVE)
    assert powers(contest, 0, "espia")  # seat 0 is mano: its turn to play
    assert not powers(contest, 1)  # not seat 1's turn
    contest.apply(Action(K.PODER, power="espia", target=1), 0)
    assert len(contest.party.peeks[0]) == 1


def test_a_tanto_magico_can_be_declared_in_interactive_mode_and_survives_a_reclamo():
    """11.4: the tanto is said aloud; 11.7: a reclamo checks it against the cards, which with
    Tanto mágico show their tanto plus 3."""
    run = run_with(("tanto_magico", 0), config=INTERACTIVE)
    contest = duel(run, config=INTERACTIVE)
    contest.apply(Action(K.PODER, power="tanto_magico"), 0)
    contest.apply(Action(K.ENVIDO), 0)
    contest.apply(Action(K.QUIERO), 1)
    assert Action.declare(10) in contest.actions_for(0)  # 7 + 3: not a tanto without magic
    contest.apply(Action.declare(10), 0)
    contest.apply(Action(K.SON_BUENAS), 1)
    assert contest.envido.team == 0
    contest.apply(Action(K.RECLAMAR), 1)  # the winner shows cards: 7 + 3 counts as 10
    assert contest.claims == [(1, False)]  # 10 is what these cards show with the magic
