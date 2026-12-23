"""Ludo's routes (`app/routers/ludo.py`) and the shared table routes on it, on the server and
offline (`app/games/local.py`, the same JSON)."""

from app.games.ludo.schemas import LudoCreate, LudoPlay
from app.routers.ludo import CREATE_EXAMPLES, PLAY_EXAMPLES
from tests.table_api import Api

HUMAN = {"kind": "human"}
BOT = {"kind": "bot", "level": "facil"}


def start(api: Api, seats, **options) -> tuple[str, list[str]]:
    res = api.post("/api/ludo", {"seats": seats, **options})
    assert res.status_code == 201, res.json()
    game = res.json()["id"]
    tokens = []
    for i, s in enumerate(seats):
        if s["kind"] == "human":
            tokens.append(api.post(f"/api/games/{game}/join", {"seat": i}).json()["token"])
    return game, tokens


def play(api: Api, game: str, seat: str, /, **body):
    return api.post(f"/api/ludo/{game}/play", body, seat)


def test_a_partida_with_hints_plays_to_the_end(api):
    game, (token,) = start(api, [HUMAN, BOT], assisted=True, fichas=2)
    view = api.get(f"/api/games/{game}", token).json()
    assert view["game"] == "ludo" and view["fichas"] == 2 and view["barreras"]
    for _ in range(400):
        if view["finished"]:
            break
        body = (
            {"kind": "tirar"} if view["die"] is None else {"kind": "mover", "token": view["hint"]}
        )
        res = play(api, game, token, since=view["step"], **body)
        assert res.status_code == 200, res.json()
        view = res.json()
    assert view["finished"] and view["winner"] == view["ranking"][0]
    assert view["events"][-1]["kind"] == "resultado"


def test_the_table_is_read_and_joined_like_any_game(api):
    game, (_, b) = start(api, [HUMAN, HUMAN, BOT])
    view = api.get(f"/api/games/{game}", b).json()
    assert view["me"] == 1 and view["started"]
    assert [s["arm"] for s in view["seats"]] == [0, 1, 2]
    assert api.get(f"/api/games/{game}").json()["me"] is None
    assert api.post(f"/api/games/{game}/join", {"seat": 2}).status_code == 409
    assert play(api, game, "nope", kind="tirar").status_code == 403


def test_what_the_rules_refuse_is_400_and_bad_bodies_422(api):
    game, (token,) = start(api, [HUMAN, BOT])
    api.get(f"/api/games/{game}", token)
    assert play(api, game, token, kind="mover", token=0).status_code == 400
    assert play(api, game, token, kind="mover").status_code == 400
    assert play(api, game, token, kind="mover", token=4).status_code == 422
    assert play(api, game, token, kind="soplar").status_code == 422


def test_another_games_table_is_404_and_bad_setups_422(api):
    chinchon = api.post("/api/chinchon", {"seats": [HUMAN, BOT]}).json()["id"]
    token = api.post(f"/api/games/{chinchon}/join", {"seat": 0}).json()["token"]
    assert play(api, chinchon, token, kind="tirar").status_code == 404
    assert api.post("/api/ludo", {"seats": [HUMAN]}).status_code == 422
    assert api.post("/api/ludo", {"seats": [HUMAN] * 5}).status_code == 422
    assert api.post("/api/ludo", {"seats": [HUMAN] * 2, "fichas": 3}).status_code == 422
    assert api.post("/api/ludo", {"seats": [BOT, BOT]}).status_code == 422


def test_the_docs_examples_are_valid():
    for example in CREATE_EXAMPLES.values():
        LudoCreate.model_validate(example["value"])
    for example in PLAY_EXAMPLES.values():
        LudoPlay.model_validate(example["value"])
