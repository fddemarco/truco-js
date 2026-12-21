"""Who created a game (a keyed hash of their address), for the limit of open games per
creator, and until when its seats may fill before it is dropped (app/games/registry.py).
Games from before have neither: they never count and never expire in the lobby.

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
        batch.add_column(
            sa.Column("lobby_until", sqlmodel.sql.sqltypes.UTCDateTime(), nullable=True)
        )
        batch.create_index(batch.f("ix_gamerecord_lobby_until"), ["lobby_until"], unique=False)


def downgrade() -> None:
    with op.batch_alter_table("gamerecord") as batch:
        batch.drop_index(batch.f("ix_gamerecord_lobby_until"))
        batch.drop_column("lobby_until")
        batch.drop_index(batch.f("ix_gamerecord_creator"))
        batch.drop_column("creator")
