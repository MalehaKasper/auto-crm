"""phase_2_3_client_notes

Revision ID: c5d8f2a91e04
Revises: a93221c45fda
Create Date: 2026-05-23 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = 'c5d8f2a91e04'
down_revision = 'a93221c45fda'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'crm_client_notes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('client_profile_id', sa.Integer(), sa.ForeignKey('crm_client_profiles.id'), nullable=False),
        sa.Column('work_order_id', sa.Integer(), sa.ForeignKey('crm_work_orders.id'), nullable=True),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('created_by', sa.Integer(), sa.ForeignKey('crm_staff_users.id'), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_by', sa.Integer(), sa.ForeignKey('crm_staff_users.id'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_table(
        'crm_client_note_history',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('note_id', sa.Integer(), sa.ForeignKey('crm_client_notes.id'), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('changed_by', sa.Integer(), sa.ForeignKey('crm_staff_users.id'), nullable=False),
        sa.Column('changed_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
    )


def downgrade():
    op.drop_table('crm_client_note_history')
    op.drop_table('crm_client_notes')
