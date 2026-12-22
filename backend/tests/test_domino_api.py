"""Dominó's routes (`app/routers/domino.py`) and the shared table routes on a dominó game, on
the server and offline (`app/games/local.py`, the same JSON)."""

import pytest

from tests.table_api import Api

HUMAN = {"kind": "human"}


def bot(level="normal"):
    return {"kind": "bot", "level": level}


def start(api: Api, seats, **options) -> tuple[str, str]:
    res = api.post("/api/domino", {"seats": seats, "speed": "instant", **options})
    assert res.status_code == 201, res.json()
    game = res.json()["id"]
    joined = api.post(f"/api/games/{game}/join", {"seat": 0, "name": "Ana"})
    return game, joined.json()["token"]


@pytest.mark.parametrize(
    ("fmt", "bots"), [("mano_a_mano", 1), ("tres", 2), ("cuatro", 3), ("parejas", 3)]
)
def test_a_partida_plays_to_the_end(api, fmt, bots):
    game, token = start(api, [HUMAN, *[bot()] * bots], format=fmt, target=50)
    for _ in range(2000):
        view = api.get(f"/api/games/{game}", token).json()
        if view["finished"]:
            break
        if view["moves"]:
            res = api.post(f"/api/domino/{game}/play", view["moves"][0], token)
            assert res.status_code == 200, res.json()
    else:
        pytest.fail("the partida didn't end")
    assert view["game"] == "domino" and view["score"][view["winner"]] >= 50
    assert view["last_hand"]["left"] and view["events"][-1]["kind"] == "resultado"


def test_the_table_is_read_and_joined_like_any_game(api):
    game, token = start(api, [HUMAN, bot()])
    view = api.get(f"/api/games/{game}", token).json()
    assert view["me"] == 0 and view["started"] and len(view["my_tiles"]) in range(1, 22)
    spectator = api.get(f"/api/games/{game}").json()
    assert spectator["my_tiles"] == [] and spectator["me"] is None
    assert api.post(f"/api/games/{game}/join", {"seat": 1}).status_code == 409


def test_bad_moves_and_setups(api):
    game, token = start(api, [HUMAN, bot()])
    path = f"/api/domino/{game}/play"
    assert api.post(path, {"kind": "robar"}, "nope").status_code == 403
    assert api.post(path, {"kind": "robar"}).status_code == 422
    assert api.post(path, {"kind": "pasar"}, token).status_code == 422
    assert api.post(path, {"kind": "jugar", "tile": {"a": 7, "b": 0}}, token).status_code == 422
    assert api.post(path, {"kind": "jugar"}, token).status_code == 400
    assert api.post("/api/domino", {"seats": [HUMAN, bot(), bot()]}).status_code == 422
    assert api.post("/api/domino", {"seats": [HUMAN, bot()], "target": 70}).status_code == 422
    assert api.post("/api/domino", {"seats": [bot(), bot()]}).status_code == 422
    other = api.post("/api/chancho", {"seats": [HUMAN, bot(), bot()]}).json()["id"]
    other_token = api.post(f"/api/games/{other}/join", {"seat": 0}).json()["token"]
    res = api.post(f"/api/domino/{other}/play", {"kind": "robar"}, other_token)
    assert res.status_code == 404
