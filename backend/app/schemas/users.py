import uuid
from datetime import datetime
from pydantic import BaseModel, ConfigDict


class SkillResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str


class ProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: uuid.UUID
    bio: str | None = None
    experience_level: str | None = None
    interests: str | None = None


class UserSkillResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    skill: SkillResponse
    level: int | None = None


class UserTeamSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    hackathon_name: str


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    full_name: str
    created_at: datetime
    profile: ProfileResponse | None = None
    skills: list[SkillResponse] = []
    teams: list[UserTeamSchema] = []



class UserProfileUpdate(BaseModel):
    bio: str | None = None
    experience_level: str | None = None
    skills: list[uuid.UUID] = []
    interests: list[str] = []
    custom_skills: list[str] = []


