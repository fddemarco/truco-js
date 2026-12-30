"""The 1 v 1 wins over the champion are no longer kept, and nothing read the hands' win rates: drop
both tables, rows and all.

Revision ID: 0008
Revises: 0007
Create Date: 2026-12-30
"""

from collections.abc import Sequence

import sqlalchemy as sa
import sqlmodel
from alembic import op

revision: str = "0008"
down_revision: str | None = "0007"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

FORMATS = ("REGLAMENTO", "REDONDA", "PAREJAS", "PAREJAS_PICA_PICA", "PICA_PICA")
FORMAT = sa.Enum(*FORMATS, name="format")
CANTO = sa.Enum("ENVIDO", "TRUCO", name="canto")


def upgrade() -> None:
    op.drop_table("training_game")  # and its indexes
    op.drop_table("win_rate")
    # On Postgres the enums are types of their own, and stay when their table goes.
    for enum in (FORMAT, CANTO):
        enum.drop(op.get_bind(), checkfirst=True)


def downgrade() -> None:
    """The tables come back empty: what they had isn't kept anywhere."""
    op.create_table(
        "training_game",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("game_id", sqlmodel.sql.sqltypes.AutoString(length=64), nullable=False),
        sa.Column("bot", sqlmodel.sql.sqltypes.AutoString(length=40), nullable=False),
        sa.Column("player", sqlmodel.sql.sqltypes.AutoString(length=40), nullable=False),
        sa.Column("seat", sa.Integer(), nullable=False),
        sa.Column("target", sa.Integer(), nullable=False),
        sa.Column("score", sa.JSON(), nullable=False),
        sa.Column("manos", sa.JSON(), nullable=False),
        sa.Column("created_at", sqlmodel.sql.sqltypes.UTCDateTime(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_training_game_bot"), "training_game", ["bot"], unique=False)
    op.create_index(
        op.f("ix_training_game_created_at"), "training_game", ["created_at"], unique=False
    )
    op.create_index(op.f("ix_training_game_game_id"), "training_game", ["game_id"], unique=True)
    op.create_table(
        "win_rate",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("format", FORMAT, nullable=False),
        sa.Column("canto", CANTO, nullable=False),
        sa.Column("policy", sqlmodel.sql.sqltypes.AutoString(), nullable=True),
        sa.Column("tanto", sa.Integer(), nullable=True),
        sa.Column("ranks", sqlmodel.sql.sqltypes.AutoString(), nullable=True),
        sa.Column("strength", sa.Float(), nullable=False),
        sa.Column("by_seat", sa.JSON(), nullable=True),
        sa.Column("samples", sa.Float(), nullable=False),
        sa.Column("exact", sa.Boolean(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
