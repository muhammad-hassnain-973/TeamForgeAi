from app.db.models.user import User
from app.db.models.team import Team


def calculate_compatibility(user: User, candidate: User, team: Team | None = None) -> tuple[int, str]:
    """
    Calculate the compatibility score between a user/team and a candidate solo hacker.
    Formula: score = (skill_gap_coverage * 0.6) + (interest_overlap * 0.4)
    """
    # 1. Get sets of skills
    candidate_skills = {us.skill.name.lower() for us in candidate.user_skills}
    candidate_skills_display = {us.skill.name for us in candidate.user_skills}

    if team:
        team_skills = set()
        for member in team.members:
            for us in member.user.user_skills:
                team_skills.add(us.skill.name.lower())

        # skill_gap_coverage: fraction of candidate skills that the team doesn't have
        new_skills = candidate_skills - team_skills
        if candidate_skills:
            skill_gap_coverage = len(new_skills) / len(candidate_skills)
        else:
            skill_gap_coverage = 0.0
    else:
        user_skills = {us.skill.name.lower() for us in user.user_skills}
        # Solo: complement Jaccard distance (skills that are different)
        union_skills = user_skills.union(candidate_skills)
        intersect_skills = user_skills.intersection(candidate_skills)
        if union_skills:
            skill_gap_coverage = 1.0 - (len(intersect_skills) / len(union_skills))
        else:
            skill_gap_coverage = 0.0

    # 2. Get interests
    def get_interests_set(u: User):
        if u.profile and u.profile.interests:
            return {i.strip().lower() for i in u.profile.interests.split(",") if i.strip()}
        return set()

    def get_interests_display(u: User):
        if u.profile and u.profile.interests:
            return {i.strip() for i in u.profile.interests.split(",") if i.strip()}
        return set()

    candidate_interests = get_interests_set(candidate)
    candidate_interests_disp = get_interests_display(candidate)

    if team:
        team_interests = set()
        for member in team.members:
            team_interests.update(get_interests_set(member.user))

        union_interests = team_interests.union(candidate_interests)
        intersect_interests = team_interests.intersection(candidate_interests)
    else:
        user_interests = get_interests_set(user)
        user_interests_disp = get_interests_display(user)
        union_interests = user_interests.union(candidate_interests)
        intersect_interests = user_interests.intersection(candidate_interests)

    if union_interests:
        interest_overlap = len(intersect_interests) / len(union_interests)
    else:
        interest_overlap = 0.0

    # 3. Calculate final score
    score_float = (skill_gap_coverage * 0.6) + (interest_overlap * 0.4)
    score = max(0, min(100, int(score_float * 100)))

    # 4. Generate rationale
    if team:
        unique_candidate_skills = {
            us.skill.name for us in candidate.user_skills if us.skill.name.lower() not in team_skills
        }
    else:
        user_skills_display = {us.skill.name for us in user.user_skills}
        unique_candidate_skills = {
            us.skill.name
            for us in candidate.user_skills
            if us.skill.name.lower() not in {s.lower() for s in user_skills_display}
        }

    if team:
        overlapping_interests = {i for i in candidate_interests_disp if i.lower() in team_interests}
    else:
        overlapping_interests = {
            i for i in candidate_interests_disp if i.lower() in {int_val.lower() for int_val in user_interests_disp}
        }

    if unique_candidate_skills and overlapping_interests:
        skills_str = ", ".join(list(unique_candidate_skills)[:2])
        int_str = ", ".join(list(overlapping_interests)[:2])
        rationale = f"Brings complementary skills in {skills_str} and shares your interest in {int_str}."
    elif unique_candidate_skills:
        skills_str = ", ".join(list(unique_candidate_skills)[:2])
        rationale = f"Brings complementary skills in {skills_str} to diversify the skillset."
    elif overlapping_interests:
        int_str = ", ".join(list(overlapping_interests)[:2])
        rationale = f"Shares mutual interest in {int_str} for project collaboration."
    else:
        if candidate_skills_display:
            skills_str = ", ".join(list(candidate_skills_display)[:2])
            rationale = f"Has skills in {skills_str} and is ready to collaborate."
        else:
            rationale = "Available for team formation and project discussion."

    return score, rationale
