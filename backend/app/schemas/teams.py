import uuid
from pydantic import BaseModel, ConfigDict


class TeamCreate(BaseModel):
    name: str
    hackathon_name: str


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: uuid.UUID
    full_name: str
    role: str


class TeamResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    hackathon_name: str
    members: list[TeamMemberResponse]


class TeamInviteCreate(BaseModel):
    invited_user_id: uuid.UUID
    hackathon_name: str = "TeamForge Hackathon"



class TeamInviteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    team_id: uuid.UUID
    invited_user_id: uuid.UUID
    status: str
    team_name: str | None = None


class MatchingUserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: uuid.UUID
    full_name: str
    skills: list[str]
    interests: list[str]
    experience_level: str
    compatibility_score: int
    compatibility_rationale: str


class JoinRequestCreate(BaseModel):
    team_id: uuid.UUID


class JoinRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    team_id: uuid.UUID
    user_id: uuid.UUID
    status: str
    team_name: str | None = None
    user_name: str | None = None
    user_bio: str | None = None
    user_experience: str | None = None
    user_skills: list[str] = []



class AvailableTeamResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    hackathon_name: str
    member_count: int
    leader_name: str | None = None


