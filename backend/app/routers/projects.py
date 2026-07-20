import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db
from app.db.models.project import Project
from app.db.models.user import User
from app.schemas.projects import ProjectCreate, ProjectResponse
from app.services.ai.architect import generate_project_architecture

router = APIRouter(prefix="/projects", tags=["projects"])


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    project_in: ProjectCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    """Create or replace the authenticated leader's hackathon project brief."""
    project = db.query(Project).filter(Project.user_id == current_user.id).first()
    if project:
        project.name = project_in.name
        project.hackathon_name = project_in.hackathon_name
        project.team_size = project_in.team_size
        project.idea_text = project_in.idea_text
        project.architecture = None
        project.is_approved = False
    else:
        project = Project(user_id=current_user.id, **project_in.model_dump())
        db.add(project)

    db.commit()
    db.refresh(project)
    return project


@router.get("/me", response_model=ProjectResponse)
def get_my_project(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    project = db.query(Project).filter(Project.user_id == current_user.id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No project workspace created yet.")
    return project


@router.post("/{project_id}/architect", response_model=ProjectResponse)
def run_ai_architect(
    project_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    """Generate a structured architecture from the leader's project brief."""
    project = db.query(Project).filter(Project.id == project_id, Project.user_id == current_user.id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    leader_skills = [user_skill.skill.name for user_skill in current_user.user_skills]
    try:
        architecture_obj = generate_project_architecture(
            idea_text=project.idea_text,
            leader_skills=leader_skills,
            project_name=project.name,
            hackathon_name=project.hackathon_name,
            team_size=project.team_size,
        )
        project.architecture = architecture_obj.model_dump()
        project.is_approved = False
        db.commit()
        db.refresh(project)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Architecture generation is temporarily unavailable. Please try again.",
        )
    return project


@router.post("/{project_id}/approve", response_model=ProjectResponse)
def approve_architecture(
    project_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    project = db.query(Project).filter(Project.id == project_id, Project.user_id == current_user.id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    if not project.architecture:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Generate an architecture before approving it.")

    project.is_approved = True
    db.commit()
    db.refresh(project)
    return project
