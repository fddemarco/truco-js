"""Pig's routes (`app/routers/pig.py`) and the shared table routes on a pig
game, on the server and offline (`app/games/local.py`, the same JSON)."""

import pytest

from app.games import local, platform, registry
from tests.table_api import Api

HUMAN = {"kind": "human"}


def bot(level="normal"):
    return {"kind": "bot", "level": level}


@pytest.fixture
def clock(monkeypatch):
    """Every read of the clock moves it on 300 ms, so bots' moments come as requests go."""
    now = [2_000_000_000_000]

    def tick() -> int:
        now[0] += 300
        return now[0]

    for module in (platform, registry, local):
        monkeypatch.setattr(module, "now_ms", tick)
    return now


def start(api: Api, seats, **options) -> tuple[str, list[str]]:
    res = api.post("/api/pig", {"seats": seats, "speed": "instant", **options})
    assert res.status_code == 201, res.json()
    game = res.json()["id"]
    tokens = []
    for i, s in enumerate(seats):
        if s["kind"] == "human":
            joined = api.post(f"/api/games/{game}/join", {"seat": i, "name": f"P{i}"})
            assert joined.status_code == 200, joined.json()
            tokens.append(joined.json()["token"])
    return game, tokens


def play(api: Api, game: str, token: str, body: dict):
    return api.post(f"/api/pig/{game}/play", body, token)


def test_a_match_against_bots_plays_to_the_end(api, clock):
    game, (token,) = start(api, [HUMAN, bot("easy"), bot(), bot("hard")], assisted=True)
    for _ in range(5000):
        view = api.get(f"/api/games/{game}", token).json()
        if view["finished"]:
            break
        hint = view["hint"]
        if hint and hint["pig"]:
            res = play(api, game, token, {"kind": "pig", "reaction_ms": 500})
            assert res.status_code in (200, 400), res.json()
        elif hint and hint["card"] and not view["seats"][0]["chose"]:
            # A bot's hand may go down between the view and the move: then it is refused.
            res = play(api, game, token, {"kind": "pass", "card": hint["card"]})
            assert res.status_code in (200, 400), res.json()
    else:
        pytest.fail("the match didn't end")
    assert view["game"] == "pig" and view["pigs"]
    assert max(s["letters"] for s in view["seats"]) == 7
    assert view["events"][-1]["kind"] == "result"


def test_the_table_is_read_and_joined_like_any_game(api, clock):
    game, (token,) = start(api, [HUMAN, bot(), bot()])
    view = api.get(f"/api/games/{game}", token).json()
    assert view["game"] == "pig" and view["me"] == 0 and view["started"]
    assert view["numbers"] == [1, 2, 3]
    spectator = api.get(f"/api/games/{game}").json()
    assert spectator["my_cards"] == [] and spectator["me"] is None
    assert api.post(f"/api/games/{game}/join", {"seat": 1}).status_code == 409


def test_a_hand_down_in_false_and_bad_moves(api, clock):
    game, (token,) = start(api, [HUMAN, bot(), bot()])
    view = api.get(f"/api/games/{game}", token).json()
    cards = view["my_cards"]
    if len({c["number"] for c in cards}) > 1 and view["passing"]:
        res = play(api, game, token, {"kind": "pig"})
        assert res.status_code == 200
        assert res.json()["last_round"]["false_call"] == 0
    assert play(api, game, token, {"kind": "pass"}).status_code == 400
    assert play(api, game, "nope", {"kind": "pig"}).status_code == 403


def test_another_games_table_is_404_and_bad_setups_422(api, clock):
    res = api.post("/api/escoba", {"format": "heads_up", "seats": [HUMAN, bot()]})
    escoba = res.json()["id"]
    token = api.post(f"/api/games/{escoba}/join", {"seat": 0}).json()["token"]
    assert play(api, escoba, token, {"kind": "pig"}).status_code == 404
    assert api.post("/api/pig", {"seats": [HUMAN, bot()]}).status_code == 422
    assert api.post("/api/pig", {"seats": [bot(), bot(), bot()]}).status_code == 422
