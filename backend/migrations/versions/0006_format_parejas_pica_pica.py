"""The format `parejas_pica_pica` (two against two with pica-pica) among the values of
`win_rate.format`: a native enum on Postgres, a VARCHAR as long as the longest name on SQLite.

Production's enum is older than `parejas`: `create_all` made it with three values, and nothing
changed it since (0001 adopted the table as it was). So `PAREJAS` is added first where missing.

Revision ID: 0006
Revises: 0005
Create Date: 2026-12-22
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0006"
down_revision: str | None = "0005"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

BEFORE = sa.Enum("REGLAMENTO", "REDONDA", "PAREJAS", "PICA_PICA", name="format")
AFTER = sa.Enum("REGLAMENTO", "REDONDA", "PAREJAS", "PAREJAS_PICA_PICA", "PICA_PICA", name="format")


def upgrade() -> None:
    if op.get_bind().dialect.name == "postgresql":
        op.execute("ALTER TYPE format ADD VALUE IF NOT EXISTS 'PAREJAS' AFTER 'REDONDA'")
        op.execute("ALTER TYPE format ADD VALUE IF NOT EXISTS 'PAREJAS_PICA_PICA' AFTER 'PAREJAS'")
        return
    with op.batch_alter_table("win_rate") as batch:
        batch.alter_column("format", existing_type=BEFORE, type_=AFTER, existing_nullable=False)


def downgrade() -> None:
    # Postgres can't drop an enum's value; no row has it, and it does no harm.
    if op.get_bind().dialect.name == "postgresql":
        return
    with op.batch_alter_table("win_rate") as batch:
        batch.alter_column("format", existing_type=AFTER, type_=BEFORE, existing_nullable=False)
