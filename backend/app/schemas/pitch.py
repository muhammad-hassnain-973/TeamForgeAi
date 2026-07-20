import uuid

from pydantic import BaseModel, ConfigDict, Field


class PitchSlide(BaseModel):
    title: str = Field(min_length=1, max_length=100)
    bullets: list[str] = Field(min_length=2, max_length=5)


class PitchContent(BaseModel):
    devpost_markdown: str = Field(description="A polished Devpost-ready project description in Markdown.")
    slides: list[PitchSlide] = Field(min_length=5, max_length=10)


class PitchResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    project_id: uuid.UUID
    devpost_markdown: str
    deck_json: dict


class SlideRegenerateRequest(BaseModel):
    instruction: str = Field(min_length=1, max_length=500)
