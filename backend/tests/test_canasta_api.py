"""Canasta's routes (`app/routers/canasta.py`) and the shared table routes on a canasta game,
on the server and offline (`app/games/local.py`, the same JSON)."""

import pytest

from tests.table_api import Api

HUMAN = {"kind": "human"}


def bot(level="normal"):
    return {"kind": "bot", "level": level}


def start(api: Api, seats, **options) -> tuple[str, str]:
    res = api.post("/api/canasta", {"seats": seats, "speed": "instant", **options})
    assert res.status_code == 201, res.json()
    game = res.json()["id"]
    joined = api.post(f"/api/games/{game}/join", {"seat": 0, "name": "Ana"})
    return game, joined.json()["token"]


def next_move(view):
    """A simple person: takes the pile if it can, cuts if it can, throws its last card."""
    match view["phase"]:
        case "draw" if view["takes"]:
            return {"kind": "take", "lays": view["takes"][0]}
        case "draw":
            return {"kind": "draw"}
        case "answer":
            return {"kind": "answer", "yes": True}
    if view["way_out"]:
        return {"kind": "cut"}
    return {"kind": "discard", "card": view["my_cards"][0]}


@pytest.mark.parametrize(("fmt", "bots"), [("heads_up", 1), ("three", 2), ("pairs", 3)])
def test_a_match_plays_to_the_end(api, fmt, bots):
    game, token = start(api, [HUMAN, *[bot()] * bots], format=fmt, target=1500)
    view = {"step": -1}
    for _ in range(3000):
        view = api.get(f"/api/games/{game}", token, {"since": str(view["step"])}).json()
        while not view["finished"] and view["to_act"] == 0:
            move = {**next_move(view), "since": view["step"]}
            res = api.post(f"/api/canasta/{game}/play", move, token)
            assert res.status_code == 200, res.json()
            view = res.json()
        if view["finished"]:
            break
    else:
        pytest.fail("the match didn't end")
    assert view["game"] == "canasta" and view["score"][view["winner"]] >= 1500
    assert view["last_hand"]["counts"] and view["events"][-1]["kind"] == "result"


def test_the_table_is_read_and_joined_like_any_game(api):
    game, token = start(api, [HUMAN, bot()], format="heads_up")
    view = api.get(f"/api/games/{game}", token).json()
    assert view["me"] == 0 and view["started"] and len(view["my_cards"]) == 15
    spectator = api.get(f"/api/games/{game}").json()
    assert spectator["my_cards"] == [] and spectator["me"] is None
    assert api.post(f"/api/games/{game}/join", {"seat": 1}).status_code == 409


def test_bad_moves_and_setups(api):
    game, token = start(api, [HUMAN, bot()], format="heads_up")
    path = f"/api/canasta/{game}/play"
    assert api.post(path, {"kind": "draw"}, "nope").status_code == 403
    assert api.post(path, {"kind": "draw"}).status_code == 422
    assert api.post(path, {"kind": "mirar"}, token).status_code == 422
    five_of_gold = {"kind": "discard", "card": {"number": 5, "suit": "coin"}}
    assert api.post(path, five_of_gold, token).status_code == 422
    assert api.post(path, {"kind": "discard"}, token).status_code == 400
    two = [HUMAN, bot()]
    assert api.post("/api/canasta", {"seats": two}).status_code == 422  # pairs needs four
    odd = {"seats": two, "format": "heads_up", "target": 700}
    assert api.post("/api/canasta", odd).status_code == 422
    other = api.post("/api/pig", {"seats": [HUMAN, bot(), bot()]}).json()["id"]
    other_token = api.post(f"/api/games/{other}/join", {"seat": 0}).json()["token"]
    res = api.post(f"/api/canasta/{other}/play", {"kind": "draw"}, other_token)
    assert res.status_code == 404
