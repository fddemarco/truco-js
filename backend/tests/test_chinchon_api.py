"""Chinchón's routes (`app/routers/chinchon.py`) and the shared table routes on a chinchón
game, on the server and offline (`app/games/local.py`, the same JSON)."""

import pytest

from tests.table_api import Api

HUMAN = {"kind": "human"}


def bot(level="normal"):
    return {"kind": "bot", "level": level}


def start(api: Api, seats, **options) -> tuple[str, list[str]]:
    res = api.post("/api/chinchon", {"seats": seats, "speed": "instant", **options})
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
    """Every human cuts when it can, else plays its first legal move, until the end."""
    view = api.get(f"/api/games/{game}", tokens[0]).json()
    for _ in range(5000):
        if view["finished"]:
            return view
        turn = view["to_act"]
        mine = [t for t in tokens if api.get(f"/api/games/{game}", t).json()["me"] == turn]
        if turn is None or not mine:
            view = api.get(f"/api/games/{game}", tokens[0]).json()  # the next deal
            continue
        seen = api.get(f"/api/games/{game}", mine[0]).json()
        moves = seen["moves"]
        move = next((m for m in moves if m["kind"] == "cortar"), moves[0])
        body = {"kind": move["kind"], "source": move["source"], "card": move["card"]}
        res = api.post(f"/api/chinchon/{game}/play", {**body, "since": seen["step"]}, mine[0])
        assert res.status_code == 200, res.json()
        view = res.json()
    pytest.fail("the partida didn't end")


@pytest.mark.parametrize(
    ("seats", "options"),
    [
        ([HUMAN, bot("dificil")], {}),
        ([HUMAN, bot("facil"), bot()], {"deck": 40, "limit": 101}),
        ([HUMAN, bot(), HUMAN, bot("dificil")], {"deck": 48, "reenganche": True}),
    ],
)
def test_a_partida_against_bots_plays_to_the_end(api, seats, options):
    game, tokens = start(api, seats, **options)
    view = play_out(api, game, tokens)
    assert view["game"] == "chinchon" and view["deck"] == options.get("deck", 50)
    assert view["winner"] is not None
    assert [e["kind"] for e in view["events"]][-1] == "resultado"
    assert view["last_hand"] is not None


def test_the_table_is_read_and_joined_like_any_game(api):
    game, (token,) = start(api, [HUMAN, bot()])
    view = api.get(f"/api/games/{game}", token).json()
    assert view["game"] == "chinchon" and view["me"] == 0 and view["started"]
    if view["phase"] == "terminada":
        # The bot may cut on its first turn: the hand is over and counted before ours.
        assert view["my_cards"] == [] and view["last_hand"] is not None
    else:
        assert len(view["my_cards"]) in (7, 8)
    spectator = api.get(f"/api/games/{game}").json()
    assert spectator["my_cards"] == [] and spectator["me"] is None
    assert api.post(f"/api/games/{game}/join", {"seat": 1}).status_code == 409


def test_bad_moves_are_400_and_other_games_404(api):
    game, tokens = start(api, [HUMAN, HUMAN])
    view = api.get(f"/api/games/{game}", tokens[0]).json()
    other = api.post("/api/games", {"format": "pica_pica", "seats": [HUMAN, HUMAN]})
    truco = other.json()["id"]
    turn, idle = tokens[view["to_act"]], tokens[1 - view["to_act"]]
    draw = {"kind": "robar", "source": "mazo"}
    assert api.post(f"/api/chinchon/{game}/play", draw, idle).status_code == 400
    card = api.get(f"/api/games/{game}", turn).json()["my_cards"][0]
    throw = {"kind": "tirar", "card": card}
    assert api.post(f"/api/chinchon/{game}/play", throw, turn).status_code == 400  # draw first
    assert api.post(f"/api/chinchon/{truco}/play", draw, turn).status_code == 404
    assert api.post(f"/api/chinchon/{game}/play", draw).status_code == 422  # no token
    assert api.post(f"/api/chinchon/{game}/play", draw, turn).status_code == 200


def test_a_setup_that_does_not_fit_is_422(api):
    assert api.post("/api/chinchon", {"seats": [HUMAN]}).status_code == 422
    assert api.post("/api/chinchon", {"seats": [HUMAN] * 5}).status_code == 422
    assert api.post("/api/chinchon", {"seats": [HUMAN, bot()], "deck": 44}).status_code == 422
    assert api.post("/api/chinchon", {"seats": [bot(), bot()]}).status_code == 422


def test_an_assisted_partida_hints_the_move_on_your_turn(api):
    game, tokens = start(api, [HUMAN, HUMAN], assisted=True)
    views = [api.get(f"/api/games/{game}", t).json() for t in tokens]
    turn = next(v for v in views if v["to_act"] == v["me"])
    idle = next(v for v in views if v["to_act"] != v["me"])
    assert turn["assisted"] and idle["assisted"] and idle["hint"] is None
    token = tokens[turn["me"]]
    for _ in range(2):  # robar, then tirar or cortar: each hinted, each legal
        hint = turn["hint"]
        assert hint in turn["moves"]
        assert api.get(f"/api/games/{game}", token).json()["hint"] == hint
        body = {"kind": hint["kind"], "source": hint["source"], "card": hint["card"]}
        res = api.post(f"/api/chinchon/{game}/play", {**body, "since": turn["step"]}, token)
        assert res.status_code == 200, res.json()
        turn = res.json()
    assert turn["hint"] is None or turn["to_act"] == turn["me"]


def test_no_hints_unless_assisted(api):
    game, tokens = start(api, [HUMAN, HUMAN])
    views = [api.get(f"/api/games/{game}", t).json() for t in tokens]
    assert all(v["hint"] is None and not v["assisted"] for v in views)
