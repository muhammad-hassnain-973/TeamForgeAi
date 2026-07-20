"""Replace team-owned project workspaces with leader-owned workspaces.

Revision ID: 006_leader_owned_projects
Revises: 005_project_approval
Create Date: 2026-07-20
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "006_leader_owned_projects"
down_revision: Union[str, None] = "005_project_approval"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.alter_column("projects", "team_id", existing_type=postgresql.UUID(as_uuid=True), nullable=True)
    op.add_column("projects", sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=True))
    op.add_column("projects", sa.Column("name", sa.String(length=255), nullable=False, server_default="Untitled Project"))
    op.add_column("projects", sa.Column("hackathon_name", sa.String(length=255), nullable=False, server_default="TeamForge Hackathon"))
    op.add_column("projects", sa.Column("team_size", sa.Integer(), nullable=False, server_default="1"))
    op.execute("""
        UPDATE projects AS project
        SET user_id = membership.user_id
        FROM team_members AS membership
        WHERE membership.team_id = project.team_id AND membership.role = 'leader'
    """)
    op.alter_column("projects", "user_id", existing_type=postgresql.UUID(as_uuid=True), nullable=False)
    op.create_foreign_key("fk_projects_user_id_users", "projects", "users", ["user_id"], ["id"], ondelete="CASCADE")
    op.create_unique_constraint("uq_projects_user_id", "projects", ["user_id"])


def downgrade() -> None:
    op.drop_constraint("uq_projects_user_id", "projects", type_="unique")
    op.drop_constraint("fk_projects_user_id_users", "projects", type_="foreignkey")
    op.drop_column("projects", "team_size")
    op.drop_column("projects", "hackathon_name")
    op.drop_column("projects", "name")
    op.drop_column("projects", "user_id")
    op.alter_column("projects", "team_id", existing_type=postgresql.UUID(as_uuid=True), nullable=False)
