"""A lesson's fixed cards (docs/adr/2026-12-28-a-lessons-cards-come-with-the-table.md)."""

import json
import random

import pytest

from app.games import setup
from app.games.create import table
from app.games.local import LocalTables
from app.games.schemas import GameCreate
from app.games.session import GameSession
from app.truco.codes import card_id, sim_code
from tests.test_games_api import BOT, HUMAN

ROCA = {"kind": "client_bot", "client_bot": "roca-lesson"}
FIRST = [[27, 10, 11], [0, 1, 12]]
SECOND = [[12, 20, 33], [2, 13, 14]]
LAST = [[24, 3, 33], [0, 26, 12]]
DEALS = {"dealer": 1, "manos": [FIRST, SECOND], "match_point": LAST}


def lesson(**changes) -> GameCreate:
    body = {
        "mode": "strict",
        "format": "pica_pica",
        "scoring": {"target": 15},
        "seats": [HUMAN, ROCA],
        "speed": "instant",
        "deals": DEALS,
    }
    return GameCreate.model_validate(body | changes)


def deal(game: GameSession) -> list[list[int]]:
    game.deal_at = 0
    game.tick(0)
    assert game.match.hand is not None
    return [[card_id(c) for c in game.match.hand.dealt[s]] for s in (0, 1)]


def to_the_mazo(game: GameSession) -> None:
    hand = game.match.hand
    assert hand is not None and hand.to_act is not None
    seat = hand.to_act
    if seat == 0:
        move = next(a for a in hand.legal_actions(0) if sim_code(a) == 48)
        game.act(game.seats[0].token or "", move)
    else:
        game.bot_act(game.seats[1].token or "", 48)


def test_each_mano_has_its_cards_and_then_the_mazo_is_shuffled():
    game = table("g", lesson())
    game.join(0, "Ana")
    assert deal(game) == FIRST
    assert game.match.hand.mano == 0  # the bot dealt the first (5.5)
    to_the_mazo(game)
    assert deal(game) == SECOND
    assert game.match.hand.mano == 1
    to_the_mazo(game)
    assert deal(game) not in (FIRST, SECOND, LAST)


def test_match_point_has_its_own_cards():
    game = table("g", lesson())
    game.join(0, "Ana")
    deal(game)
    game.match.score = [3, 13]
    to_the_mazo(game)
    assert game.match.score == [3, 14]
    assert deal(game) == LAST


@pytest.mark.parametrize(
    "changes",
    [
        {"mode": "interactive"},
        {"format": "redonda", "seats": [HUMAN, *[BOT] * 5]},
        {"seats": [HUMAN, HUMAN]},
        {"party": {}},
        {"deals": DEALS | {"manos": [[[1, 2, 3], [3, 4, 5]]]}},
    ],
)
def test_only_a_lesson_can_have_them(changes):
    with pytest.raises(setup.SetupError):
        table("g", lesson(**changes))


def test_the_api_and_the_browser_take_them(client):
    body = lesson().model_dump(mode="json")
    assert client.post("/api/games", json=body).status_code == 201
    made = json.loads(LocalTables().request("POST", "/api/games", body=json.dumps(body)))
    assert made["status"] == 201, made
    body["deals"]["manos"] = [[[1, 2, 40], [3, 4, 5]]]
    assert client.post("/api/games", json=body).status_code == 422


def test_a_game_saved_before_them_still_deals():
    game = table("g", lesson(deals=None))
    del game.__dict__["deals"]
    game.join(0, "Ana")
    random.seed(1)
    assert len({c for hand in deal(game) for c in hand}) == 6
