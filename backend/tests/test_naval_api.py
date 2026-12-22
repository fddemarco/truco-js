"""Batalla naval's routes (`app/routers/naval.py`) and the shared table routes on it, on the
server and offline (`app/games/local.py`, the same JSON)."""

from app.games.naval.schemas import NavalCreate, NavalPlay
from app.routers.naval import CREATE_EXAMPLES, PLAY_EXAMPLES
from tests.table_api import Api

HUMAN = {"kind": "human"}
BOT = {"kind": "bot", "level": "facil"}
PLACE = PLAY_EXAMPLES["colocar"]["value"]


def start(api: Api, seats, **options) -> tuple[str, list[str]]:
    res = api.post("/api/naval", {"seats": seats, **options})
    assert res.status_code == 201, res.json()
    game = res.json()["id"]
    tokens = []
    for i, s in enumerate(seats):
        if s["kind"] == "human":
            tokens.append(api.post(f"/api/games/{game}/join", {"seat": i}).json()["token"])
    for token in tokens:
        api.get(f"/api/games/{game}", token)
    return game, tokens


def play(api: Api, game: str, token: str, **body):
    return api.post(f"/api/naval/{game}/play", body, token)


def test_a_partida_with_hints_plays_to_the_end(api):
    game, (token,) = start(api, [HUMAN, BOT], assisted=True)
    view = api.get(f"/api/games/{game}", token).json()
    assert view["game"] == "naval" and view["placing"] and view["to_act"] == 0
    view = play(api, game, token, **PLACE).json()
    assert not view["placing"]
    for _ in range(100):
        if view["finished"]:
            break
        res = play(api, game, token, kind="tirar", cells=view["hint"], since=view["step"])
        assert res.status_code == 200, res.json()
        view = res.json()
    assert view["finished"] and len(view["winners"]) == 1


def test_a_spectator_and_the_rival_get_no_ships(api):
    game, (a, b) = start(api, [HUMAN, HUMAN])
    play(api, game, a, **PLACE)
    for token in (b, None):
        seat = api.get(f"/api/games/{game}", token, {"since": 0}).json()["seats"][0]
        assert seat["ready"] and seat["ships"] is None
    assert len(api.get(f"/api/games/{game}", a).json()["seats"][0]["ships"]) == 5


def test_what_the_rules_refuse_is_400_and_bad_bodies_422(api):
    game, (token,) = start(api, [HUMAN, BOT])
    assert play(api, game, token, kind="tirar", cells=[0]).status_code == 400
    assert play(api, game, token, kind="colocar", ships=PLACE["ships"][:4]).status_code == 400
    assert play(api, game, token, kind="tirar", cells=[100]).status_code == 422
    assert play(api, game, token, kind="hundir").status_code == 422
    assert play(api, game, "nope", kind="tirar", cells=[0]).status_code == 403


def test_another_games_table_is_404_and_bad_setups_422(api):
    domino = api.post("/api/domino", {"seats": [HUMAN, BOT]}).json()["id"]
    token = api.post(f"/api/games/{domino}/join", {"seat": 0}).json()["token"]
    assert play(api, domino, token, kind="tirar", cells=[0]).status_code == 404
    assert api.post("/api/naval", {"seats": [HUMAN]}).status_code == 422
    assert api.post("/api/naval", {"seats": [HUMAN] * 3}).status_code == 422
    assert api.post("/api/naval", {"seats": [BOT, BOT]}).status_code == 422


def test_the_docs_examples_are_valid():
    for example in CREATE_EXAMPLES.values():
        NavalCreate.model_validate(example["value"])
    for example in PLAY_EXAMPLES.values():
        NavalPlay.model_validate(example["value"])
