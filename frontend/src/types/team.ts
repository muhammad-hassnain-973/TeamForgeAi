export interface TeamMember {
  user_id: string;
  full_name: string;
  role: string;
}

export interface Team {
  id: string;
  name: string;
  hackathon_name: string;
  members: TeamMember[];
}

export interface TeamInvite {
  id: string;
  team_id: string;
  invited_user_id: string;
  status: string;
  team_name: string | null;
}

export interface MatchingHacker {
  user_id: string;
  full_name: string;
  skills: string[];
  interests: string[];
  experience_level: string;
  compatibility_score: number;
  compatibility_rationale: string;
}

export interface JoinRequest {
  id: string;
  team_id: string;
  user_id: string;
  status: string;
  team_name?: string;
  user_name?: string;
  user_bio?: string;
  user_experience?: string;
  user_skills?: string[];
}


export interface AvailableTeam {
  id: string;
  name: string;
  hackathon_name: string;
  member_count: number;
  leader_name?: string;
}

