"""The word game's routes (`app/routers/palabras.py`) and the shared table routes on it, on the
server and offline (`app/games/local.py`, the same JSON)."""

import pytest

from app.games.palabras.schemas import PalabrasCreate, PalabrasPlay
from app.routers.palabras import CREATE_EXAMPLES, PLAY_EXAMPLES
from tests.table_api import Api

HUMAN = {"kind": "human"}
BOT = {"kind": "bot", "level": "facil"}


def start(api: Api, seats, **options) -> tuple[str, list[str]]:
    res = api.post("/api/palabras", {"seats": seats, **options})
    assert res.status_code == 201, res.json()
    game = res.json()["id"]
    tokens = []
    for i, s in enumerate(seats):
        if s["kind"] == "human":
            tokens.append(api.post(f"/api/games/{game}/join", {"seat": i}).json()["token"])
    return game, tokens


def play(api: Api, game: str, token: str, **body):
    return api.post(f"/api/palabras/{game}/play", body, token)


@pytest.mark.parametrize("lengua", ["es", "en"])
def test_a_partida_with_hints_plays_to_the_end(api, lengua):
    game, (token,) = start(api, [HUMAN, BOT], lengua=lengua, assisted=True)
    view = api.get(f"/api/games/{game}", token).json()
    assert view["game"] == "palabras" and view["lengua"] == lengua and len(view["my_rack"]) == 7
    for _ in range(100):
        if view["finished"]:
            break
        hint = view["hint"]
        if hint["word"]:
            res = play(api, game, token, kind="jugar", tiles=hint["tiles"], since=view["step"])
        elif hint["change"]:
            res = play(api, game, token, kind="cambiar", letters=hint["change"])
        else:
            res = play(api, game, token, kind="pasar")
        assert res.status_code == 200, res.json()
        view = res.json()
    assert view["finished"] and view["winners"] == [0]
    assert view["events"][-1]["kind"] == "resultado"


def test_the_table_is_read_and_joined_like_any_game(api):
    game, (a, b) = start(api, [HUMAN, HUMAN, BOT])
    view = api.get(f"/api/games/{game}", b).json()
    assert view["me"] == 1 and view["started"] and view["lengua"] == "es"
    assert api.get(f"/api/games/{game}").json()["my_rack"] == []
    assert api.post(f"/api/games/{game}/join", {"seat": 2}).status_code == 409
    assert play(api, game, "nope", kind="pasar").status_code == 403


def test_what_the_rules_refuse_is_400_and_bad_bodies_422(api):
    game, (token,) = start(api, [HUMAN, BOT])
    api.get(f"/api/games/{game}", token)
    away = [{"row": 0, "col": 0, "letter": "A"}]
    assert play(api, game, token, kind="jugar", tiles=away).status_code == 400
    assert play(api, game, token, kind="jugar").status_code == 400
    outside = [{"row": 13, "col": 0, "letter": "A"}]
    assert play(api, game, token, kind="jugar", tiles=outside).status_code == 422
    two = [{"row": 0, "col": 0, "letter": "AB"}]
    assert play(api, game, token, kind="jugar", tiles=two).status_code == 422
    assert play(api, game, token, kind="bailar").status_code == 422


def test_another_games_table_is_404_and_bad_setups_422(api):
    res = api.post("/api/chinchon", {"seats": [HUMAN, BOT]})
    chinchon = res.json()["id"]
    token = api.post(f"/api/games/{chinchon}/join", {"seat": 0}).json()["token"]
    assert play(api, chinchon, token, kind="pasar").status_code == 404
    assert api.post("/api/palabras", {"seats": [HUMAN]}).status_code == 422
    assert api.post("/api/palabras", {"seats": [HUMAN] * 5}).status_code == 422
    assert api.post("/api/palabras", {"seats": [BOT, BOT]}).status_code == 422
    assert api.post("/api/palabras", {"seats": [HUMAN, BOT], "lengua": "fr"}).status_code == 422


def test_the_docs_examples_are_valid():
    for example in CREATE_EXAMPLES.values():
        PalabrasCreate.model_validate(example["value"])
    for example in PLAY_EXAMPLES.values():
        PalabrasPlay.model_validate(example["value"])
