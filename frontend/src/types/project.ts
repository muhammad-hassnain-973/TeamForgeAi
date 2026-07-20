export interface TechStackItem {
  name: string;
  reason: string;
}

export interface MVPFeatureItem {
  title: string;
  description: string;
}

export interface ProjectArchitecture {
  problem_statement: string;
  tech_stack: TechStackItem[];
  mvp_features: MVPFeatureItem[];
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  hackathon_name: string;
  team_size: number;
  idea_text: string;
  architecture: ProjectArchitecture | null;
  is_approved: boolean;
}
