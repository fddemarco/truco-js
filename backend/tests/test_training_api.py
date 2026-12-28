"""Training material: a finished strict pica-pica partido as a record (`GET .../record`, also
offline) and a player's win over a client-side bot kept by `POST /api/training/wins`."""

import copy

from sqlmodel import Session, select

from app.db import get_engine
from app.models import TrainingGame
from tests.test_games_api import HUMAN, create_format, h, next_mano, pick, view

CHAMPION = {"kind": "client_bot", "client_bot": "rl-maniac2-mem"}
MAZO = 48


def start(client, seats=(HUMAN, CHAMPION), **extra) -> tuple[str, str, str]:
    body = {"mode": "strict", "format": "pica_pica", "seats": list(seats), **extra}
    res = client.post("/api/games", json=body)
    assert res.status_code == 201, res.text
    game = res.json()["id"]
    joined = client.post(f"/api/games/{game}/join", json={"seat": 0, "name": "Ana"})
    assert joined.status_code == 200, joined.text
    return game, joined.json()["token"], res.json()["bot_tokens"]["1"]


def play_out(client, game, token, bot, bot_code=lambda legal: MAZO) -> dict:
    """The player plays the first sensible move; the bot plays `bot_code` (it folds)."""
    v = view(client, game, token)
    for _ in range(3000):
        if v["result"]:
            return v
        if v["can_deal"]:
            v = next_mano(client, game, token, v["step"])
        elif v["to_act"] == 0:
            move = {"action": pick(v["actions"]), "since": v["step"]}
            res = client.post(f"/api/games/{game}/act", headers=h(token), json=move)
            assert res.status_code == 200, res.text
            v = res.json()
        else:
            state = client.get(f"/api/games/{game}/bot", headers=h(bot)).json()
            move = {"action": bot_code(state["legal"])}
            sent = client.post(f"/api/games/{game}/bot", headers=h(bot), json=move)
            assert sent.status_code == 200
            v = view(client, game, token, v["step"])
    raise AssertionError("the partido didn't end")


def record(client, game, token) -> dict:
    res = client.get(f"/api/games/{game}/record", headers=h(token))
    assert res.status_code == 200, res.text
    return res.json()


def kept() -> list[TrainingGame]:
    with Session(get_engine()) as db:
        return list(db.exec(select(TrainingGame)).all())


def test_a_win_over_the_bot_is_kept_once(client):
    game, token, bot = start(client)
    end = play_out(client, game, token, bot)
    assert end["result"]["winner"] == 0
    rec = record(client, game, token)
    assert rec["game_id"] == game and rec["seat"] == 0 and rec["player"] == "Ana"
    assert rec["bot"] == "rl-maniac2-mem" and rec["winner"] == 0
    assert rec["score"] == end["score"]
    # The bot folded every mano: one move (mazo) or the player's moves before it.
    assert all(m["steps"][-1] == [1, MAZO] for m in rec["manos"])
    res = client.post("/api/training/wins", json=rec)
    assert res.status_code == 200, res.text
    again = client.post("/api/training/wins", json=rec)
    assert again.json()["id"] == res.json()["id"]
    rows = kept()
    assert len(rows) == 1 and rows[0].manos == rec["manos"] and rows[0].score == rec["score"]


def test_a_record_that_doesnt_replay_is_refused(client):
    game, token, bot = start(client)
    play_out(client, game, token, bot)
    rec = record(client, game, token)
    lost = copy.deepcopy(rec) | {"seat": 1, "winner": 1}
    assert client.post("/api/training/wins", json=lost).status_code == 422
    illegal = copy.deepcopy(rec) | {"game_id": "illegal"}
    first = illegal["manos"][0]
    unseen = next(c for c in range(40) if all(c not in hand for hand in first["cards"]))
    first["steps"][0][1] = unseen  # a card nobody holds
    assert client.post("/api/training/wins", json=illegal).status_code == 422
    dealer = copy.deepcopy(rec) | {"game_id": "dealer"}
    dealer["manos"][0]["dealer"] = 1 - rec["manos"][0]["dealer"]
    dealer["manos"][0]["steps"] = []
    assert client.post("/api/training/wins", json=dealer).status_code == 422
    short = copy.deepcopy(rec) | {"game_id": "short", "manos": rec["manos"][:-1]}
    assert client.post("/api/training/wins", json=short).status_code == 422
    scored = copy.deepcopy(rec) | {"game_id": "scored", "score": [30, 29]}
    assert client.post("/api/training/wins", json=scored).status_code == 422
    no_bot = copy.deepcopy(rec) | {"game_id": "nobot", "bot": None}
    assert client.post("/api/training/wins", json=no_bot).status_code == 422
    assert kept() == []


def test_a_partido_the_bot_wins_replays_too(client):
    game, token, bot = start(client)

    def sings(legal: list[int]) -> int:
        """Envido and truco when it can, else its first card: the replay covers them all."""
        return next((c for c in (40, 43) if c in legal), legal[0])

    end = play_out(client, game, token, bot, sings)
    rec = record(client, game, token)
    assert rec["winner"] == end["result"]["winner"]
    if rec["winner"] == 1:
        assert client.post("/api/training/wins", json=rec).status_code == 422
    else:
        assert client.post("/api/training/wins", json=rec).status_code == 200


def test_only_finished_strict_pica_pica_games_have_a_record(client):
    game, token, _ = start(client)
    assert client.get(f"/api/games/{game}/record", headers=h(token)).status_code == 400
    assert client.get(f"/api/games/{game}/record", headers=h("wrong")).status_code == 403
    points = {"target": 30, "chains": [{"chain": ["truco"], "quiero": 3}]}
    custom, token2, _ = start(client, scoring=points)
    assert client.get(f"/api/games/{custom}/record", headers=h(token2)).status_code == 403
    res = create_format(client, "pica_pica", [HUMAN, HUMAN], "interactive")
    other = res.json()["id"]
    t = client.post(f"/api/games/{other}/join", json={"seat": 0, "name": "Ana"}).json()["token"]
    assert client.get(f"/api/games/{other}/record", headers=h(t)).status_code == 403
