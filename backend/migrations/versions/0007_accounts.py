"""Players' accounts, the devices they are signed in on, and the movements of their fósforos
(app/accounts/ledger.py).

Revision ID: 0007
Revises: 0006
Create Date: 2026-12-28
"""

from collections.abc import Sequence

import sqlalchemy as sa
import sqlmodel
from alembic import op

revision: str = "0007"
down_revision: str | None = "0006"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _text(length: int) -> sqlmodel.sql.sqltypes.AutoString:
    return sqlmodel.sql.sqltypes.AutoString(length=length)


def _time() -> sqlmodel.sql.sqltypes.UTCDateTime:
    return sqlmodel.sql.sqltypes.UTCDateTime()


def upgrade() -> None:
    op.create_table(
        "account",
        sa.Column("id", _text(32), nullable=False),
        sa.Column("google_sub", _text(255), nullable=False),
        sa.Column("created_at", _time(), nullable=False),
        sa.Column("seen_at", _time(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_account_google_sub"), "account", ["google_sub"], unique=True)
    op.create_table(
        "account_movement",
        sa.Column("account_id", _text(32), nullable=False),
        sa.Column("kind", _text(20), nullable=False),
        sa.Column("what", _text(80), nullable=False),
        sa.Column("fosforos", sa.Integer(), nullable=False),
        sa.Column("at", _time(), nullable=False),
        sa.ForeignKeyConstraint(["account_id"], ["account.id"]),
        sa.PrimaryKeyConstraint("account_id", "kind", "what"),
    )
    op.create_table(
        "account_session",
        sa.Column("token_hash", _text(64), nullable=False),
        sa.Column("account_id", _text(32), nullable=False),
        sa.Column("expires_at", _time(), nullable=False),
        sa.ForeignKeyConstraint(["account_id"], ["account.id"]),
        sa.PrimaryKeyConstraint("token_hash"),
    )
    op.create_index(op.f("ix_account_session_account_id"), "account_session", ["account_id"])


def downgrade() -> None:
    op.drop_table("account_session")
    op.drop_table("account_movement")
    op.drop_table("account")
