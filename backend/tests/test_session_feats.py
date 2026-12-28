"""What a truco table logs for the achievements (`GameSession.stats_log`), each with the hands that
make it happen. The rules cited are the reglamento's."""

import random

import pytest

from app.games.characters import Character
from app.games.platform import Seat
from app.games.session import GameSession
from app.games.stats import summaries
from app.truco.cards import Card, Suit
from app.truco.config import Format, GameConfig, RuleMode
from app.truco.hand import Action, ActionKind
from app.truco.match import Match

E, B, OR, C = Suit.ESPADA, Suit.BASTO, Suit.ORO, Suit.COPA
REAL_DEAL = Match.deal
CHARACTERS = list(Character)


def cards(*those: tuple[int, Suit]) -> list[Card]:
    return [Card(n, s) for n, s in those]


@pytest.fixture(params=list(RuleMode))
def table(request, monkeypatch):
    """A game with the hands given, by turn: the first is the mano's. Both modes."""

    def make(*hands: list[Card], fmt: Format = Format.PICA_PICA) -> tuple[GameSession, list[int]]:
        config = GameConfig(mode=request.param, format=fmt)
        n = config.players
        people = [Seat("human", f"H{i}", CHARACTERS[i]) for i in range(n)]
        game = GameSession("g1", config, people, rng=random.Random(1))
        for seat in range(n):
            game.join(seat)
        order = [(game.match.dealer + 1 + i) % n for i in range(n)]
        monkeypatch.setattr(
            Match,
            "deal",
            lambda self, _cards: REAL_DEAL(self, dict(zip(order, hands, strict=True))),
        )
        assert game.deal_at is not None and game.tick(game.deal_at)
        return game, order

    return make


def play(game: GameSession, *moves: tuple[int, ActionKind | Card]) -> None:
    for seat, move in moves:
        game._apply(seat, Action.play(move) if isinstance(move, Card) else Action(move))


def of(game: GameSession, seat: int):
    return next(p for p in summaries(game.stats_log) if p.seat == seat)


def test_a_retruco_refused_on_a_bad_hand_is_a_good_bluff(table):
    game, (mano, other) = table(cards((4, C), (5, OR), (3, B)), cards((1, E), (7, E), (2, OR)))
    play(
        game,
        (mano, ActionKind.TRUCO),
        (other, ActionKind.QUIERO),
        (mano, Card(4, C)),
        (other, ActionKind.RETRUCO),  # raises with the ancho: no bluff
        (mano, ActionKind.VALE_CUATRO),
        (other, ActionKind.NO_QUIERO),
    )
    assert of(game, mano).good_bluffs == 1
    assert of(game, other).good_bluffs == 0
    assert of(game, mano).feats == ()  # not the last ronda


def test_a_plain_truco_refused_is_no_good_bluff(table):
    game, (mano, other) = table(cards((4, C), (5, OR), (3, B)), cards((1, E), (7, E), (2, OR)))
    play(game, (mano, ActionKind.TRUCO), (other, ActionKind.NO_QUIERO))
    assert of(game, mano).good_bluffs == 0


def test_a_raise_with_only_a_cuatro_left_in_the_last_ronda(table):
    game, (mano, other) = table(cards((2, C), (10, OR), (4, B)), cards((4, C), (3, E), (1, E)))
    play(
        game,
        (mano, Card(2, C)),
        (other, Card(4, C)),
        (mano, Card(10, OR)),
        (other, Card(3, E)),
        (other, ActionKind.TRUCO),
        (mano, ActionKind.RETRUCO),
        (other, ActionKind.NO_QUIERO),
    )
    assert of(game, mano).feats == ("maestro_del_engano",)
    assert of(game, mano).good_bluffs == 1


def test_an_envido_won_with_33_being_mano(table):
    """(11.1), and only after a quiero (11.9)."""
    hands = cards((7, OR), (6, OR), (4, B)), cards((7, C), (6, C), (4, E))
    game, (mano, other) = table(*hands)
    play(game, (mano, ActionKind.ENVIDO), (other, ActionKind.QUIERO))
    if game.config.interactive:
        game._apply(mano, Action.declare(33))
        game._apply(other, Action(ActionKind.SON_BUENAS))
    assert of(game, mano).feats == ("envido_perfecto",)
    assert of(game, other).feats == ()

    game, (mano, other) = table(*hands)
    play(game, (mano, ActionKind.ENVIDO), (other, ActionKind.NO_QUIERO))
    assert of(game, mano).feats == ()


def test_the_ancho_de_espadas_beats_a_rivals_ancho_de_basto(table):
    game, (mano, other) = table(cards((1, B), (5, OR), (4, B)), cards((1, E), (6, C), (4, E)))
    play(game, (mano, Card(1, B)), (other, Card(1, E)))
    assert of(game, other).feats == ("duelo_de_anchos",)
    assert of(game, mano).feats == ()


def test_partners_owe_a_sena_from_their_turn_on(table):
    game, order = table(
        cards((1, B), (5, OR), (4, B)),
        cards((1, E), (6, C), (4, E)),
        cards((2, B), (5, C), (4, OR)),
        cards((2, E), (6, OR), (4, C)),
        fmt=Format.PAREJAS,
    )
    assert [of(game, s).sena_turns for s in order] == [1, 0, 0, 0]
    play(game, (order[0], Card(1, B)))
    assert [of(game, s).sena_turns for s in order] == [1, 1, 0, 0]


def test_one_against_one_nobody_owes_a_sena(table):
    game, order = table(cards((1, B), (5, OR), (4, B)), cards((1, E), (6, C), (4, E)))
    assert [of(game, s).sena_turns for s in order] == [0, 0]
