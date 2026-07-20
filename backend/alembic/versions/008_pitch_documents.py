"""Create pitch documents table.

Revision ID: 008_pitch_documents
Revises: 007_tasks
Create Date: 2026-07-20
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "008_pitch_documents"
down_revision: Union[str, None] = "007_tasks"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table("pitch_documents", sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False), sa.Column("project_id", postgresql.UUID(as_uuid=True), nullable=False), sa.Column("devpost_markdown", sa.Text(), nullable=False), sa.Column("deck_json", postgresql.JSONB(), nullable=False), sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"), sa.PrimaryKeyConstraint("id"), sa.UniqueConstraint("project_id"))


def downgrade() -> None:
    op.drop_table("pitch_documents")
