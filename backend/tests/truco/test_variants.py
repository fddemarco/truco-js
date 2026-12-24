"""The variants a table can play by (docs/truco-variants.md): flor (not in the reglamento, 1.6),
the falta envido, and what an early mazo is worth. Each is checked in both rule modes."""

import random

import pytest

from app.bots.flor import flor_chance
from app.bots.settings import PRESETS
from app.bots.strategy import choose_action
from app.truco.config import Format, GameConfig, RuleMode
from app.truco.envido import EnvidoCall
from app.truco.flor import flor_value
from app.truco.hand import Action, ActionKind, Contest, IllegalAction, PicaPicaHand
from app.truco.match import Match
from app.truco.party.run import pool
from app.truco.party.setup import PartySetup
from app.truco.scoring import FaltaRule, Scoring, ScoringError
from tests.truco.test_hand import c

K = ActionKind
MODES = [RuleMode.STRICT, RuleMode.INTERACTIVE]
FLOR = Scoring(flor=True)

FLOR_38 = [c(7, "oro"), c(6, "oro"), c(5, "oro")]
FLOR_27 = [c(4, "copa"), c(3, "copa"), c(10, "copa")]
FLOR_27_BASTO = [c(4, "basto"), c(3, "basto"), c(10, "basto")]
NONE_A = [c(1, "espada"), c(2, "basto"), c(4, "oro")]
NONE_B = [c(12, "espada"), c(6, "basto"), c(1, "oro")]


def duel(mode, a, b, scoring=FLOR, scores=(0, 0), pica_pica=False) -> Contest:
    """One against one: seat 0 is mano."""
    config = GameConfig(mode=mode, format=Format.PICA_PICA, scoring=scoring)
    return Contest([0, 1], {0: a, 1: b}, pica_pica=pica_pica, scores=scores, config=config)


def four(mode, *hands, scoring=FLOR) -> Contest:
    config = GameConfig(mode=mode, format=Format.PAREJAS, scoring=scoring)
    return Contest([0, 1, 2, 3], dict(enumerate(hands)), pica_pica=False, config=config)


def act(h, kind: ActionKind) -> None:
    h.apply(Action(kind))


def kinds(h, seat=None) -> set[ActionKind]:
    return {a.kind for a in h.legal_actions(seat)}


# --- flor ----------------------------------------------------------------------------------


def test_the_value_of_a_flor():
    assert flor_value(FLOR_38) == 38
    assert flor_value(FLOR_27) == 27  # a figure is worth 0
    assert flor_value([c(10, "oro"), c(11, "oro"), c(12, "oro")]) == 20
    assert flor_value(NONE_A) is None


@pytest.mark.parametrize("mode", MODES)
def test_without_the_variant_there_is_no_flor(mode):
    h = duel(mode, FLOR_38, FLOR_27, scoring=Scoring())  # 1.6
    assert h.flor is None
    assert K.FLOR not in kinds(h) and K.ENVIDO in kinds(h)


@pytest.mark.parametrize("mode", MODES)
def test_a_flor_nobody_answers_is_three_points_and_voids_the_envido(mode):
    h = duel(mode, FLOR_38, NONE_B)
    assert kinds(h) == {K.FLOR}  # it must be sung before anything else
    assert kinds(h, 1) == set()
    act(h, K.FLOR)
    assert h.points == [3, 0]
    assert h.to_act == 0
    assert K.PLAY in kinds(h) and K.TRUCO in kinds(h)
    assert not kinds(h) & {K.FLOR, K.ENVIDO, K.REAL_ENVIDO, K.FALTA_ENVIDO}
    h.apply(Action.play(FLOR_38[0]))
    assert not kinds(h, 1) & {K.ENVIDO, K.REAL_ENVIDO, K.FALTA_ENVIDO}


@pytest.mark.parametrize("mode", MODES)
def test_a_flor_goes_before_the_answer_to_an_envido_and_voids_it(mode):
    h = duel(mode, NONE_A, FLOR_27)
    act(h, K.ENVIDO)
    assert h.to_act == 1 and kinds(h) == {K.FLOR}
    act(h, K.FLOR)
    assert h.points == [0, 3]
    assert not h.envido_calls and h.pending_canto() is None
    assert h.to_act == 0 and K.PLAY in kinds(h)  # the mano goes on
    assert K.ENVIDO not in kinds(h)


@pytest.mark.parametrize("mode", MODES)
def test_a_flor_goes_before_the_answer_to_a_truco_which_still_waits(mode):
    h = duel(mode, NONE_A, FLOR_27)
    act(h, K.TRUCO)
    assert kinds(h) == {K.FLOR}
    act(h, K.FLOR)
    assert h.points == [0, 3]
    assert h.to_act == 1 and {K.QUIERO, K.NO_QUIERO} <= kinds(h)
    act(h, K.NO_QUIERO)
    assert h.points == [1, 3]


@pytest.mark.parametrize("mode", MODES)
def test_the_partners_flor_voids_an_envido_too(mode):
    h = four(mode, NONE_A, NONE_B, FLOR_27, [c(12, "oro"), c(5, "espada"), c(2, "copa")])
    act(h, K.ENVIDO)
    assert h.to_act == 2 and kinds(h) == {K.FLOR}
    act(h, K.FLOR)
    assert h.points == [3, 0] and h.to_act == 0


@pytest.mark.parametrize("mode", MODES)
def test_each_flor_of_a_team_is_three_points(mode):
    h = four(mode, FLOR_38, NONE_A, FLOR_27, NONE_B)
    act(h, K.FLOR)
    assert h.points == [3, 0]
    h.apply(Action.play(FLOR_38[0]))
    h.apply(Action.play(NONE_A[0]))
    assert h.to_act == 2 and kinds(h) == {K.FLOR}
    act(h, K.FLOR)
    assert h.points == [6, 0]


@pytest.mark.parametrize("mode", MODES)
@pytest.mark.parametrize(
    ("moves", "points"),
    [
        ([K.NO_QUIERO], [4, 0]),  # con flor me achico
        ([K.CONTRAFLOR, K.QUIERO], [0, 6]),
        ([K.CONTRAFLOR, K.NO_QUIERO], [0, 4]),
        ([K.CONTRAFLOR_AL_RESTO, K.NO_QUIERO], [0, 4]),
        ([K.CONTRAFLOR, K.CONTRAFLOR_AL_RESTO, K.NO_QUIERO], [6, 0]),  # it accepted 6
    ],
)
def test_two_flores(mode, moves, points):
    h = duel(mode, FLOR_27, FLOR_38)
    act(h, K.FLOR)
    assert h.to_act == 1
    assert kinds(h) == {K.NO_QUIERO, K.CONTRAFLOR, K.CONTRAFLOR_AL_RESTO}
    assert kinds(h, 0) == set()
    for move in moves:
        act(h, move)
    assert h.points == points
    assert h.to_act == 0 and K.PLAY in kinds(h)  # settled: nobody sings another
    assert not kinds(h) & {K.FLOR, K.ENVIDO}


@pytest.mark.parametrize("mode", MODES)
def test_contraflor_al_resto_is_the_falta_envido_plus_three_a_flor(mode):
    scoring = Scoring(flor=True, falta=FaltaRule.PUNTERO)
    h = duel(mode, FLOR_27, FLOR_38, scoring, scores=(20, 5))
    act(h, K.FLOR)
    act(h, K.CONTRAFLOR_AL_RESTO)
    assert h.flor_stakes() == ((16, 16), 4)
    act(h, K.QUIERO)
    assert h.points == [0, 16]  # 10 the leader lacks, and two flores
    assert h.flor and h.flor.results[-1].winner_seat == 1 and h.flor.results[-1].value == 38


@pytest.mark.parametrize("mode", MODES)
def test_contraflor_al_resto_in_malas_ends_the_partido(mode):
    h = duel(mode, FLOR_27, FLOR_38, scores=(10, 5))
    for move in (K.FLOR, K.CONTRAFLOR_AL_RESTO, K.QUIERO):
        act(h, move)
    assert h.finished and h.match_point


@pytest.mark.parametrize("mode", MODES)
def test_a_tied_flor_goes_to_the_mano(mode):
    h = duel(mode, FLOR_27, FLOR_27_BASTO)
    for move in (K.FLOR, K.CONTRAFLOR, K.QUIERO):
        act(h, move)
    assert h.points == [6, 0]


@pytest.mark.parametrize("mode", MODES)
def test_the_best_flor_of_each_team_is_compared(mode):
    h = four(mode, FLOR_27, FLOR_27_BASTO, FLOR_38, NONE_A)
    for move in (K.FLOR, K.CONTRAFLOR, K.QUIERO):
        act(h, move)
    assert h.points == [6, 0]
    assert h.flor and h.flor.results[-1].winner_seat == 2


def test_nobody_leaves_without_singing_their_flor():
    h = duel(RuleMode.STRICT, FLOR_38, NONE_B)
    with pytest.raises(IllegalAction):
        act(h, K.MAZO)


def test_each_duelo_of_a_pica_pica_mano_has_its_flor():
    config = GameConfig(format=Format.PAREJAS_PICA_PICA, scoring=FLOR)
    hands = {0: FLOR_27, 3: FLOR_38, 1: NONE_A, 2: NONE_B}
    hand = PicaPicaHand(hands, 0, config=config)
    for move in (K.FLOR, K.CONTRAFLOR_AL_RESTO, K.QUIERO):
        act(hand, move)
    assert hand.points == [0, 12]  # a falta of 6 (15.8) and two flores


def test_modo_fiesta_leaves_its_flor_out_of_a_table_with_flor():
    def ids(scoring):
        config = GameConfig(scoring=scoring)
        return {m.id for m in pool(config, PartySetup())}

    assert "flor" in ids(Scoring())
    assert "flor" not in ids(FLOR)


# --- falta envido --------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("rule", "scores", "points"),
    [
        (FaltaRule.REGLAMENTO, (10, 4), 26),  # both in malas: the partido (11.3)
        (FaltaRule.REGLAMENTO, (20, 4), 10),
        (FaltaRule.PUNTERO, (10, 4), 20),  # always what the leader lacks
        (FaltaRule.PUNTERO, (20, 4), 10),
        (FaltaRule.PARTIDO, (10, 4), 26),  # always what its winner lacks
        (FaltaRule.PARTIDO, (20, 4), 26),
    ],
)
def test_what_a_falta_envido_is_worth(rule, scores, points):
    def worth(pica_pica):
        return Scoring(falta=rule).envido_points(
            [EnvidoCall.FALTA_ENVIDO], True, pica_pica=pica_pica, scores=scores, winner=1
        )

    assert worth(False) == points
    assert worth(True) == 6  # a duelo inside a pica-pica mano (15.8)


# --- the mazo ------------------------------------------------------------------------------


@pytest.mark.parametrize("mode", MODES)
def test_an_early_mazo_can_be_worth_two(mode):
    two = Scoring(early_mazo=2)

    def left(*moves, scoring=two) -> list[int]:
        h = duel(mode, NONE_A, NONE_B, scoring)
        for move in moves:
            h.apply(move if isinstance(move, Action) else Action(move))
        return h.points

    first = Action.play(NONE_A[0])
    assert left(K.MAZO, scoring=Scoring()) == [0, 1]
    assert left(K.MAZO) == [0, 2]
    assert left(first, K.MAZO) == [2, 0]  # the one who leaves hasn't played
    assert left(first, Action.play(NONE_B[0]), K.MAZO) == [0, 1]
    assert left(K.TRUCO, K.MAZO) == [1, 0]  # something was sung
    assert left(K.ENVIDO, K.NO_QUIERO, K.MAZO) == [1, 1]


def test_an_early_mazo_is_worth_one_or_two():
    with pytest.raises(ScoringError):
        Scoring(early_mazo=3)


# --- whole partidos ------------------------------------------------------------------------


@pytest.mark.parametrize("mode", MODES)
@pytest.mark.parametrize("fmt", list(Format))
def test_bots_finish_partidos_with_every_variant(fmt, mode):
    sung = set()
    for seed in range(8):
        rng = random.Random(seed)
        scoring = Scoring(40, {}, list(FaltaRule)[seed % 3], True, 2)
        match = Match(rng=rng, config=GameConfig(mode=mode, format=fmt, scoring=scoring))
        bots = [rng.choice(PRESETS).settings for _ in range(match.players)]
        while not match.finished:
            hand = match.deal()
            while match.hand is not None:
                seat = hand.to_act
                assert seat is not None
                action = choose_action(hand, bots[seat], rng, seat)
                sung.add(action.kind)
                match.play(action, seat)
    assert K.FLOR in sung


def test_bots_weigh_their_flor():
    honest = PRESETS[0].settings.model_copy(update={"bluff": 0})

    def plays(h) -> ActionKind:
        return choose_action(h, honest, random.Random(1)).kind

    h = duel(RuleMode.STRICT, FLOR_27, FLOR_38)
    assert flor_chance(h, 1) > 0.95 and flor_chance(h, 0) < 0.5
    assert plays(h) == K.FLOR
    act(h, K.FLOR)
    assert plays(h) == K.CONTRAFLOR_AL_RESTO
    act(h, K.CONTRAFLOR_AL_RESTO)
    assert plays(h) == K.NO_QUIERO
    poor = duel(RuleMode.STRICT, FLOR_38, [c(10, "copa"), c(11, "copa"), c(1, "copa")])
    act(poor, K.FLOR)
    assert plays(poor) == K.NO_QUIERO  # con flor me achico
