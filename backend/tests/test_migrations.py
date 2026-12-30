"""Alembic migrations (backend/migrations/): they build the models' schema, adopt a database made
before Alembic without losing rows, and go down and up again. Run on Postgres too with
TEST_DATABASE_URL (see conftest.py)."""

import sqlite3

import pytest
from alembic.autogenerate import compare_metadata
from alembic.runtime.migration import MigrationContext
from sqlalchemy import inspect, text
from sqlmodel import SQLModel
from structlog.testing import capture_logs

from app import (
    db,
    models,  # noqa: F401  (register tables)
)
from tests.conftest import TEST_DATABASE_URL


def _diff(engine):
    with engine.connect() as conn:
        context = MigrationContext.configure(conn, opts={"compare_type": True})
        return compare_metadata(context, SQLModel.metadata)


def test_the_migrations_build_the_schema_of_the_models(data_dir):
    # Fails when a model changed without a migration: run
    # `uv run alembic revision --autogenerate -m "..."` and review it.
    engine = db.get_engine()
    assert db.current_revision(engine) == db._head()
    assert _diff(engine) == []


def test_every_migration_goes_down_and_up_again(data_dir):
    engine = db.get_engine()
    from alembic import command

    with engine.begin() as conn:
        command.downgrade(db._alembic_config(conn), "base")
    assert set(inspect(engine).get_table_names()) <= {"alembic_version"}
    db.migrate(engine)
    assert _diff(engine) == []


def test_a_database_from_before_alembic_is_adopted_with_its_rows(tmp_path, monkeypatch):
    # What production had: tables from create_all, an older botconfig without the columns
    # added in place later, no win_rate and no alembic_version.
    path = tmp_path / "app.sqlite"
    with sqlite3.connect(path) as old:
        old.execute(
            "CREATE TABLE botconfig (id INTEGER PRIMARY KEY, name VARCHAR NOT NULL,"
            " settings JSON, created_at DATETIME NOT NULL)"
        )
        old.execute("CREATE UNIQUE INDEX ix_botconfig_name ON botconfig (name)")
        old.execute(
            "INSERT INTO botconfig (name, settings, created_at)"
            " VALUES ('Viejo', '{}', '2026-01-01 00:00:00')"
        )
        old.execute(
            "CREATE TABLE gamerecord (id VARCHAR PRIMARY KEY, state BLOB NOT NULL,"
            " finished BOOLEAN NOT NULL, updated_at DATETIME NOT NULL)"
        )
        old.execute("INSERT INTO gamerecord VALUES ('viejo', x'00', 1, '2026-01-01 00:00:00')")
    engine = db.make_engine(f"sqlite:///{path}")
    with capture_logs() as logs:
        db.migrate(engine)
    assert {"event": "db.migrated", "before": None, "after": db._head(), "log_level": "info"} in [
        {k: e[k] for k in ("event", "before", "after", "log_level") if k in e} for e in logs
    ]
    with engine.connect() as conn:
        assert conn.execute(text("SELECT id, revision FROM gamerecord")).all() == [("viejo", 0)]
    tables = set(inspect(engine).get_table_names())
    assert {"gamestep", "ratehit"} <= tables
    assert "botconfig" not in tables  # saved bots were dropped (0004)
    assert not {"training_game", "win_rate"} & tables  # and these (0008)
    db.migrate(engine)  # already at head: nothing to do
    assert db.current_revision(engine) == db._head()


@pytest.mark.skipif(not TEST_DATABASE_URL, reason="Postgres only (TEST_DATABASE_URL)")
def test_production_s_older_format_enum_gets_every_format(data_dir):
    # Production's enum was made before `parejas` and adopted as it was (0001): 0006 failed there
    # with `"PAREJAS" is not an existing enum label`, and with it the production build.
    from alembic import command

    engine = db.get_engine()
    with engine.begin() as conn:
        command.downgrade(db._alembic_config(conn), "0005")
        conn.execute(text("ALTER TABLE win_rate ALTER COLUMN format TYPE varchar"))
        conn.execute(text("DROP TYPE format"))
        conn.execute(text("CREATE TYPE format AS ENUM ('REGLAMENTO', 'REDONDA', 'PICA_PICA')"))
        conn.execute(
            text("ALTER TABLE win_rate ALTER COLUMN format TYPE format USING format::format")
        )
    db.migrate(engine, "0007")  # the last one with the table
    with engine.connect() as conn:
        labels = conn.execute(text("SELECT unnest(enum_range(NULL::format))::text")).scalars().all()
    assert labels == ["REGLAMENTO", "REDONDA", "PAREJAS", "PAREJAS_PICA_PICA", "PICA_PICA"]
    db.migrate(engine)
    assert _diff(engine) == []


def test_postgres_never_migrates_on_first_use_and_says_when_behind(monkeypatch):
    engine = db.make_engine("sqlite://")
    monkeypatch.setattr(db, "make_engine", lambda url=None: engine)
    monkeypatch.setattr(engine.dialect, "name", "postgresql")
    db.get_engine.cache_clear()
    try:
        with capture_logs() as logs:
            db.get_engine()
    finally:
        db.get_engine.cache_clear()
    assert inspect(engine).get_table_names() == []
    assert [e["event"] for e in logs] == ["db.schema_behind"]


@pytest.mark.parametrize("args", [["current"], ["migrate"]])
def test_the_cli_reports_the_revision(data_dir, capsys, args):
    db.main(args)
    out = capsys.readouterr().out
    assert db._head() in out or out.strip() == "None"
