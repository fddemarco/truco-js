"""Training material: strict pica-pica partidos players won against a client-side bot
(`POST /api/training/wins`), one row per game, each mano in the sim's codes as JSON.

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-21
"""

from collections.abc import Sequence

import sqlalchemy as sa
import sqlmodel
from alembic import op

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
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
    with op.batch_alter_table("training_game", schema=None) as batch_op:
        batch_op.create_index(batch_op.f("ix_training_game_bot"), ["bot"], unique=False)
        batch_op.create_index(
            batch_op.f("ix_training_game_created_at"), ["created_at"], unique=False
        )
        batch_op.create_index(batch_op.f("ix_training_game_game_id"), ["game_id"], unique=True)


def downgrade() -> None:
    with op.batch_alter_table("training_game", schema=None) as batch_op:
        batch_op.drop_index(batch_op.f("ix_training_game_game_id"))
        batch_op.drop_index(batch_op.f("ix_training_game_created_at"))
        batch_op.drop_index(batch_op.f("ix_training_game_bot"))
    op.drop_table("training_game")
