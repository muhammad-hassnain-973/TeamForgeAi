from pydantic import BaseModel, Field

from app.schemas.tasks import TaskPlan

class TechStackItem(BaseModel):
    name: str = Field(description="Name of the technology, framework, database, or tool (e.g. FastAPI, React, PostgreSQL).")
    reason: str = Field(description="Brief reason why this technology was chosen, showing how it fits the project requirements and complements the team's existing skills.")

class MVPFeatureItem(BaseModel):
    title: str = Field(description="Name of the feature.")
    description: str = Field(description="Brief description of the feature and how it fits into the MVP.")

class ProjectArchitectureSchema(BaseModel):
    problem_statement: str = Field(description="A brief description of the target audience, the core problem being solved, and how this software solves it.")
    tech_stack: list[TechStackItem] = Field(description="A structured list of recommended technologies and why they were chosen.")
    mvp_features: list[MVPFeatureItem] = Field(description="A structured list of essential features for the Minimum Viable Product (MVP).")
