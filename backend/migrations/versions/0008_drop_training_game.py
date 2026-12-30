"""The 1 v 1 wins over the champion are no longer kept: drop their table, rows and all.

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


def upgrade() -> None:
    op.drop_table("training_game")  # and its indexes


def downgrade() -> None:
    """The table comes back empty: the dropped partidos aren't kept anywhere."""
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
