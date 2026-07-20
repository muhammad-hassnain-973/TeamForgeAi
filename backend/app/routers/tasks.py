import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db
from app.db.models.project import Project
from app.db.models.task import Task
from app.db.models.user import User
from app.schemas.tasks import TaskResponse, TaskStatusUpdate
from app.services.ai.task_planner import generate_task_plan

router = APIRouter(prefix="/tasks", tags=["tasks"])


def get_current_project(current_user: User, db: Session) -> Project:
    project = db.query(Project).filter(Project.user_id == current_user.id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Create a project before planning tasks.")
    return project


@router.get("", response_model=list[TaskResponse])
def list_tasks(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[TaskResponse]:
    project = get_current_project(current_user, db)
    return db.query(Task).filter(Task.project_id == project.id).order_by(Task.priority.desc(), Task.title).all()


@router.post("/generate", response_model=list[TaskResponse], status_code=status.HTTP_201_CREATED)
def generate_tasks(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[TaskResponse]:
    project = get_current_project(current_user, db)
    if not project.is_approved or not project.architecture:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Approve the architecture before generating tasks.")

    leader_skills = [user_skill.skill.name for user_skill in current_user.user_skills]
    try:
        plan = generate_task_plan(project.name, project.idea_text, project.architecture, project.team_size, leader_skills)
    except Exception:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Task generation is temporarily unavailable. Please try again.")

    db.query(Task).filter(Task.project_id == project.id).delete()
    tasks = [
        Task(project_id=project.id, **task.model_dump())
        for task in plan.tasks
    ]
    db.add_all(tasks)
    db.commit()
    for task in tasks:
        db.refresh(task)
    return tasks


@router.patch("/{task_id}", response_model=TaskResponse)
def update_task_status(
    task_id: uuid.UUID,
    update: TaskStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TaskResponse:
    project = get_current_project(current_user, db)
    task = db.query(Task).filter(Task.id == task_id, Task.project_id == project.id).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found.")
    task.status = update.status
    db.commit()
    db.refresh(task)
    return task
