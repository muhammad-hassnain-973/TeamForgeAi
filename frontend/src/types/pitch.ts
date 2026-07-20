export interface PitchSlide { title: string; bullets: string[]; }
export interface PitchDocument { id: string; project_id: string; devpost_markdown: string; deck_json: { slides: PitchSlide[] }; }
