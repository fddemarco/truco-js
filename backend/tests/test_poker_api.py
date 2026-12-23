"""Poker's routes (`app/routers/poker.py`) and the shared table routes on it, on the server and
offline (`app/games/local.py`, the same JSON)."""

from app.games.poker.schemas import PokerCreate, PokerPlay
from app.routers.poker import CREATE_EXAMPLES, PLAY_EXAMPLES
from tests.table_api import Api

HUMAN = {"kind": "human"}
BOT = {"kind": "bot", "level": "facil"}


def start(api: Api, seats, **options) -> tuple[str, list[str]]:
    res = api.post("/api/poker", {"seats": seats, **options})
    assert res.status_code == 201, res.json()
    game = res.json()["id"]
    tokens = []
    for i, s in enumerate(seats):
        if s["kind"] == "human":
            tokens.append(api.post(f"/api/games/{game}/join", {"seat": i}).json()["token"])
    return game, tokens


def play(api: Api, game: str, token: str, **body):
    return api.post(f"/api/poker/{game}/play", body, token)


def test_a_partida_with_hints_plays_to_the_end(api):
    game, (token,) = start(api, [HUMAN, BOT], assisted=True, pace=4, speed="instant")
    view = api.get(f"/api/games/{game}", token).json()
    assert view["game"] == "poker" and view["stack"] == 1000 and view["pace"] == 4
    for _ in range(600):
        if view["finished"]:
            break
        if view["hand_over"]:  # the next request deals
            view = api.get(f"/api/games/{game}", token, {"since": view["step"]}).json()
            continue
        hint = view["hint"]
        res = play(api, game, token, kind=hint["kind"], to=hint["to"], since=view["step"])
        assert res.status_code == 200, res.json()
        view = res.json()
    assert view["finished"] and view["seats"][view["winner"]]["place"] == 1
    assert view["events"][-1]["kind"] == "resultado"


def test_the_table_is_read_and_joined_like_any_game(api):
    game, (_, b) = start(api, [HUMAN, HUMAN, BOT], stack=4000)
    view = api.get(f"/api/games/{game}", b).json()
    assert view["me"] == 1 and view["started"] and len(view["my_cards"]) == 2
    watching = api.get(f"/api/games/{game}").json()
    assert watching["me"] is None and watching["my_cards"] == []
    assert api.post(f"/api/games/{game}/join", {"seat": 2}).status_code == 409
    assert play(api, game, "nope", kind="igualar").status_code == 403


def test_what_the_rules_refuse_is_400_and_bad_bodies_422(api):
    game, (token,) = start(api, [HUMAN, BOT])
    api.get(f"/api/games/{game}", token)
    assert play(api, game, token, kind="apostar", to=3).status_code == 400
    assert play(api, game, token, kind="apostar").status_code == 400
    assert play(api, game, token, kind="apostar", to=-5).status_code == 422
    assert play(api, game, token, kind="mostrar").status_code == 422


def test_another_games_table_is_404_and_bad_setups_422(api):
    chinchon = api.post("/api/chinchon", {"seats": [HUMAN, BOT]}).json()["id"]
    token = api.post(f"/api/games/{chinchon}/join", {"seat": 0}).json()["token"]
    assert play(api, chinchon, token, kind="igualar").status_code == 404
    assert api.post("/api/poker", {"seats": [HUMAN]}).status_code == 422
    assert api.post("/api/poker", {"seats": [HUMAN] * 7}).status_code == 422
    assert api.post("/api/poker", {"seats": [BOT, BOT]}).status_code == 422
    assert api.post("/api/poker", {"seats": [HUMAN, BOT], "stack": 50}).status_code == 422


def test_the_docs_examples_are_valid():
    for example in CREATE_EXAMPLES.values():
        PokerCreate.model_validate(example["value"])
    for example in PLAY_EXAMPLES.values():
        PokerPlay.model_validate(example["value"])
