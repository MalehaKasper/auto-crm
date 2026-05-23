"""phase_3_source_booking_id

Revision ID: b4c7e9f12a38
Revises: a93221c45fda
Create Date: 2026-05-23 10:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b4c7e9f12a38'
down_revision: Union[str, None] = 'c5d8f2a91e04'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "crm_work_orders",
        sa.Column("source_booking_id", sa.String(36), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("crm_work_orders", "source_booking_id")
