"""Escoba's routes (`app/routers/escoba.py`) and the shared table routes on an escoba game,
on the server and offline (`app/games/local.py`, the same JSON)."""

import pytest

from app.games import local
from tests.test_local import Browser

HUMAN = {"kind": "human"}


def bot(level="normal"):
    return {"kind": "bot", "level": level}


class Api:
    """The server's TestClient or the browser's LocalTables, behind one interface."""

    def __init__(self, client=None, browser: Browser | None = None) -> None:
        self.client, self.browser = client, browser

    def post(self, path, body, token=None):
        headers = {"X-Seat-Token": token} if token else {}
        if self.browser is not None:
            return self.browser.post(path, headers, body)
        return self.client.post(path, json=body, headers=headers)

    def get(self, path, token=None, params=None):
        headers = {"X-Seat-Token": token} if token else {}
        if self.browser is not None:
            return self.browser.get(path, headers, params)
        return self.client.get(path, headers=headers, params=params)


@pytest.fixture(params=["server", "offline"])
def api(request, client, monkeypatch) -> Api:
    if request.param == "server":
        return Api(client=client)
    monkeypatch.setattr(local, "now_ms", lambda: 10**15)
    return Api(browser=Browser())


def start(api: Api, seats, fmt="mano_a_mano", target=15) -> tuple[str, list[str]]:
    res = api.post(
        "/api/escoba", {"format": fmt, "target": target, "seats": seats, "speed": "instant"}
    )
    assert res.status_code == 201, res.json()
    game = res.json()["id"]
    tokens = []
    for i, s in enumerate(seats):
        if s["kind"] == "human":
            joined = api.post(f"/api/games/{game}/join", {"seat": i, "name": f"P{i}"})
            assert joined.status_code == 200, joined.json()
            tokens.append(joined.json()["token"])
    return game, tokens


def play_out(api: Api, game: str, tokens: list[str]) -> dict:
    """Every human plays its first legal move until the partida is over."""
    view = api.get(f"/api/games/{game}", tokens[0]).json()
    for _ in range(3000):
        if view["finished"]:
            return view
        turn = view["to_act"]
        mine = [t for t in tokens if api.get(f"/api/games/{game}", t).json()["me"] == turn]
        if turn is None or not mine:
            view = api.get(f"/api/games/{game}", tokens[0]).json()  # the next deal
            continue
        seen = api.get(f"/api/games/{game}", mine[0]).json()
        move = seen["moves"][0]
        res = api.post(
            f"/api/escoba/{game}/play",
            {"card": move["card"], "take": move["take"], "since": seen["step"]},
            mine[0],
        )
        assert res.status_code == 200, res.json()
        view = res.json()
    pytest.fail("the partida didn't end")


@pytest.mark.parametrize(
    ("fmt", "seats"),
    [
        ("mano_a_mano", [HUMAN, bot("dificil")]),
        ("tres", [HUMAN, bot("facil"), bot()]),
        ("parejas", [HUMAN, bot(), HUMAN, bot("dificil")]),
    ],
)
def test_a_partida_against_bots_plays_to_the_end(api, fmt, seats):
    game, tokens = start(api, seats, fmt)
    view = play_out(api, game, tokens)
    assert view["game"] == "escoba" and view["format"] == fmt
    assert view["winner"] is not None and max(view["score"]) >= 15
    assert [e["kind"] for e in view["events"]][-1] == "resultado"
    assert len(view["last_count"]) == view["teams"]


def test_the_table_is_read_and_joined_like_any_game(api):
    game, (token,) = start(api, [HUMAN, bot()])
    view = api.get(f"/api/games/{game}", token).json()
    assert view["game"] == "escoba" and view["me"] == 0 and view["started"]
    assert len(view["my_cards"]) in (2, 3)  # the bot may have played first
    spectator = api.get(f"/api/games/{game}").json()
    assert spectator["my_cards"] == [] and spectator["me"] is None
    assert api.post(f"/api/games/{game}/join", {"seat": 1}).status_code == 409


def test_bad_moves_are_400_and_other_games_404(api):
    game, tokens = start(api, [HUMAN, HUMAN], target=21)
    view = api.get(f"/api/games/{game}", tokens[0]).json()
    other = api.post("/api/games", {"format": "pica_pica", "seats": [HUMAN, {"kind": "human"}]})
    truco = other.json()["id"]
    turn, idle = tokens[view["to_act"]], tokens[1 - view["to_act"]]
    idle_card = api.get(f"/api/games/{game}", idle).json()["my_cards"][0]
    for token, card in ((idle, idle_card), (turn, idle_card), (turn, {"number": 8, "suit": "oro"})):
        res = api.post(f"/api/escoba/{game}/play", {"card": card, "take": []}, token)
        assert res.status_code == 400, res.json()
    token = turn
    move = {"card": {"number": 1, "suit": "oro"}}
    assert api.post(f"/api/escoba/{truco}/play", move, token).status_code == 404
    assert api.post(f"/api/games/{game}/act", {"action": {"kind": "jugar"}}, token).status_code in (
        403,
        404,
    )
    assert api.post(f"/api/escoba/{game}/play", move).status_code == 422  # no token


def test_a_setup_that_does_not_fit_the_format_is_422(api):
    body = {"format": "parejas", "seats": [HUMAN, bot()]}
    assert api.post("/api/escoba", body).status_code == 422
    body = {"format": "mano_a_mano", "target": 20, "seats": [HUMAN, bot()]}
    assert api.post("/api/escoba", body).status_code == 422
    body = {"format": "mano_a_mano", "seats": [bot(), bot()]}
    assert api.post("/api/escoba", body).status_code == 422
