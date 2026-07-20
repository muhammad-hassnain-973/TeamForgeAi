import uuid
from sqlalchemy import ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

class Project(Base):
    __tablename__ = "projects"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    # Retained temporarily for compatibility with projects created before the
    # team-formation workflow was removed.
    team_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("teams.id", ondelete="CASCADE"),
        nullable=True,
        unique=True,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    hackathon_name: Mapped[str] = mapped_column(String(255), nullable=False)
    team_size: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    idea_text: Mapped[str] = mapped_column(Text, nullable=False)
    architecture: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    is_approved: Mapped[bool] = mapped_column(default=False)

    team: Mapped["Team"] = relationship("Team", back_populates="project")
