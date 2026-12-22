"""Generala's routes (`app/routers/generala.py`) and the shared table routes on it, on the
server and offline (`app/games/local.py`, the same JSON)."""

from app.games.generala.schemas import GeneralaCreate, GeneralaPlay
from app.routers.generala import CREATE_EXAMPLES, PLAY_EXAMPLES
from tests.table_api import Api

HUMAN = {"kind": "human"}
BOT = {"kind": "bot", "level": "facil"}


def start(api: Api, seats, **options) -> tuple[str, list[str]]:
    res = api.post("/api/generala", {"seats": seats, **options})
    assert res.status_code == 201, res.json()
    game = res.json()["id"]
    tokens = []
    for i, s in enumerate(seats):
        if s["kind"] == "human":
            tokens.append(api.post(f"/api/games/{game}/join", {"seat": i}).json()["token"])
    return game, tokens


def play(api: Api, game: str, token: str, **body):
    return api.post(f"/api/generala/{game}/play", body, token)


def test_a_partida_with_hints_plays_to_the_end(api):
    game, (token,) = start(api, [HUMAN, BOT], assisted=True)
    view = api.get(f"/api/games/{game}", token).json()
    assert view["game"] == "generala" and view["doble"] and len(view["boxes"]) == 11
    for _ in range(60):
        if view["finished"]:
            break
        hint = view["hint"] or {"box": None, "keep": []}
        if hint["box"]:
            res = play(api, game, token, kind="anotar", box=hint["box"], since=view["step"])
        else:
            res = play(api, game, token, kind="tirar", keep=hint["keep"], since=view["step"])
        assert res.status_code == 200, res.json()
        view = res.json()
    assert view["finished"] and view["winners"]
    assert view["events"][-1]["kind"] == "resultado"


def test_the_table_is_read_and_joined_like_any_game(api):
    game, (_, b) = start(api, [HUMAN, HUMAN, BOT], doble=False)
    view = api.get(f"/api/games/{game}", b).json()
    assert view["me"] == 1 and view["started"] and len(view["boxes"]) == 10
    assert api.get(f"/api/games/{game}").json()["me"] is None
    assert api.post(f"/api/games/{game}/join", {"seat": 2}).status_code == 409
    assert play(api, game, "nope", kind="tirar").status_code == 403


def test_what_the_rules_refuse_is_400_and_bad_bodies_422(api):
    game, (token,) = start(api, [HUMAN, BOT])
    api.get(f"/api/games/{game}", token)
    assert play(api, game, token, kind="anotar", box="uno").status_code == 400
    assert play(api, game, token, kind="tirar", keep=[1]).status_code == 400
    assert play(api, game, token, kind="tirar", keep=[5]).status_code == 422
    assert play(api, game, token, kind="anotar", box="trio").status_code == 422
    assert play(api, game, token, kind="soplar").status_code == 422


def test_the_browser_cant_send_the_dice(api):
    """The numbers are the server's: whatever else a move carries is ignored."""
    game, (token,) = start(api, [HUMAN, BOT])
    api.get(f"/api/games/{game}", token)
    seen = set()
    for _ in range(3):
        view = play(api, game, token, kind="tirar", dice=[6] * 5, seed=1).json()
        seen.add(tuple(view["dice"]))
        if view["finished"]:
            break
    assert seen != {(6,) * 5}


def test_another_games_table_is_404_and_bad_setups_422(api):
    chinchon = api.post("/api/chinchon", {"seats": [HUMAN, BOT]}).json()["id"]
    token = api.post(f"/api/games/{chinchon}/join", {"seat": 0}).json()["token"]
    assert play(api, chinchon, token, kind="tirar").status_code == 404
    assert api.post("/api/generala", {"seats": [HUMAN]}).status_code == 422
    assert api.post("/api/generala", {"seats": [HUMAN] * 7}).status_code == 422
    assert api.post("/api/generala", {"seats": [BOT, BOT]}).status_code == 422


def test_the_docs_examples_are_valid():
    for example in CREATE_EXAMPLES.values():
        GeneralaCreate.model_validate(example["value"])
    for example in PLAY_EXAMPLES.values():
        GeneralaPlay.model_validate(example["value"])
