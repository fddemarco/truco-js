"""Offline games (`app/games/local.py`): the game routes answered in the browser, the same
JSON as the API, with no database."""

import json
import re
import subprocess
import sys
from pathlib import Path

import pytest

from app.games import local
from app.games.local import LocalTables
from app.truco.replay import ManoRecord, replay_pica_pica
from tests.test_games_api import BOT, HUMAN, pick

CLIENT_BOT = {"kind": "client_bot", "client_bot": "rl-maniac2-mem"}


class Res:
    def __init__(self, raw: str) -> None:
        out = json.loads(raw)
        self.status_code = out["status"]
        self.body = out["body"]
        self.changed = out["changed"]
        self.text = raw

    def json(self):
        return self.body


class Browser:
    """Speaks to LocalTables the way the page's API client does."""

    def __init__(self, tables: LocalTables | None = None) -> None:
        self.tables = tables or LocalTables()

    def get(self, path, headers=None, params=None) -> Res:
        query = {k: str(v) for k, v in (params or {}).items()}
        return Res(self.tables.request("GET", path, query, headers))

    def post(self, path, headers=None, json_body=None) -> Res:
        body = json.dumps(json_body) if json_body is not None else None
        return Res(self.tables.request("POST", path, {}, headers, body))


def h(token):
    return {"X-Seat-Token": token} if token else {}


@pytest.fixture
def browser(monkeypatch) -> Browser:
    # The table's wait between manos is always over: every request deals when due.
    monkeypatch.setattr(local, "now_ms", lambda: 10**15)
    return Browser()


def create(browser, seats, fmt="reglamento", mode="strict", **extra) -> Res:
    return browser.post(
        "/api/games", json_body={"mode": mode, "format": fmt, "seats": seats, **extra}
    )


def start(browser, seats, fmt="reglamento", mode="strict") -> tuple[str, str]:
    res = create(browser, seats, fmt, mode)
    assert res.status_code == 201, res.text
    game = res.json()["id"]
    joined = browser.post(f"/api/games/{game}/join", json_body={"seat": 0, "name": "Ana"})
    assert joined.status_code == 200, joined.text
    return game, joined.json()["token"]


def play_until_the_end(browser, game, token) -> dict:
    v = browser.get(f"/api/games/{game}", h(token)).json()
    for _ in range(3000):
        if v["result"]:
            return v
        if v["to_act"] != v["me"]:
            v = browser.get(f"/api/games/{game}", h(token)).json()
            continue
        res = browser.post(f"/api/games/{game}/act", h(token), {"action": pick(v["actions"])})
        assert res.status_code == 200, res.text
        v = res.json()
    raise AssertionError("the partido didn't end")


@pytest.mark.parametrize(
    ("fmt", "players", "mode"),
    [
        ("reglamento", 6, "strict"),
        ("pica_pica", 2, "strict"),
        ("parejas", 4, "interactive"),
    ],
)
def test_a_partido_against_bots_plays_to_the_end_offline(browser, fmt, players, mode):
    game, token = start(browser, [HUMAN] + [BOT] * (players - 1), fmt, mode)
    assert game.startswith(local.PREFIX)
    end = play_until_the_end(browser, game, token)
    assert max(end["score"]) == 30
    assert end["result"]["winner"] in (0, 1)
    assert end["stats"] is not None  # the end screen's fun facts
    assert len(end["player_stats"]) == players  # and each player's own


def test_the_setup_page_gets_presets_and_scoring_offline(browser, client):
    for path in ("/api/bots/presets", "/api/games/scoring"):
        offline = browser.get(path)
        assert offline.status_code == 200
        assert offline.json() == client.get(path).json()


def test_errors_answer_like_the_api(browser):
    assert create(browser, [HUMAN, BOT, BOT], "pica_pica").status_code == 422
    assert browser.get("/api/games/local.nope").status_code == 404
    game, token = start(browser, [HUMAN, BOT], "pica_pica")
    assert browser.get(f"/api/games/{game}", h("wrong")).status_code == 403
    no_token = browser.post(f"/api/games/{game}/act", {}, {"action": {"kind": "quiero"}})
    assert no_token.status_code == 422
    v = browser.get(f"/api/games/{game}", h(token)).json()
    legal = {a["kind"] for a in v["actions"]}
    illegal = "quiero" if "quiero" not in legal else "vale_cuatro"
    res = browser.post(f"/api/games/{game}/act", h(token), {"action": {"kind": illegal}})
    assert res.status_code == 400


def test_client_bots_play_through_the_bot_routes(browser):
    res = create(browser, [HUMAN, CLIENT_BOT], "pica_pica")
    game, bot = res.json()["id"], res.json()["bot_tokens"]["1"]
    token = browser.post(f"/api/games/{game}/join", json_body={"seat": 0}).json()["token"]
    assert browser.get(f"/api/games/{game}/bot", h(token)).status_code == 403
    for _ in range(3000):
        v = browser.get(f"/api/games/{game}", h(token)).json()
        if v["result"]:
            break
        if v["to_act"] == 1:
            state = browser.get(f"/api/games/{game}/bot", h(bot)).json()
            assert state["seat"] == 1 and len(state["hand"]) == 3
            moved = browser.post(f"/api/games/{game}/bot", h(bot), {"action": state["legal"][0]})
            assert moved.status_code == 200, moved.text
        elif v["to_act"] == 0:
            browser.post(f"/api/games/{game}/act", h(token), {"action": pick(v["actions"])})
    assert v["result"]


def test_a_game_survives_a_reload(browser):
    game, token = start(browser, [HUMAN, BOT], "pica_pica")
    v = browser.get(f"/api/games/{game}", h(token)).json()
    moved = browser.post(f"/api/games/{game}/act", h(token), {"action": pick(v["actions"])})
    assert moved.changed == game  # the page saves the game after each change
    saved = browser.tables.dump(game)

    reloaded = Browser()
    assert reloaded.tables.restore(game, saved)
    again = reloaded.get(f"/api/games/{game}", h(token)).json()
    assert again["version"] == moved.json()["version"]
    assert again["my_cards"] == moved.json()["my_cards"]
    assert play_until_the_end(reloaded, game, token)["result"]


def test_a_saved_game_that_no_longer_loads_is_dropped():
    tables = LocalTables()
    assert not tables.restore("local.x", "bm90IGEgcGlja2xl")
    assert "local.x" not in tables.games


def test_polls_change_nothing_and_old_steps_go(browser):
    game, token = start(browser, [HUMAN, BOT], "pica_pica")
    first = browser.get(f"/api/games/{game}", h(token))
    assert browser.get(f"/api/games/{game}", h(token)).changed is None
    play_until_the_end(browser, game, token)
    g = browser.tables.games[game]
    assert first.json()["version"] < g.version
    assert min(s.index for s in g.steps) >= g.previous_deal_step - 1


def test_the_browser_imports_no_web_or_database_code():
    """Pyodide gets only the engine, the game session and pydantic (structlog is stubbed in
    the worker): app/games/local.py must load without FastAPI, SQLModel or SQLAlchemy."""
    script = """
import sys, types
class Block:
    def find_spec(self, name, path=None, target=None):
        if name.split(".")[0] in ("fastapi", "sqlmodel", "sqlalchemy", "starlette", "structlog"):
            raise ImportError(name)
sys.meta_path.insert(0, Block())
stub = types.ModuleType("structlog")
stub.get_logger = lambda *a, **k: types.SimpleNamespace(**{
    n: (lambda *a, **k: None) for n in ("debug", "info", "warning", "error", "exception")})
sys.modules["structlog"] = stub
import app.games.local
from app.games.catalogue import GAMES
list(GAMES.values())
"""
    done = subprocess.run([sys.executable, "-c", script], capture_output=True, text=True)  # noqa: S603
    assert done.returncode == 0, done.stderr


def test_the_browser_loads_only_the_games_it_plays():
    """Each game's code is imported by its first request."""
    script = """
import json, sys
from app.games.catalogue import GAMES
from app.games.local import LocalTables

def loaded():
    return sorted(g for g in GAMES if f"app.games.{g}.entry" in sys.modules)

def create(game):
    seats = [{"kind": "human"}, {"kind": "bot"}]
    return json.loads(tables.request("POST", f"/api/{game}", body=json.dumps({"seats": seats})))

tables = LocalTables()
steps = [loaded()]
made = create("domino")
steps.append(loaded())
saved = tables.dump(made["body"]["id"])
create("naval")
steps.append(loaded())
assert json.loads(tables.request("POST", "/api/nada"))["status"] == 404
print(json.dumps([made["status"], steps, made["body"]["id"], saved]))
"""
    status, steps, game_id, saved = _run(script)
    assert status == 201
    assert steps == [[], ["domino"], ["domino", "naval"]]
    # A page that opens on a saved game has loaded none: its pickle brings the game's code.
    again = """
import json, sys
from app.games.local import LocalTables
tables = LocalTables()
game, data = sys.argv[1:]
ok = tables.restore(game, data)
view = json.loads(tables.request("GET", f"/api/games/{game}"))
print(json.dumps([ok, view["status"], view["body"]["game"]]))
"""
    assert _run(again, game_id, saved) == [True, 200, "domino"]


def _run(script: str, *args: str):
    done = subprocess.run([sys.executable, "-c", script, *args], capture_output=True, text=True)  # noqa: S603
    assert done.returncode == 0, done.stderr
    return json.loads(done.stdout.splitlines()[-1])


def test_the_browser_gets_every_module_the_offline_table_imports():
    """The worker bundles the backend sources its globs match (frontend/src/lib/local/worker.ts):
    every app module app/games/local.py imports must be one of them. A `!` leaves files out."""
    root = Path(__file__).parents[1]
    worker = (root.parent / "frontend/src/lib/local/worker.ts").read_text()
    globs = re.findall(r'"(!?)\.\./\.\./\.\./\.\./backend/(app[^"]*\.py|app/\w+/\*\*)"', worker)
    found = {"": set[Path](), "!": set[Path]()}
    for sign, pattern in globs:
        found[sign] |= set(
            root.glob(pattern.removesuffix("**") + "**/*.py" * pattern.endswith("**"))
        )
    bundled = found[""] - found["!"]
    script = """
import sys, app.games.local
from app.games.catalogue import GAMES
list(GAMES.values())
print("\\n".join(sorted(m.__file__ for n, m in sys.modules.items() if n.startswith("app."))))
"""
    done = subprocess.run([sys.executable, "-c", script], capture_output=True, text=True)  # noqa: S603
    assert done.returncode == 0, done.stderr
    imported = {Path(f).resolve() for f in done.stdout.split()}
    assert imported <= bundled, imported - bundled
    assert not any("routers" in p.parts for p in bundled)


def test_a_finished_offline_partido_gives_its_record(browser):
    game, token = start(browser, [HUMAN, BOT], "pica_pica")
    assert browser.get(f"/api/games/{game}/record", h(token)).status_code == 400  # still running
    end = play_until_the_end(browser, game, token)
    res = browser.get(f"/api/games/{game}/record", h(token))
    assert res.status_code == 200, res.text
    rec = res.json()
    assert rec["game_id"] == game and rec["seat"] == 0 and rec["bot"] is None
    assert rec["score"] == end["score"] and rec["winner"] == end["result"]["winner"]
    result = replay_pica_pica(
        rec["target"], [ManoRecord(m["dealer"], m["cards"], m["steps"]) for m in rec["manos"]]
    )
    assert list(result.score) == rec["score"]
