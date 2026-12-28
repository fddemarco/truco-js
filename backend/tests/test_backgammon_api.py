"""Backgammon's routes (`app/routers/backgammon.py`) and the shared table routes on it, on the
server and offline (`app/games/local.py`, the same JSON)."""

from app.games.backgammon.schemas import BackgammonCreate, BackgammonPlay
from app.routers.backgammon import CREATE_EXAMPLES, PLAY_EXAMPLES
from tests.table_api import Api

HUMAN = {"kind": "human"}
BOT = {"kind": "bot", "level": "facil"}


def start(api: Api, seats, **options) -> tuple[str, list[str]]:
    res = api.post("/api/backgammon", {"seats": seats, **options})
    assert res.status_code == 201, res.json()
    game = res.json()["id"]
    tokens = []
    for i, s in enumerate(seats):
        if s["kind"] == "human":
            tokens.append(api.post(f"/api/games/{game}/join", {"seat": i}).json()["token"])
    for token in tokens:
        api.get(f"/api/games/{game}", token)
    return game, tokens


def play(api: Api, game: str, token: str, **body):
    return api.post(f"/api/backgammon/{game}/play", body, token)


def test_a_partida_with_hints_plays_to_the_end(api, monkeypatch):
    monkeypatch.setattr("app.backgammon.bots.CANDIDATES", 1)  # a hint found sooner, good or not
    game, (token,) = start(api, [HUMAN, BOT], assisted=True, target=1)
    view = api.get(f"/api/games/{game}", token).json()
    assert view["game"] == "backgammon" and view["partida"] == 1
    for _ in range(300):
        if view["finished"]:
            break
        res = play(api, game, token, **view["hint"], since=view["step"])
        assert res.status_code == 200, res.json()
        view = res.json()
    assert view["finished"] and view["winner"] in (0, 1) and view["last"]["points"] >= 1


def test_everyone_sees_the_same_board(api):
    game, (a, b) = start(api, [HUMAN, HUMAN])
    seen = [api.get(f"/api/games/{game}", token).json() for token in (a, b, None)]
    assert len({str(view["seats"]) for view in seen}) == 1
    assert sorted(seen[0]["dice"]) != [] and seen[0]["phase"] == "mover"


def test_what_the_rules_refuse_is_400_and_bad_bodies_422(api):
    game, (token,) = start(api, [HUMAN, BOT])
    # The first to play has rolled already, and after a bot's turn it isn't the time to move.
    view = api.get(f"/api/games/{game}", token).json()
    kind = "tirar" if view["phase"] == "mover" else "mover"
    assert play(api, game, token, kind=kind).status_code == 400
    assert play(api, game, token, kind="doblar").status_code == 400
    for move in ({"start": 26, "die": 1}, {"start": 0, "die": 1}, {"start": 6, "die": 7}):
        assert play(api, game, token, kind="mover", moves=[move]).status_code == 422
    assert play(api, game, token, kind="correr").status_code == 422
    assert play(api, game, "nope", kind="tirar").status_code == 403


def test_another_games_table_is_404_and_bad_setups_422(api):
    domino = api.post("/api/domino", {"seats": [HUMAN, BOT]}).json()["id"]
    token = api.post(f"/api/games/{domino}/join", {"seat": 0}).json()["token"]
    assert play(api, domino, token, kind="tirar").status_code == 404
    assert api.post("/api/backgammon", {"seats": [HUMAN]}).status_code == 422
    assert api.post("/api/backgammon", {"seats": [HUMAN] * 3}).status_code == 422
    assert api.post("/api/backgammon", {"seats": [HUMAN] * 2, "target": 2}).status_code == 422


def test_the_docs_examples_are_valid():
    for example in CREATE_EXAMPLES.values():
        BackgammonCreate.model_validate(example["value"])
    for example in PLAY_EXAMPLES.values():
        BackgammonPlay.model_validate(example["value"])
