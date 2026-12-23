"""The browser's stand-in for pydantic (`browser/pydantic.py`) answers as pydantic does
(docs/adr/2026-12-23-the-games-are-in-the-snapshot.md): every game is played with each, in a
process of its own and with the same luck (`browser_run.py`)."""

import json
import os
import subprocess
import sys
from pathlib import Path

import pytest

BACKEND = Path(__file__).parents[1]


@pytest.fixture(scope="module")
def both(tmp_path_factory):
    out = tmp_path_factory.mktemp("browser")
    # A fixed hash seed: some bots go over sets, and would choose otherwise on each run.
    env = {**os.environ, "PYTHONHASHSEED": "0"}
    runs = {
        which: subprocess.Popen(  # noqa: S603
            [sys.executable, str(BACKEND / "tests/browser_run.py"), which, str(out / which)],
            env=env,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.PIPE,
            text=True,
        )
        for which in ("real", "browser")
    }
    for which, run in runs.items():
        _, err = run.communicate()
        assert run.returncode == 0, f"{which}: {err[-3000:]}"
    return [json.loads((out / which).read_text()) for which in runs]


def test_every_game_plays_the_same(both):
    real, browser = both
    assert not [g for g, n in real["played"].items() if n < 3], real["played"]
    for a, b in zip(real["answers"], browser["answers"], strict=True):
        assert a == b


def test_altered_requests_get_the_same_answer(both):
    real, browser = both
    verdicts = {said.startswith('[{"type"') for *_, said in real["checked"]}
    assert verdicts == {True, False}  # some are refused and some aren't
    for a, b in zip(real["checked"], browser["checked"], strict=True):
        assert a == b


def test_a_game_saved_with_one_opens_with_the_other(both):
    real, browser = both
    script = """
import json, sys
which, *saves = json.load(sys.stdin)
sys.path.insert(0, ".")
if which == "browser":
    sys.path.insert(0, "browser")
from app.games.local import LocalTables
for game, data, version in saves:
    tables = LocalTables()
    assert tables.restore(game, data), game
    view = json.loads(tables.request("GET", f"/api/games/{game}"))["body"]
    assert view["version"] >= version, game
"""
    for which, saves in (("browser", real["saves"]), ("real", browser["saves"])):
        done = subprocess.run(  # noqa: S603
            [sys.executable, "-c", script],
            input=json.dumps([which, *saves]),
            cwd=BACKEND,
            capture_output=True,
            text=True,
        )
        assert done.returncode == 0, f"{which}: {done.stderr[-3000:]}"
