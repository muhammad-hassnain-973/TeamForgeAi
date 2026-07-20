import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db
from app.db.models.team import Team, TeamInvite, TeamMember, JoinRequest
from app.db.models.user import User
from app.schemas.teams import (
    MatchingUserResponse,
    TeamCreate,
    TeamInviteCreate,
    TeamInviteResponse,
    TeamResponse,
    JoinRequestCreate,
    JoinRequestResponse,
    AvailableTeamResponse,
)
from app.services.matching import calculate_compatibility

router = APIRouter(prefix="/teams", tags=["teams"])


@router.post("", response_model=TeamResponse, status_code=status.HTTP_201_CREATED)
def create_team(
    team_in: TeamCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TeamResponse:
    """Create a new team. The current user becomes the leader."""
    # Check if user is already in a team for this specific hackathon
    for membership in current_user.team_memberships:
        if membership.team.hackathon_name == team_in.hackathon_name:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"You are already a member of a team for '{team_in.hackathon_name}'.",
            )

    # Create team
    new_team = Team(name=team_in.name, hackathon_name=team_in.hackathon_name)
    db.add(new_team)
    db.flush()  # get team id

    # Add current user as leader
    leader = TeamMember(team_id=new_team.id, user_id=current_user.id, role="leader")
    db.add(leader)
    db.commit()
    db.refresh(new_team)

    return new_team


@router.get("/me", response_model=TeamResponse)
def get_my_team(
    hackathon_name: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TeamResponse:
    """Get the current user's team details, optionally filtering by hackathon_name."""
    if not current_user.team_memberships:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="You are not currently in a team.",
        )

    membership = None
    if hackathon_name:
        for m in current_user.team_memberships:
            if m.team.hackathon_name == hackathon_name:
                membership = m
                break
        if not membership:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"You are not in a team for hackathon '{hackathon_name}'.",
            )
    else:
        membership = current_user.team_memberships[0]

    team = db.query(Team).filter(Team.id == membership.team_id).first()
    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team not found.",
        )
    return team


@router.get("/matching", response_model=list[MatchingUserResponse])
def get_matching_hackers(
    hackathon_name: str = "TeamForge Hackathon",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[MatchingUserResponse]:
    """Get solo hackers (users without teams for the specified hackathon) ranked by compatibility score."""
    # Find current user's team for this hackathon if any
    user_team = None
    for m in current_user.team_memberships:
        if m.team.hackathon_name == hackathon_name:
            user_team = m.team
            break

    # Find all users who are NOT in any team for this hackathon and NOT the current user
    teamed_user_ids = (
        db.query(TeamMember.user_id)
        .join(Team, Team.id == TeamMember.team_id)
        .filter(Team.hackathon_name == hackathon_name)
        .subquery()
    )
    solo_hackers = (
        db.query(User)
        .filter(User.id != current_user.id)
        .filter(~User.id.in_(teamed_user_ids))
        .all()
    )

    results = []
    for hacker in solo_hackers:
        # Calculate compatibility
        score, rationale = calculate_compatibility(current_user, hacker, user_team)

        # Prepare skills lists
        skills = [us.skill.name for us in hacker.user_skills]
        interests = [i.strip() for i in hacker.profile.interests.split(",") if i.strip()] if hacker.profile and hacker.profile.interests else []

        results.append(
            MatchingUserResponse(
                user_id=hacker.id,
                full_name=hacker.full_name,
                skills=skills,
                interests=interests,
                experience_level=hacker.profile.experience_level if hacker.profile else "Beginner",
                compatibility_score=score,
                compatibility_rationale=rationale,
            )
        )

    # Sort results by compatibility score (highest first)
    results.sort(key=lambda x: x.compatibility_score, reverse=True)
    return results


@router.post("/invites", response_model=TeamInviteResponse, status_code=status.HTTP_201_CREATED)
def invite_user(
    invite_in: TeamInviteCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TeamInviteResponse:
    """Invite a solo hacker to join the current user's team for a specific hackathon."""
    # Find current user's team for this hackathon
    user_membership = None
    for m in current_user.team_memberships:
        if m.team.hackathon_name == invite_in.hackathon_name:
            user_membership = m
            break

    if not user_membership:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"You must be in a team for hackathon '{invite_in.hackathon_name}' to invite other users.",
        )

    # Check if current user is the team leader (only leaders can invite)
    if user_membership.role != "leader":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the team leader can invite other users.",
        )

    team_id = user_membership.team_id

    # Check if target user exists
    target_user = db.query(User).filter(User.id == invite_in.invited_user_id).first()
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invited user not found.",
        )

    # Check if target user is already in a team for this hackathon
    for m in target_user.team_memberships:
        if m.team.hackathon_name == invite_in.hackathon_name:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"User is already a member of a team for hackathon '{invite_in.hackathon_name}'.",
            )

    # Check if invite already exists
    existing_invite = (
        db.query(TeamInvite)
        .filter(
            TeamInvite.team_id == team_id,
            TeamInvite.invited_user_id == invite_in.invited_user_id,
            TeamInvite.status == "pending",
        )
        .first()
    )
    if existing_invite:
        return existing_invite

    # Create invite
    new_invite = TeamInvite(team_id=team_id, invited_user_id=invite_in.invited_user_id, status="pending")
    db.add(new_invite)
    db.commit()
    db.refresh(new_invite)

    # Include team name for UI display
    team = db.query(Team).filter(Team.id == team_id).first()
    new_invite.team_name = team.name if team else None

    return new_invite


@router.get("/invites", response_model=list[TeamInviteResponse])
def get_my_invites(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[TeamInviteResponse]:
    """Get all pending team invites received by the current user."""
    invites = (
        db.query(TeamInvite)
        .filter(TeamInvite.invited_user_id == current_user.id, TeamInvite.status == "pending")
        .all()
    )

    # Map team names
    response_invites = []
    for invite in invites:
        team = db.query(Team).filter(Team.id == invite.team_id).first()
        invite_resp = TeamInviteResponse.model_validate(invite)
        invite_resp.team_name = team.name if team else None
        response_invites.append(invite_resp)

    return response_invites


@router.post("/invites/{invite_id}/accept", response_model=TeamResponse)
def accept_invite(
    invite_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TeamResponse:
    """Accept a team invite, joining that team and declining other pending invites for the same hackathon."""
    # Find invite
    invite = db.query(TeamInvite).filter(TeamInvite.id == invite_id).first()
    if not invite:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invite not found.",
        )

    if invite.invited_user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to accept this invite.",
        )

    if invite.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot accept invite that is already {invite.status}.",
        )

    # Get team details
    team = db.query(Team).filter(Team.id == invite.team_id).first()
    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team no longer exists.",
        )

    # Check if user is already in a team for this hackathon
    for m in current_user.team_memberships:
        if m.team.hackathon_name == team.hackathon_name:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"You are already in a team for '{team.hackathon_name}'. Leave your current team first.",
            )

    # Accept the invite
    invite.status = "accepted"

    # Add user as a member
    member = TeamMember(team_id=invite.team_id, user_id=current_user.id, role="member")
    db.add(member)

    # Decline all other pending invites for this user for the same hackathon
    other_invites = (
        db.query(TeamInvite)
        .join(Team, Team.id == TeamInvite.team_id)
        .filter(
            TeamInvite.invited_user_id == current_user.id,
            TeamInvite.id != invite_id,
            TeamInvite.status == "pending",
            Team.hackathon_name == team.hackathon_name,
        )
        .all()
    )
    for other_invite in other_invites:
        other_invite.status = "declined"

    db.commit()
    db.refresh(team)

    return team


@router.post("/invites/{invite_id}/decline", response_model=TeamInviteResponse)
def decline_invite(
    invite_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TeamInviteResponse:
    """Decline a team invite."""
    # Find invite
    invite = db.query(TeamInvite).filter(TeamInvite.id == invite_id).first()
    if not invite:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invite not found.",
        )

    if invite.invited_user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to decline this invite.",
        )

    if invite.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot decline invite that is already {invite.status}.",
        )

    # Update status to declined
    invite.status = "declined"
    db.commit()
    db.refresh(invite)

    # Add team name for response
    team = db.query(Team).filter(Team.id == invite.team_id).first()
    invite_resp = TeamInviteResponse.model_validate(invite)
    invite_resp.team_name = team.name if team else None

    return invite_resp


@router.get("/available", response_model=list[AvailableTeamResponse])
def list_available_teams(
    hackathon_name: str = "TeamForge Hackathon",
    db: Session = Depends(get_db),
) -> list[AvailableTeamResponse]:
    """Get all teams formed for a specific hackathon, including their member counts."""
    teams = db.query(Team).filter(Team.hackathon_name == hackathon_name).all()

    response_teams = []
    for team in teams:
        member_count = len(team.members)
        leader = next((m.user for m in team.members if m.role == "leader"), None)
        response_teams.append(
            AvailableTeamResponse(
                id=team.id,
                name=team.name,
                hackathon_name=team.hackathon_name,
                member_count=member_count,
                leader_name=leader.full_name if leader else None,
            )
        )
    return response_teams


@router.post("/requests", response_model=JoinRequestResponse, status_code=status.HTTP_201_CREATED)
def create_join_request(
    request_in: JoinRequestCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> JoinRequestResponse:
    """Submit a request to join a team."""
    # Find target team
    team = db.query(Team).filter(Team.id == request_in.team_id).first()
    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team not found.",
        )

    # Check if user is already in a team for this hackathon
    for m in current_user.team_memberships:
        if m.team.hackathon_name == team.hackathon_name:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"You are already in a team for hackathon '{team.hackathon_name}'.",
            )

    # Check if join request already exists
    existing_req = (
        db.query(JoinRequest)
        .filter(
            JoinRequest.team_id == request_in.team_id,
            JoinRequest.user_id == current_user.id,
            JoinRequest.status == "pending",
        )
        .first()
    )
    if existing_req:
        response = JoinRequestResponse.model_validate(existing_req)
        response.team_name = team.name
        response.user_name = current_user.full_name
        response.user_bio = current_user.profile.bio if current_user.profile else None
        response.user_experience = current_user.profile.experience_level if current_user.profile else None
        response.user_skills = [us.skill.name for us in current_user.user_skills]
        return response

    # Create request
    new_req = JoinRequest(
        team_id=request_in.team_id,
        user_id=current_user.id,
        status="pending",
    )
    db.add(new_req)
    db.commit()
    db.refresh(new_req)

    response = JoinRequestResponse.model_validate(new_req)
    response.team_name = team.name
    response.user_name = current_user.full_name
    response.user_bio = current_user.profile.bio if current_user.profile else None
    response.user_experience = current_user.profile.experience_level if current_user.profile else None
    response.user_skills = [us.skill.name for us in current_user.user_skills]
    return response


@router.get("/requests/incoming", response_model=list[JoinRequestResponse])
def get_incoming_requests(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[JoinRequestResponse]:
    """Get pending join requests sent to teams where the current user is the leader."""
    # Find all teams led by current user
    led_team_ids = [
        m.team_id for m in current_user.team_memberships if m.role == "leader"
    ]
    if not led_team_ids:
        return []

    reqs = (
        db.query(JoinRequest)
        .filter(JoinRequest.team_id.in_(led_team_ids), JoinRequest.status == "pending")
        .all()
    )

    response_reqs = []
    for req in reqs:
        team = db.query(Team).filter(Team.id == req.team_id).first()
        user = db.query(User).filter(User.id == req.user_id).first()
        resp = JoinRequestResponse.model_validate(req)
        resp.team_name = team.name if team else None
        resp.user_name = user.full_name if user else None
        resp.user_bio = user.profile.bio if user and user.profile else None
        resp.user_experience = user.profile.experience_level if user and user.profile else None
        resp.user_skills = [us.skill.name for us in user.user_skills] if user else []
        response_reqs.append(resp)

    return response_reqs


@router.post("/requests/{request_id}/confirm", response_model=TeamResponse)
def confirm_join_request(
    request_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TeamResponse:
    """Approve a join request, adding the user to the team and declining other conflicting requests/invites."""
    # Find request
    req = db.query(JoinRequest).filter(JoinRequest.id == request_id).first()
    if not req:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Join request not found.",
        )

    if req.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Request is already {req.status}.",
        )

    # Check if current user is the leader of the target team
    leader_membership = (
        db.query(TeamMember)
        .filter(
            TeamMember.team_id == req.team_id,
            TeamMember.user_id == current_user.id,
            TeamMember.role == "leader",
        )
        .first()
    )
    if not leader_membership:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the team leader can confirm join requests.",
        )

    team = db.query(Team).filter(Team.id == req.team_id).first()
    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team not found.",
        )

    # Check if the applicant is already in a team for this hackathon
    applicant = db.query(User).filter(User.id == req.user_id).first()
    if not applicant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Applicant user not found.",
        )

    for m in applicant.team_memberships:
        if m.team.hackathon_name == team.hackathon_name:
            req.status = "declined"
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Applicant is already in a team for this hackathon.",
            )

    # Confirm the request
    req.status = "accepted"

    # Add applicant to team
    new_member = TeamMember(team_id=req.team_id, user_id=req.user_id, role="member")
    db.add(new_member)

    # Decline all other pending invites for the applicant for this hackathon
    other_invites = (
        db.query(TeamInvite)
        .join(Team, Team.id == TeamInvite.team_id)
        .filter(
            TeamInvite.invited_user_id == req.user_id,
            TeamInvite.status == "pending",
            Team.hackathon_name == team.hackathon_name,
        )
        .all()
    )
    for invite in other_invites:
        invite.status = "declined"

    # Decline all other pending join requests for the applicant for this hackathon
    other_reqs = (
        db.query(JoinRequest)
        .join(Team, Team.id == JoinRequest.team_id)
        .filter(
            JoinRequest.user_id == req.user_id,
            JoinRequest.id != request_id,
            JoinRequest.status == "pending",
            Team.hackathon_name == team.hackathon_name,
        )
        .all()
    )
    for other_req in other_reqs:
        other_req.status = "declined"

    db.commit()
    db.refresh(team)
    return team


@router.post("/requests/{request_id}/decline", response_model=JoinRequestResponse)
def decline_join_request(
    request_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> JoinRequestResponse:
    """Decline a join request."""
    req = db.query(JoinRequest).filter(JoinRequest.id == request_id).first()
    if not req:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Join request not found.",
        )

    if req.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Request is already {req.status}.",
        )

    # Check if current user is the leader of the target team
    leader_membership = (
        db.query(TeamMember)
        .filter(
            TeamMember.team_id == req.team_id,
            TeamMember.user_id == current_user.id,
            TeamMember.role == "leader",
        )
        .first()
    )
    if not leader_membership:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the team leader can decline join requests.",
        )

    req.status = "declined"
    db.commit()
    db.refresh(req)

    team = db.query(Team).filter(Team.id == req.team_id).first()
    user = db.query(User).filter(User.id == req.user_id).first()
    resp = JoinRequestResponse.model_validate(req)
    resp.team_name = team.name if team else None
    resp.user_name = user.full_name if user else None
    resp.user_bio = user.profile.bio if user and user.profile else None
    resp.user_experience = user.profile.experience_level if user and user.profile else None
    resp.user_skills = [us.skill.name for us in user.user_skills] if user else []
    return resp

