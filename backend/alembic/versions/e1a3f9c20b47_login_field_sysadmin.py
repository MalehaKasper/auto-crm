"""login_field_sysadmin

Revision ID: e1a3f9c20b47
Revises: b4c7e9f12a38
Create Date: 2026-05-23 18:00:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = "e1a3f9c20b47"
down_revision = "b4c7e9f12a38"
branch_labels = None
depends_on = None


def upgrade():
    op.alter_column("crm_staff_users", "email", new_column_name="login")
    op.add_column("crm_staff_users", sa.Column("is_sysadmin", sa.Boolean(), nullable=False, server_default="false"))


def downgrade():
    op.drop_column("crm_staff_users", "is_sysadmin")
    op.alter_column("crm_staff_users", "login", new_column_name="email")
