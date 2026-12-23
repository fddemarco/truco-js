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
    """A simple person: takes the pozo if it can, cuts if it can, throws its last card."""
    match view["phase"]:
        case "robar" if view["takes"]:
            return {"kind": "levantar", "lays": view["takes"][0]}
        case "robar":
            return {"kind": "robar"}
        case "responder":
            return {"kind": "responder", "yes": True}
    if view["way_out"]:
        return {"kind": "cortar"}
    return {"kind": "tirar", "card": view["my_cards"][0]}


@pytest.mark.parametrize(("fmt", "bots"), [("mano_a_mano", 1), ("tres", 2), ("parejas", 3)])
def test_a_partida_plays_to_the_end(api, fmt, bots):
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
        pytest.fail("the partida didn't end")
    assert view["game"] == "canasta" and view["score"][view["winner"]] >= 1500
    assert view["last_hand"]["counts"] and view["events"][-1]["kind"] == "resultado"


def test_the_table_is_read_and_joined_like_any_game(api):
    game, token = start(api, [HUMAN, bot()], format="mano_a_mano")
    view = api.get(f"/api/games/{game}", token).json()
    assert view["me"] == 0 and view["started"] and len(view["my_cards"]) == 15
    spectator = api.get(f"/api/games/{game}").json()
    assert spectator["my_cards"] == [] and spectator["me"] is None
    assert api.post(f"/api/games/{game}/join", {"seat": 1}).status_code == 409


def test_bad_moves_and_setups(api):
    game, token = start(api, [HUMAN, bot()], format="mano_a_mano")
    path = f"/api/canasta/{game}/play"
    assert api.post(path, {"kind": "robar"}, "nope").status_code == 403
    assert api.post(path, {"kind": "robar"}).status_code == 422
    assert api.post(path, {"kind": "mirar"}, token).status_code == 422
    five_of_gold = {"kind": "tirar", "card": {"number": 5, "suit": "oro"}}
    assert api.post(path, five_of_gold, token).status_code == 422
    assert api.post(path, {"kind": "tirar"}, token).status_code == 400
    two = [HUMAN, bot()]
    assert api.post("/api/canasta", {"seats": two}).status_code == 422  # parejas needs four
    odd = {"seats": two, "format": "mano_a_mano", "target": 700}
    assert api.post("/api/canasta", odd).status_code == 422
    other = api.post("/api/chancho", {"seats": [HUMAN, bot(), bot()]}).json()["id"]
    other_token = api.post(f"/api/games/{other}/join", {"seat": 0}).json()["token"]
    res = api.post(f"/api/canasta/{other}/play", {"kind": "robar"}, other_token)
    assert res.status_code == 404
