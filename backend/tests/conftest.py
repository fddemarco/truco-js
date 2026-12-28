import os
import shutil

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlmodel import SQLModel, create_engine

from app import db
from app.config import get_settings
from app.games import local, registry
from app.observability import configure_logging
from tests.table_api import Api, Browser

# Run the suite against Postgres too: TEST_DATABASE_URL=postgresql://... uv run pytest
# (its tables are dropped before every test). Unset: a fresh SQLite file per test.
TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL")


def pytest_xdist_auto_num_workers() -> int | None:
    """`-n auto`: one worker on Postgres, whose tables every test drops; else one per core."""
    return 1 if TEST_DATABASE_URL else None


@pytest.fixture(scope="session")
def migrated(tmp_path_factory):
    """An empty SQLite database at the last migration: each test starts from a copy."""
    path = tmp_path_factory.mktemp("migrated") / "app.sqlite"
    engine = create_engine(f"sqlite:///{path}")
    db.migrate(engine)
    engine.dispose()
    return path


@pytest.fixture
def data_dir(tmp_path, monkeypatch, migrated):
    """A temporary DATA_DIR (SQLite and logs), or a clean TEST_DATABASE_URL."""
    monkeypatch.setenv("DATA_DIR", str(tmp_path))
    if TEST_DATABASE_URL:
        monkeypatch.setenv("DATABASE_URL", TEST_DATABASE_URL)
        monkeypatch.setenv("STATE_KEY", "test-state-key-" + "x" * 32)
    else:
        monkeypatch.setenv("DATABASE_URL", "")  # also hides one in ../.env
        monkeypatch.setenv("STATE_KEY", "")  # a key file in the tmp DATA_DIR
        shutil.copy(migrated, tmp_path)
    monkeypatch.setenv("TRUST_PROXY", "false")
    # Every test client is one address: the open-games limit is off unless a test turns it on.
    monkeypatch.setattr(registry, "MAX_GAMES_PER_CREATOR", 10**6)
    get_settings.cache_clear()
    db.get_engine.cache_clear()
    if TEST_DATABASE_URL:
        engine = db.make_engine()
        SQLModel.metadata.drop_all(engine)
        with engine.begin() as conn:
            conn.execute(text("DROP TABLE IF EXISTS alembic_version"))
        db.migrate(engine)
        engine.dispose()
    yield tmp_path
    if db.get_engine.cache_info().currsize:
        db.get_engine().dispose()  # its pooled connections, so the next test can drop tables
    get_settings.cache_clear()
    db.get_engine.cache_clear()


@pytest.fixture
def client(data_dir):
    from app.main import app  # one for every test: it keeps nothing between requests

    configure_logging(get_settings())  # to this test's DATA_DIR
    with TestClient(app) as c:
        yield c


@pytest.fixture(params=["server", "offline"])
def api(request, client, monkeypatch) -> Api:
    if request.param == "server":
        return Api(client=client)
    monkeypatch.setattr(local, "now_ms", lambda: 10**15)
    return Api(browser=Browser())
