"""The game each stored game plays, now that the app hosts more than truco.

Every game stored before it is truco, so the column's default fills them in. Code from before
this revision never reads the column, and its inserts get the default.

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-18
"""

from collections.abc import Sequence

import sqlalchemy as sa
import sqlmodel
from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("gamerecord", schema=None) as batch_op:
        batch_op.add_column(
            sa.Column(
                "game",
                sqlmodel.sql.sqltypes.AutoString(),
                server_default="truco",
                nullable=False,
            )
        )


def downgrade() -> None:
    with op.batch_alter_table("gamerecord", schema=None) as batch_op:
        batch_op.drop_column("game")
