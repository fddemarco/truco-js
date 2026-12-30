"""The database: SQLite locally (DATA_DIR/app.sqlite), Postgres when DATABASE_URL is set (on
Vercel). Running games, accounts, request counts and the analytics tables (see app/models.py).

The schema is versioned with Alembic (backend/migrations/). `migrate` brings a database to the
latest revision: every production build on Vercel runs it (`python -m app.db migrate`, from
vercel-build.sh), and the local SQLite is migrated the first time the engine is used, so `make dev`
and the tests need no step. On Postgres the app never changes the schema itself: a deployment
whose code is ahead of its database logs `db.schema_behind`. Not in the app lifespan:
serverless runtimes don't reliably run it.
"""

import sys
from collections.abc import Iterator
from functools import lru_cache

import structlog
from sqlalchemy import Connection, Engine
from sqlmodel import Session, create_engine

from app.config import BACKEND_DIR, get_settings

log = structlog.get_logger("app")

MIGRATIONS_DIR = BACKEND_DIR / "migrations"

# Postgres connections an instance keeps open between requests, and how many more it may open
# at once (closed when returned).
POOL_SIZE = 2
POOL_OVERFLOW = 8
POOL_RECYCLE_S = 300


def make_engine(url: str | None = None) -> Engine:
    """An engine on `url`, or on the app's database. Doesn't touch the schema."""
    settings = get_settings()
    url = url or settings.db_url
    if url.startswith("sqlite"):
        settings.data_dir.mkdir(parents=True, exist_ok=True)
        return create_engine(url, connect_args={"check_same_thread": False})
    # Serverless, but a warm instance serves many requests (a table polls every 2 s): keep
    # a few connections open between them. A new one costs TCP, TLS and the password exchange,
    # about 7 round trips to the database, most of a poll's 11 (a pooled one: 4, plus the
    # ping). The ping finds a connection that died while the instance slept and opens another;
    # one older than POOL_RECYCLE_S is replaced anyway. The provider's pooler (Neon's PgBouncer,
    # transaction mode) hands each transaction any server connection, so psycopg must not
    # prepare statements on one (prepare_threshold=None).
    return create_engine(
        url,
        pool_size=POOL_SIZE,
        max_overflow=POOL_OVERFLOW,
        pool_recycle=POOL_RECYCLE_S,
        pool_pre_ping=True,
        connect_args={"prepare_threshold": None},
    )


@lru_cache
def get_engine() -> Engine:
    engine = make_engine()
    if engine.dialect.name == "sqlite":
        migrate(engine)
    else:
        check_schema(engine)
    return engine


def _alembic_config(connection: Connection):
    from alembic.config import Config

    config = Config(BACKEND_DIR / "alembic.ini")
    config.set_main_option("script_location", str(MIGRATIONS_DIR))
    config.attributes["connection"] = connection
    return config


def _head() -> str:
    from alembic.config import Config
    from alembic.script import ScriptDirectory

    config = Config()
    config.set_main_option("script_location", str(MIGRATIONS_DIR))
    head = ScriptDirectory.from_config(config).get_current_head()
    if head is None:
        raise RuntimeError(f"no migrations in {MIGRATIONS_DIR}")
    return head


def current_revision(engine: Engine) -> str | None:
    from alembic.runtime.migration import MigrationContext

    with engine.connect() as conn:
        return MigrationContext.configure(conn).get_current_revision()


def migrate(engine: Engine, revision: str = "head") -> None:
    """Upgrade the database to `revision`. A database made before Alembic (the app's tables, no
    alembic_version) is adopted by the baseline revision, which keeps its tables and rows."""
    from alembic import command

    with engine.begin() as conn:
        before = _revision(conn)
        command.upgrade(_alembic_config(conn), revision)
        after = _revision(conn)
    if after != before:
        log.info("db.migrated", before=before, after=after)


def _revision(conn: Connection) -> str | None:
    from alembic.runtime.migration import MigrationContext

    return MigrationContext.configure(conn).get_current_revision()


def check_schema(engine: Engine) -> None:
    """Log when the database isn't at this code's head revision (it was never migrated, or a
    preview runs a branch with new migrations against the shared database)."""
    try:
        current, head = current_revision(engine), _head()
    except Exception:
        log.exception("db.schema_check_failed")
        return
    if current != head:
        log.warning("db.schema_behind", current=current, head=head)


def get_session() -> Iterator[Session]:
    with Session(get_engine()) as session:
        yield session


def main(argv: list[str]) -> None:
    """`python -m app.db migrate [revision]`: upgrade DATABASE_URL (or the local SQLite). Vercel's
    production build runs it (vercel-build.sh). `python -m app.db current`: its revision."""
    command, *args = argv or ["migrate"]
    engine = make_engine()
    if command == "migrate":
        migrate(engine, *args)
        print(f"Database at revision {current_revision(engine)}")
    elif command == "current":
        print(current_revision(engine))
    else:
        raise SystemExit("usage: python -m app.db migrate [revision] | current")


if __name__ == "__main__":
    main(sys.argv[1:])
