from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db
from app.db.models.pitch import PitchDocument
from app.db.models.project import Project
from app.db.models.task import Task
from app.db.models.user import User
from app.schemas.pitch import PitchResponse, SlideRegenerateRequest
from app.services.ai.pitch_coach import generate_pitch, regenerate_slide

router = APIRouter(prefix="/pitch", tags=["pitch"])


def project_for_user(current_user: User, db: Session) -> Project:
    project = db.query(Project).filter(Project.user_id == current_user.id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Create a project before generating a pitch.")
    if not project.is_approved or not project.architecture:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Approve the architecture before generating a pitch.")
    return project


def pitch_context(project: Project, db: Session) -> tuple[dict, list[dict]]:
    tasks = db.query(Task).filter(Task.project_id == project.id).all()
    return (
        {"name": project.name, "hackathon_name": project.hackathon_name, "idea_text": project.idea_text, "architecture": project.architecture},
        [{"title": task.title, "status": task.status, "description": task.description} for task in tasks],
    )


@router.get("", response_model=PitchResponse)
def get_pitch(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> PitchResponse:
    project = project_for_user(current_user, db)
    document = db.query(PitchDocument).filter(PitchDocument.project_id == project.id).first()
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No pitch generated yet.")
    return document


@router.post("/generate", response_model=PitchResponse, status_code=status.HTTP_201_CREATED)
def create_pitch(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> PitchResponse:
    project = project_for_user(current_user, db)
    context, tasks = pitch_context(project, db)
    try:
        pitch = generate_pitch(context, tasks)
    except Exception:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Pitch generation is temporarily unavailable. Please try again.")
    document = db.query(PitchDocument).filter(PitchDocument.project_id == project.id).first()
    if not document:
        document = PitchDocument(project_id=project.id, devpost_markdown=pitch.devpost_markdown, deck_json={"slides": [slide.model_dump() for slide in pitch.slides]})
        db.add(document)
    else:
        document.devpost_markdown = pitch.devpost_markdown
        document.deck_json = {"slides": [slide.model_dump() for slide in pitch.slides]}
    db.commit()
    db.refresh(document)
    return document


@router.patch("/slides/{slide_index}", response_model=PitchResponse)
def revise_slide(slide_index: int, request: SlideRegenerateRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> PitchResponse:
    project = project_for_user(current_user, db)
    document = db.query(PitchDocument).filter(PitchDocument.project_id == project.id).first()
    slides = document.deck_json.get("slides", []) if document else []
    if not document or slide_index < 0 or slide_index >= len(slides):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pitch slide not found.")
    context, tasks = pitch_context(project, db)
    try:
        revised = regenerate_slide(context, tasks, slides[slide_index], request.instruction)
    except Exception:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Slide regeneration is temporarily unavailable. Please try again.")
    slides[slide_index] = revised.model_dump()
    document.deck_json = {"slides": slides}
    db.commit()
    db.refresh(document)
    return document
