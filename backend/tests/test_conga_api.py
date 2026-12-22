"""Conga's routes (`app/routers/conga.py`) and the shared table routes on a conga game, on the
server and offline (`app/games/local.py`, the same JSON)."""

import pytest

from tests.table_api import Api

HUMAN = {"kind": "human"}


def bot(level="normal"):
    return {"kind": "bot", "level": level}


def start(api: Api, seats, **options) -> tuple[str, str]:
    res = api.post("/api/conga", {"seats": seats, "speed": "instant", **options})
    assert res.status_code == 201, res.json()
    game = res.json()["id"]
    joined = api.post(f"/api/games/{game}/join", {"seat": 0, "name": "Ana"})
    return game, joined.json()["token"]


@pytest.mark.parametrize(
    ("bots", "options"),
    [(1, {"limit": 70}), (2, {"deck": 48}), (3, {"deck": 50, "reenganche": False})],
)
def test_a_partida_plays_to_the_end(api, bots, options):
    game, token = start(api, [HUMAN, *[bot()] * bots], **options)
    view = api.get(f"/api/games/{game}", token).json()
    for _ in range(3000):
        if view["finished"]:
            break
        since = view["step"]
        if not view["moves"]:
            view = api.get(f"/api/games/{game}", token, {"since": since}).json()
            continue
        moves = view["moves"]
        move = next((m for m in moves if m["kind"] == "cortar"), moves[0])
        body = {k: move[k] for k in ("kind", "source", "card")}
        res = api.post(f"/api/conga/{game}/play", {**body, "since": since}, token)
        assert res.status_code == 200, res.json()
        view = res.json()
    else:
        pytest.fail("the partida didn't end")
    assert view["game"] == "conga" and view["winner"] is not None
    assert view["deck"] == options.get("deck", 40) and view["limit"] == options.get("limit", 100)
    assert view["last_hand"] and view["events"][-1]["kind"] == "resultado"


def test_bad_moves_and_setups(api):
    game, token = start(api, [HUMAN, bot()])
    path = f"/api/conga/{game}/play"
    assert api.post(path, {"kind": "robar"}, "nope").status_code == 403
    assert api.post(path, {"kind": "pasar"}, token).status_code == 422
    assert api.post(path, {"kind": "robar"}, token).status_code == 400
    for bad in ({"limit": 101}, {"deck": 52}, {"seats": [HUMAN]}, {"seats": [bot(), bot()]}):
        body = {"seats": [HUMAN, bot()], **bad}
        assert api.post("/api/conga", body).status_code == 422
    client_bot = {"kind": "client_bot", "client_bot": "heur-tuned-1"}
    assert api.post("/api/conga", {"seats": [HUMAN, client_bot]}).status_code == 422


def test_conga_and_chinchon_tables_are_not_each_others(api):
    """Conga's session is a chinchón session, but its table is only found as conga's."""
    move = {"kind": "robar", "source": "mazo"}
    conga, token = start(api, [HUMAN, bot()])
    assert api.post(f"/api/chinchon/{conga}/play", move, token).status_code == 404
    chinchon = api.post("/api/chinchon", {"seats": [HUMAN, bot()]}).json()["id"]
    token = api.post(f"/api/games/{chinchon}/join", {"seat": 0}).json()["token"]
    assert api.post(f"/api/conga/{chinchon}/play", move, token).status_code == 404
