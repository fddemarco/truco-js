"""Every game registers itself with files of its own (docs/adding-a-game.md)."""

import json
import subprocess
import sys
from pathlib import Path

import pytest

from app.games.catalogue import GAMES
from app.games.local import _entry

BACKEND = Path(__file__).resolve().parents[1]
OTHERS = [game for game in GAMES if game != "truco"]


def test_the_catalogue_has_every_package_with_an_entry() -> None:
    tables = {p.parent.name for p in (BACKEND / "app" / "games").glob("*/session.py")}
    assert tables | {"truco"} == GAMES.keys()


@pytest.mark.parametrize("game", GAMES)
def test_an_entry_names_its_game_everywhere(game: str) -> None:
    entry = GAMES[game]
    assert entry.id == game
    assert entry.options().game == game  # and every option has a default
    assert entry.session.game == game
    assert _entry(entry.path) is entry  # where the offline tables look for it
    assert entry.create.model_fields["game"].default == game


@pytest.mark.parametrize("game", OTHERS)
def test_a_game_has_its_own_files(game: str) -> None:
    for file in (f"app/{game}", f"app/routers/{game}.py", f"tests/{game}/sample.py"):
        assert (BACKEND / file).exists(), f"{file} is missing"


def test_the_api_has_the_routes_of_every_game_and_says_what_they_are(client) -> None:
    api = client.get("/api/openapi.json").json()  # over a second: once for all the games
    tags = {t["name"]: t["description"] for t in api["tags"]}
    for game in OTHERS:
        assert {f"/api/{game}", f"/api/{game}/{{game_id}}/play"} <= api["paths"].keys()
        assert tags[game].startswith(GAMES[game].about)


def test_a_new_game_needs_only_its_files(tmp_path) -> None:
    """A copy of dominó under another name, with no other file touched, is in the API, the rooms
    and the offline tables."""
    app = tmp_path / "app"
    whole = BACKEND / "app"
    for source in [*whole.rglob("*.py"), *whole.rglob("*.json")]:
        target = app / source.relative_to(BACKEND / "app")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(source.read_bytes())
    for part in ("domino/*.py", "games/domino/*.py", "routers/domino.py"):
        for source in app.glob(part):
            target = Path(str(source).replace("domino", "ficticio"))
            target.parent.mkdir(exist_ok=True)
            code = source.read_text(encoding="utf-8")
            target.write_text(
                code.replace("domino", "ficticio").replace("Domino", "Ficticio"), encoding="utf-8"
            )
    check = """
import json
from app.games.local import LocalTables
from app.games.room_schemas import RoomCreate
from app.openapi import TAGS
from app.main import app

room = RoomCreate.model_validate({"options": {"game": "ficticio", "format": "parejas"}})
seats = [{"kind": "human"}, {"kind": "bot"}]
made = json.loads(LocalTables().request("POST", "/api/ficticio", body=json.dumps({"seats": seats})))
paths = app.openapi()["paths"]
print(json.dumps([room.options.game, made["status"], "/api/ficticio/{game_id}/play" in paths]))
"""
    env = {"PATH": "", "DATA_DIR": str(tmp_path / "data"), "LOG_FILE": "false", "PYTHONPATH": "."}
    run = subprocess.run(  # noqa: S603
        [sys.executable, "-c", check], cwd=tmp_path, env=env, capture_output=True, text=True
    )
    assert run.returncode == 0, run.stderr
    assert json.loads(run.stdout.splitlines()[-1]) == ["ficticio", 201, True]
