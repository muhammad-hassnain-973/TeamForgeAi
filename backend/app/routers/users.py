from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db
from app.db.models.profile import Profile
from app.db.models.skill import Skill, UserSkill
from app.db.models.user import User
from app.schemas.users import SkillResponse, UserProfileUpdate, UserResponse

router = APIRouter(prefix="/users", tags=["users"])

# List of standard hackathon skills to auto-seed
DEFAULT_SKILLS = [
    "React",
    "TypeScript",
    "TailwindCSS",
    "FastAPI",
    "Python",
    "PostgreSQL",
    "Supabase",
    "OpenAI API",
    "UI/UX Design",
    "Product Management",
    "Vite",
    "Git",
]


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)) -> UserResponse:
    """Get the current user's profile and skills."""
    skills = [us.skill for us in current_user.user_skills]
    return UserResponse(
        id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
        created_at=current_user.created_at,
        profile=current_user.profile,
        skills=skills,
        teams=[m.team for m in current_user.team_memberships],
    )



@router.post("/profile", response_model=UserResponse)
def update_profile(
    profile_in: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserResponse:
    """Create or update user profile details and selected skills."""
    # 1. Update Profile (bio, experience level, interests)
    interests_str = ", ".join([interest.strip() for interest in profile_in.interests if interest.strip()]) if profile_in.interests else None
    if not current_user.profile:
        user_profile = Profile(
            user_id=current_user.id,
            bio=profile_in.bio,
            experience_level=profile_in.experience_level,
            interests=interests_str,
        )
        db.add(user_profile)
    else:
        current_user.profile.bio = profile_in.bio
        current_user.profile.experience_level = profile_in.experience_level
        current_user.profile.interests = interests_str


    # 2. Update user skills
    # First, delete existing skills
    db.query(UserSkill).filter(UserSkill.user_id == current_user.id).delete()

    # Verify and add new skills
    added_skill_ids = set()
    for skill_id in profile_in.skills:
        skill = db.query(Skill).filter(Skill.id == skill_id).first()
        if not skill:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Skill with ID {skill_id} not found",
            )
        user_skill = UserSkill(user_id=current_user.id, skill_id=skill_id)
        db.add(user_skill)
        added_skill_ids.add(skill_id)

    # Process custom skills
    if profile_in.custom_skills:
        for skill_name in profile_in.custom_skills:
            name_clean = skill_name.strip()
            if not name_clean:
                continue

            # Check if exists case-insensitively
            skill = db.query(Skill).filter(func.lower(Skill.name) == name_clean.lower()).first()
            if not skill:
                skill = Skill(name=name_clean)
                db.add(skill)
                db.flush()

            if skill.id not in added_skill_ids:
                user_skill = UserSkill(user_id=current_user.id, skill_id=skill.id)
                db.add(user_skill)
                added_skill_ids.add(skill.id)

    db.commit()
    db.refresh(current_user)

    skills = [us.skill for us in current_user.user_skills]
    return UserResponse(
        id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
        created_at=current_user.created_at,
        profile=current_user.profile,
        skills=skills,
        teams=[m.team for m in current_user.team_memberships],
    )


@router.get("/skills", response_model=list[SkillResponse])
def list_skills(db: Session = Depends(get_db)) -> list[SkillResponse]:
    """Get list of available skills, auto-seeding if empty."""
    skills = db.query(Skill).all()

    if not skills:
        # Seed default skills
        seeded_skills = []
        for name in DEFAULT_SKILLS:
            skill = Skill(name=name)
            db.add(skill)
            seeded_skills.append(skill)
        db.commit()
        for skill in seeded_skills:
            db.refresh(skill)
        skills = seeded_skills

    return [SkillResponse.model_validate(s) for s in skills]
