"""Alembic environment: the app's SQLModel tables are the target.

app.db.migrate hands over its own connection (config.attributes["connection"]); the CLI
(`uv run alembic ...`) connects to the app's database from its settings. SQLite runs in
batch mode, since it can't ALTER most things in place.
"""

from alembic import context
from sqlalchemy import Connection
from sqlmodel import SQLModel

from app import models  # noqa: F401  (register tables)

target_metadata = SQLModel.metadata


def run(connection: Connection) -> None:
    context.configure(
        connection=connection,
        target_metadata=target_metadata,
        render_as_batch=connection.dialect.name == "sqlite",
        compare_type=True,
    )
    with context.begin_transaction():
        context.run_migrations()


def run_online() -> None:
    connection = context.config.attributes.get("connection")
    if connection is not None:
        run(connection)
        return
    from app.db import make_engine

    with make_engine().connect() as connection:
        run(connection)


if context.is_offline_mode():
    raise SystemExit("Offline (--sql) migrations aren't supported: run them against a database.")
run_online()
