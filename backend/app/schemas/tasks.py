import uuid
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


TaskStatus = Literal["todo", "in_progress", "done"]
TaskPriority = Literal["low", "medium", "high"]


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    project_id: uuid.UUID
    title: str
    description: str
    status: TaskStatus
    estimated_hours: int
    suggested_skill: str | None = None
    priority: TaskPriority


class TaskStatusUpdate(BaseModel):
    status: TaskStatus


class GeneratedTask(BaseModel):
    title: str = Field(description="A short, action-oriented task title.")
    description: str = Field(description="A concise implementation description and done condition.")
    estimated_hours: int = Field(ge=1, le=24, description="Realistic implementation estimate in hours.")
    suggested_skill: str = Field(description="The primary skill needed for this task.")
    priority: TaskPriority = Field(description="high for core MVP work, medium or low otherwise.")


class TaskPlan(BaseModel):
    tasks: list[GeneratedTask] = Field(min_length=3, max_length=20)
