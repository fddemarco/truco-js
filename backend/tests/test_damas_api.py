"""Damas' routes (`app/routers/damas.py`) and the shared table routes on it, on the server and
offline (`app/games/local.py`, the same JSON)."""

from app.games.damas.schemas import DamasCreate, DamasPlay
from app.routers.damas import CREATE_EXAMPLES, PLAY_EXAMPLES
from tests.table_api import Api

HUMAN = {"kind": "human"}
BOT = {"kind": "bot", "level": "facil"}


def start(api: Api, seats, **options) -> tuple[str, list[str]]:
    res = api.post("/api/damas", {"seats": seats, **options})
    assert res.status_code == 201, res.json()
    game = res.json()["id"]
    tokens = [
        api.post(f"/api/games/{game}/join", {"seat": i}).json()["token"]
        for i, s in enumerate(seats)
        if s["kind"] == "human"
    ]
    for token in tokens:
        api.get(f"/api/games/{game}", token)
    return game, tokens


def play(api: Api, game: str, token: str, **body):
    return api.post(f"/api/damas/{game}/play", body, token)


def test_a_partida_against_a_bot_goes_on_move_by_move(api):
    game, (token,) = start(api, [HUMAN, BOT], comer="soplar")
    view = api.get(f"/api/games/{game}", token).json()
    assert view["game"] == "damas" and len(view["pieces"]) in (23, 24)
    for _ in range(12):
        if view["finished"]:
            break
        assert view["to_act"] == 0
        path = view["moves"][0]["path"]
        res = play(api, game, token, kind="jugar", path=path, since=view["step"])
        assert res.status_code == 200, res.json()
        view = res.json()
        assert view["steps"][0]["events"][0]["path"] == path


def test_what_the_rules_refuse_is_400_and_bad_bodies_422(api):
    game, tokens = start(api, [HUMAN, HUMAN])
    view = api.get(f"/api/games/{game}", tokens[0]).json()
    white, black = view["to_act"], 1 - view["to_act"]
    first = PLAY_EXAMPLES["jugar"]["value"]
    assert play(api, game, tokens[black], **first).status_code == 400
    assert play(api, game, tokens[white], kind="jugar", path=[42, 34]).status_code == 400
    assert play(api, game, tokens[white], kind="soplar", cell=17).status_code == 400
    assert play(api, game, tokens[white], kind="jugar", path=[42, 64]).status_code == 422
    assert play(api, game, tokens[white], kind="volar").status_code == 422
    assert play(api, game, "nope", **first).status_code == 403
    assert play(api, game, tokens[white], **first).status_code == 200


def test_another_games_table_is_404_and_bad_setups_422(api):
    domino = api.post("/api/domino", {"seats": [HUMAN, BOT]}).json()["id"]
    token = api.post(f"/api/games/{domino}/join", {"seat": 0}).json()["token"]
    assert play(api, domino, token, kind="jugar", path=[42, 35]).status_code == 404
    assert api.post("/api/damas", {"seats": [HUMAN]}).status_code == 422
    assert api.post("/api/damas", {"seats": [HUMAN] * 3}).status_code == 422
    assert api.post("/api/damas", {"seats": [BOT, BOT]}).status_code == 422


def test_the_docs_examples_are_valid():
    for example in CREATE_EXAMPLES.values():
        DamasCreate.model_validate(example["value"])
    for example in PLAY_EXAMPLES.values():
        DamasPlay.model_validate(example["value"])
