"""Casita robada's routes (`app/routers/casita.py`) and the shared table routes on a casita
robada game, on the server and offline (`app/games/local.py`, the same JSON)."""

import pytest

from tests.table_api import Api

HUMAN = {"kind": "human"}
AS = {"number": 1, "suit": "oro"}


def bot(level="normal"):
    return {"kind": "bot", "level": level}


def start(api: Api, seats, **options) -> tuple[str, str]:
    res = api.post("/api/casita", {"seats": seats, "speed": "instant", **options})
    assert res.status_code == 201, res.json()
    game = res.json()["id"]
    joined = api.post(f"/api/games/{game}/join", {"seat": 0, "name": "Ana"})
    return game, joined.json()["token"]


@pytest.mark.parametrize(("bots", "target"), [(1, 1), (2, 2), (3, 1)])
def test_a_partida_plays_to_the_end(api, bots, target):
    game, token = start(api, [HUMAN, *[bot()] * bots], target=target)
    for _ in range(400):
        view = api.get(f"/api/games/{game}", token).json()
        if view["finished"]:
            break
        if view["moves"]:
            res = api.post(f"/api/casita/{game}/play", view["moves"][0], token)
            assert res.status_code == 200, res.json()
    else:
        pytest.fail("the partida didn't end")
    assert view["game"] == "casita" and view["score"][view["winner"]] == target
    assert view["events"][-1]["kind"] == "resultado" and sum(view["last_hand"]["cards"]) == 40


def test_the_table_is_read_and_joined_like_any_game(api):
    game, token = start(api, [HUMAN, bot()])
    view = api.get(f"/api/games/{game}", token).json()
    assert view["me"] == 0 and view["started"] and len(view["my_cards"]) == 3
    spectator = api.get(f"/api/games/{game}").json()
    assert spectator["my_cards"] == [] and spectator["me"] is None
    assert api.post(f"/api/games/{game}/join", {"seat": 1}).status_code == 409


def test_bad_moves_and_setups(api):
    game, token = start(api, [HUMAN, bot()])
    path, tirar = f"/api/casita/{game}/play", {"kind": "tirar", "card": AS}
    assert api.post(path, tirar, "nope").status_code == 403
    assert api.post(path, tirar).status_code == 422
    assert api.post(path, {"kind": "pasar", "card": AS}, token).status_code == 422
    assert api.post(path, {"kind": "tirar"}, token).status_code == 422
    nine = {"kind": "tirar", "card": {"number": 9, "suit": "oro"}}
    assert api.post(path, nine, token).status_code == 400
    assert api.post("/api/casita", {"seats": [HUMAN]}).status_code == 422
    assert api.post("/api/casita", {"seats": [HUMAN, *[bot()] * 4]}).status_code == 422
    assert api.post("/api/casita", {"seats": [HUMAN, bot()], "target": 5}).status_code == 422
    assert api.post("/api/casita", {"seats": [bot(), bot()]}).status_code == 422
    other = api.post("/api/domino", {"seats": [HUMAN, bot()]}).json()["id"]
    other_token = api.post(f"/api/games/{other}/join", {"seat": 0}).json()["token"]
    assert api.post(f"/api/casita/{other}/play", tirar, other_token).status_code == 404
