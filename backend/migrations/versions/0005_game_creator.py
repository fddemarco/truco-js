"""Who created a game (a keyed hash of their address), for the limit of open games per
creator (app/games/registry.py). Games from before have none and never count.

Revision ID: 0005
Revises: 0004
Create Date: 2026-12-21
"""

from collections.abc import Sequence

import sqlalchemy as sa
import sqlmodel
from alembic import op

revision: str = "0005"
down_revision: str | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("gamerecord") as batch:
        batch.add_column(
            sa.Column("creator", sqlmodel.sql.sqltypes.AutoString(length=32), nullable=True)
        )
        batch.create_index(batch.f("ix_gamerecord_creator"), ["creator"], unique=False)


def downgrade() -> None:
    with op.batch_alter_table("gamerecord") as batch:
        batch.drop_index(batch.f("ix_gamerecord_creator"))
        batch.drop_column("creator")
