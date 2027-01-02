"""Which tests CI runs for a change (tools/affected.py), on a small app with two games."""

import subprocess
from pathlib import Path

import pytest
from tools.affected import ALL, NONE, ROOT, affected_backend, affected_frontend, changes

BACKEND = {
    "app/__init__.py": "",
    "app/main.py": "from app.routers import health\nfrom app.games.catalogue import GAMES",
    "app/cards.py": "",
    "app/ludo/__init__.py": "",
    "app/ludo/board.py": "from app import cards",
    "app/ludo/words/es.txt": "",
    "app/poker/__init__.py": "",
    "app/poker/hands.py": "",
    "app/games/__init__.py": "",
    "app/games/catalogue.py": "from app.games.entry import GameEntry",
    "app/games/entry.py": (
        "from typing import TYPE_CHECKING\nif TYPE_CHECKING:\n    from app.poker import hands"
    ),
    "app/games/ludo/__init__.py": "",
    "app/games/ludo/entry.py": "from ...ludo.board import x",
    "app/games/poker/__init__.py": "",
    "app/games/poker/entry.py": "from app.poker.hands import x",
    "app/routers/__init__.py": "",
    "app/routers/health.py": "",
    "app/routers/ludo.py": "from app.games.ludo import entry",
    "app/routers/poker.py": "from app.games.poker import entry",
    "tests/__init__.py": "",
    "tests/conftest.py": (
        "import pytest\n@pytest.fixture\ndef client():\n    from app.main import app"
    ),
    "tests/ludo/__init__.py": "",
    "tests/ludo/test_board.py": "from app.ludo import board",
    "tests/ludo/test_shared.py": 'FILE = "frontend/src/lib/ludo/cases.json"',
    "tests/test_ludo_api.py": "def test_it(client): ...",
    "tests/test_poker_api.py": "def test_it(client): ...",
    "tests/test_every_game.py": "from app.games.catalogue import GAMES",
    "tests/test_docs.py": 'DOCS = ROOT.glob("*.md")',
    "tests/test_worker.py": "import subprocess",
}
FRONTEND = {
    "package.json": "{}",
    "src/test-setup.ts": "",
    "src/lib/games.ts": 'byGame(import.meta.glob<Entry<any>>("./*/entry.ts", { eager: true }))',
    "src/lib/ludo/entry.ts": "",
    "src/lib/ludo/Table.svelte": 'import es from "./rules/es.md?raw";',
    "src/lib/ludo/rules/es.md": "",
    "src/lib/ludo/board.ts": "",
    "src/lib/look.test.ts": 'import { readFileSync } from "node:fs";',
}
# These run whatever the change is, and so does the frontend's test that reads the disk.
ALWAYS = ["tests/test_docs.py"]
IN_BACKEND = [*ALWAYS, "tests/test_worker.py"]
DISK = "src/lib/look.test.ts"


@pytest.fixture
def repo(tmp_path) -> Path:
    for side, files in (("backend", BACKEND), ("frontend", FRONTEND)):
        for name, text in files.items():
            path = tmp_path / side / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text)
    return tmp_path


@pytest.mark.parametrize(
    ("changed", "tests"),
    [
        # A game: its own tests and those of every game, not another game's.
        (
            "backend/app/ludo/board.py",
            ["tests/ludo/test_board.py", "tests/test_every_game.py", "tests/test_ludo_api.py"],
        ),
        # Only the type checker reads poker from the entry that every game shares.
        ("backend/app/poker/hands.py", ["tests/test_every_game.py", "tests/test_poker_api.py"]),
        # What is under a game reaches the game's.
        (
            "backend/app/cards.py",
            ["tests/ludo/test_board.py", "tests/test_every_game.py", "tests/test_ludo_api.py"],
        ),
        # A file that isn't Python is its package's.
        (
            "backend/app/ludo/words/es.txt",
            ["tests/ludo/test_board.py", "tests/test_every_game.py", "tests/test_ludo_api.py"],
        ),
        ("backend/app/main.py", ["tests/test_ludo_api.py", "tests/test_poker_api.py"]),
        ("backend/tests/ludo/test_board.py", ["tests/ludo/test_board.py"]),
    ],
)
def test_the_backends_tests_that_reach_a_change(repo, changed, tests):
    assert affected_backend(repo, [changed], []) == sorted([*IN_BACKEND, *tests])


def test_a_file_out_of_the_backend_runs_the_tests_that_name_it(repo):
    shared = "frontend/src/lib/ludo/cases.json"
    assert affected_backend(repo, [shared], []) == sorted([*ALWAYS, "tests/ludo/test_shared.py"])
    assert affected_backend(repo, ["docs/api.md"], []) == ALWAYS


@pytest.mark.parametrize(
    "file",
    [
        "backend/uv.lock",
        "backend/migrations/versions/0009_x.py",
        "backend/tests/conftest.py",
        ".github/workflows/ci.yml",
        "tools/affected.py",
    ],
)
def test_what_every_backend_test_needs_runs_them_all(repo, file):
    assert affected_backend(repo, [file], []) == ALL


def test_a_deleted_module_runs_them_all_and_a_deleted_test_doesnt(repo):
    assert affected_backend(repo, [], ["backend/app/ludo/gone.py"]) == ALL
    assert affected_backend(repo, [], ["backend/tests/ludo/test_gone.py"]) == IN_BACKEND


def test_the_frontend_hands_vitest_what_changed_and_the_tests_that_read_the_disk(repo):
    board = "frontend/src/lib/ludo/board.ts"
    assert affected_frontend(repo, [board], []) == [DISK, "src/lib/ludo/board.ts"]


def test_a_module_that_globs_changes_with_the_files_it_finds(repo):
    gone = affected_frontend(repo, [], ["frontend/src/lib/poker/entry.ts"])
    assert gone == ["src/lib/games.ts", DISK]


def test_a_file_imported_as_text_changes_its_importer(repo):
    rules = affected_frontend(repo, ["frontend/src/lib/ludo/rules/es.md"], [])
    assert rules == [DISK, "src/lib/ludo/Table.svelte", "src/lib/ludo/rules/es.md"]


@pytest.mark.parametrize(
    "file",
    ["frontend/package.json", "frontend/pnpm-lock.yaml", "frontend/src/test-setup.ts"],
)
def test_the_frontends_configuration_runs_them_all(repo, file):
    assert affected_frontend(repo, [file], []) == ALL


def test_the_frontend_is_skipped_when_nothing_it_is_made_of_changed(repo):
    assert affected_frontend(repo, ["docs/api.md", "backend/tests/test_docs.py"], []) == NONE
    # Its API types and its offline games come from the backend: it is checked and built again.
    assert affected_frontend(repo, ["backend/app/ludo/board.py"], []) == [DISK]


def test_a_renamed_file_is_a_deleted_one_and_a_new_one(tmp_path):
    def git(*args: str) -> None:
        who = ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false"]
        subprocess.run(["git", *who, *args], cwd=tmp_path, check=True, capture_output=True)  # noqa: S603, S607

    git("init")
    (tmp_path / "signals [id].ts").write_text("x")
    git("add", ".")
    git("commit", "-m", "one")
    git("mv", "signals [id].ts", "new.ts")
    git("commit", "-m", "two")
    assert changes(tmp_path, "HEAD^1") == (["new.ts"], ["signals [id].ts"])


def test_the_apps_games_are_told_apart():
    """On the real app: if something shared starts to import a game, or a game another, every
    change runs far more than it needs."""
    picked = affected_backend(ROOT, ["backend/app/games/ludo/session.py"], [])
    assert "tests/ludo/test_session.py" in picked and "tests/test_ludo_api.py" in picked
    assert "tests/test_rooms_every_game.py" in picked
    assert "tests/test_checkers_api.py" not in picked and "tests/test_games_api.py" not in picked
