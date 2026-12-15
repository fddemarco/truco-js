"""Baseline: the schema as the app made it before Alembic.

Until then the app ran `create_all` on first use and added new columns in place, so the
production database has these tables and no alembic_version. This revision is idempotent: it
creates the tables a database lacks and adds the columns an older table lacks (nullable, or NOT
NULL with a constant default), and leaves everything else as it is. Upgrading such a database
adopts it with its rows; a new one gets the full schema.

The tables are frozen here, not read from app.models, so later model changes don't change
what this revision does.

Revision ID: 0001
Revises:
Create Date: 2026-12-15
"""

from collections.abc import Sequence

import sqlalchemy as sa
import sqlmodel
from alembic import op

revision: str = "0001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

meta = sa.MetaData()
AutoString = sqlmodel.sql.sqltypes.AutoString
UTCDateTime = sqlmodel.sql.sqltypes.UTCDateTime

sa.Table(
    "botconfig",
    meta,
    sa.Column("id", sa.Integer(), primary_key=True),
    sa.Column("name", AutoString(), nullable=False, index=True, unique=True),
    sa.Column("settings", sa.JSON(), nullable=True),
    sa.Column("character", AutoString(), nullable=True),
    sa.Column("marker", AutoString(), nullable=True),
    sa.Column("owner", AutoString(), nullable=True),
    sa.Column("created_at", UTCDateTime(), nullable=False),
)
sa.Table(
    "gamerecord",
    meta,
    sa.Column("id", AutoString(), primary_key=True),
    sa.Column("state", sa.LargeBinary(), nullable=False),
    sa.Column("revision", sa.Integer(), nullable=False, default=0),
    sa.Column("finished", sa.Boolean(), nullable=False, default=False),
    sa.Column("updated_at", UTCDateTime(), nullable=False, index=True),
)
sa.Table(
    "gamestep",
    meta,
    sa.Column("game_id", AutoString(), primary_key=True),
    sa.Column("index", sa.Integer(), primary_key=True),
    sa.Column("state", sa.LargeBinary(), nullable=False),
)
sa.Table(
    "ratehit",
    meta,
    sa.Column("id", sa.Integer(), primary_key=True),
    sa.Column("key", AutoString(), nullable=False, index=True),
    sa.Column("at", UTCDateTime(), nullable=False, index=True),
)
sa.Table(
    "win_rate",
    meta,
    sa.Column("id", sa.Integer(), primary_key=True),
    sa.Column(
        "format",
        sa.Enum("REGLAMENTO", "REDONDA", "PAREJAS", "PICA_PICA", name="format"),
        nullable=False,
    ),
    sa.Column("canto", sa.Enum("ENVIDO", "TRUCO", name="canto"), nullable=False),
    sa.Column("policy", AutoString(), nullable=True),
    sa.Column("tanto", sa.Integer(), nullable=True),
    sa.Column("ranks", AutoString(), nullable=True),
    sa.Column("strength", sa.Float(), nullable=False),
    sa.Column("by_seat", sa.JSON(), nullable=True),
    sa.Column("samples", sa.Float(), nullable=False),
    sa.Column("exact", sa.Boolean(), nullable=False),
)


def upgrade() -> None:
    bind = op.get_bind()
    existing = sa.inspect(bind)
    for table in meta.sorted_tables:
        if not existing.has_table(table.name):
            table.create(bind)
            continue
        have = {c["name"] for c in existing.get_columns(table.name)}
        for column in table.columns:
            if column.name in have:
                continue
            if not column.nullable and column.default is None:
                raise RuntimeError(
                    f"{table.name}.{column.name} is missing and can't be added in place"
                )
            op.add_column(
                table.name,
                sa.Column(
                    column.name,
                    column.type,
                    nullable=column.nullable,
                    server_default=None
                    if column.default is None
                    else sa.text(
                        sa.literal(column.default.arg, column.type)
                        .compile(dialect=bind.dialect, compile_kwargs={"literal_binds": True})
                        .string
                    ),
                ),
            )


def downgrade() -> None:
    bind = op.get_bind()
    meta.drop_all(bind)
