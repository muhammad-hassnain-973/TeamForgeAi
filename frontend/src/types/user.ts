export interface Skill {
  id: string;
  name: string;
}

export interface Profile {
  user_id: string;
  bio: string | null;
  experience_level: string | null;
  interests: string | null;
}

export interface UserTeam {
  id: string;
  name: string;
  hackathon_name: string;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
  profile: Profile | null;
  skills: Skill[];
  teams?: UserTeam[];
}


export interface Token {
  access_token: string;
  token_type: string;
}
