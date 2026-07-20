import uuid
from pydantic import BaseModel, ConfigDict, Field

class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    hackathon_name: str = Field(min_length=1, max_length=255)
    team_size: int = Field(ge=1, le=50)
    idea_text: str

class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    name: str
    hackathon_name: str
    team_size: int
    idea_text: str
    architecture: dict | None = None
    is_approved: bool
