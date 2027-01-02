"""Steal the house's routes (`app/routers/house.py`) and the shared table routes on one of its
games, on the server and offline (`app/games/local.py`, the same JSON)."""

import pytest

from tests.table_api import Api

HUMAN = {"kind": "human"}
AS = {"number": 1, "suit": "coin"}


def bot(level="normal"):
    return {"kind": "bot", "level": level}


def start(api: Api, seats, **options) -> tuple[str, str]:
    res = api.post("/api/house", {"seats": seats, "speed": "instant", **options})
    assert res.status_code == 201, res.json()
    game = res.json()["id"]
    joined = api.post(f"/api/games/{game}/join", {"seat": 0, "name": "Ana"})
    return game, joined.json()["token"]


@pytest.mark.parametrize(("bots", "target"), [(1, 1), (2, 2), (3, 1)])
def test_a_match_plays_to_the_end(api, bots, target):
    game, token = start(api, [HUMAN, *[bot()] * bots], target=target)
    for _ in range(400):
        view = api.get(f"/api/games/{game}", token).json()
        if view["finished"]:
            break
        if view["moves"]:
            res = api.post(f"/api/house/{game}/play", view["moves"][0], token)
            assert res.status_code == 200, res.json()
    else:
        pytest.fail("the match didn't end")
    assert view["game"] == "house" and view["score"][view["winner"]] == target
    assert view["events"][-1]["kind"] == "result" and sum(view["last_hand"]["cards"]) == 40


def test_the_table_is_read_and_joined_like_any_game(api):
    game, token = start(api, [HUMAN, bot()])
    view = api.get(f"/api/games/{game}", token).json()
    assert view["me"] == 0 and view["started"] and len(view["my_cards"]) == 3
    spectator = api.get(f"/api/games/{game}").json()
    assert spectator["my_cards"] == [] and spectator["me"] is None
    assert api.post(f"/api/games/{game}/join", {"seat": 1}).status_code == 409


def test_bad_moves_and_setups(api):
    game, token = start(api, [HUMAN, bot()])
    path, discard = f"/api/house/{game}/play", {"kind": "discard", "card": AS}
    assert api.post(path, discard, "nope").status_code == 403
    assert api.post(path, discard).status_code == 422
    assert api.post(path, {"kind": "pass", "card": AS}, token).status_code == 422
    assert api.post(path, {"kind": "discard"}, token).status_code == 422
    nine = {"kind": "discard", "card": {"number": 9, "suit": "coin"}}
    assert api.post(path, nine, token).status_code == 400
    assert api.post("/api/house", {"seats": [HUMAN]}).status_code == 422
    assert api.post("/api/house", {"seats": [HUMAN, *[bot()] * 4]}).status_code == 422
    assert api.post("/api/house", {"seats": [HUMAN, bot()], "target": 5}).status_code == 422
    assert api.post("/api/house", {"seats": [bot(), bot()]}).status_code == 422
    other = api.post("/api/domino", {"seats": [HUMAN, bot()]}).json()["id"]
    other_token = api.post(f"/api/games/{other}/join", {"seat": 0}).json()["token"]
    assert api.post(f"/api/house/{other}/play", discard, other_token).status_code == 404
