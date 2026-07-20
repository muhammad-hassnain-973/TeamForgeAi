from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db
from app.db.models.pitch import PitchDocument
from app.db.models.project import Project
from app.db.models.task import Task
from app.db.models.user import User
from app.schemas.projects import ProjectResponse

router = APIRouter(prefix="/demo", tags=["demo"])


@router.post("/seed", response_model=ProjectResponse)
def seed_demo_project(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> ProjectResponse:
    """Create a deterministic demo workspace for the signed-in project lead."""
    project = db.query(Project).filter(Project.user_id == current_user.id).first()
    architecture = {
        "problem_statement": "Students often miss campus events because announcements are fragmented across channels. Campus Connect brings relevant events, reminders, and RSVP details into one focused experience.",
        "tech_stack": [
            {"name": "React + TypeScript", "reason": "Fast, accessible interface development for the web dashboard."},
            {"name": "FastAPI", "reason": "Typed APIs and quick integration with the planning workflow."},
            {"name": "PostgreSQL", "reason": "Reliable storage for events, RSVPs, and user preferences."},
        ],
        "mvp_features": [
            {"title": "Personalized event feed", "description": "Show relevant campus events based on interests."},
            {"title": "RSVP and reminders", "description": "Let students save events and receive timely reminders."},
            {"title": "Organizer event publishing", "description": "Provide a simple form for organizers to publish events."},
        ],
    }
    if not project:
        project = Project(
            user_id=current_user.id,
            name="Campus Connect",
            hackathon_name="TeamForge Demo Hackathon",
            team_size=3,
            idea_text="A single place for students to discover relevant campus events, RSVP, and receive reminders.",
            architecture=architecture,
            is_approved=True,
        )
        db.add(project)
        db.flush()
    else:
        project.name = "Campus Connect"
        project.hackathon_name = "TeamForge Demo Hackathon"
        project.team_size = 3
        project.idea_text = "A single place for students to discover relevant campus events, RSVP, and receive reminders."
        project.architecture = architecture
        project.is_approved = True
        db.query(Task).filter(Task.project_id == project.id).delete()
        db.query(PitchDocument).filter(PitchDocument.project_id == project.id).delete()

    tasks = [
        ("Set up event data model and API", "Create event and RSVP endpoints with validation.", "done", 4, "FastAPI", "high"),
        ("Build personalized event feed", "Render relevant events with category and date filters.", "in_progress", 6, "React", "high"),
        ("Add RSVP and reminder flow", "Allow students to save an event and configure a reminder.", "todo", 5, "TypeScript", "high"),
        ("Create organizer publishing form", "Provide a minimal validated event creation form.", "todo", 4, "React", "medium"),
        ("Prepare demo walkthrough", "Verify empty, loading, and completed states for the presentation.", "todo", 2, "Product Management", "medium"),
    ]
    db.add_all([Task(project_id=project.id, title=title, description=description, status=task_status, estimated_hours=hours, suggested_skill=skill, priority=priority) for title, description, task_status, hours, skill, priority in tasks])
    db.add(PitchDocument(
        project_id=project.id,
        devpost_markdown="# Campus Connect\n\n## Inspiration\nCampus announcements are scattered and easy to miss.\n\n## What it does\nCampus Connect helps students discover, RSVP to, and remember events that matter to them.\n\n## Built with\nReact, TypeScript, FastAPI, and PostgreSQL.\n\n## Next steps\nAdd calendar sync and richer recommendation controls.",
        deck_json={"slides": [
            {"title": "Campus Connect", "bullets": ["Never miss the events that matter", "One focused campus discovery experience"]},
            {"title": "The problem", "bullets": ["Announcements are fragmented", "Students miss relevant opportunities"]},
            {"title": "Our solution", "bullets": ["Personalized event discovery", "RSVPs and reminders in one place"]},
            {"title": "MVP", "bullets": ["Event feed and filters", "RSVP workflow", "Organizer publishing"]},
            {"title": "Technology", "bullets": ["React and TypeScript", "FastAPI and PostgreSQL"]},
            {"title": "What is next", "bullets": ["Calendar sync", "Expanded personalization"]},
        ]},
    ))
    db.commit()
    db.refresh(project)
    return project
