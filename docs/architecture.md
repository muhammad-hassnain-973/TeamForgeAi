<!-- architecture.md -->
# TeamForge AI — Architecture

## 1. High-Level Flow

```
 Browser (React SPA)
        │  fetch / axios (HTTPS)
        ▼
 FastAPI Backend (single service)
   ├── /auth        → signup, login, JWT issue
   ├── /users        → profile, skills, interests
   ├── /teams        → team CRUD, invites, matching score
   ├── /projects      → architecture generation + storage
   ├── /tasks        → task CRUD, board state
   ├── /pitch        → pitch generation + export
   └── /ai (internal) → wraps all OpenAI calls, never called directly by frontend
        │
        ▼
 OpenAI API (Responses API, structured outputs / json_schema mode)
        │
        ▼
 Postgres (Supabase) — single source of truth for everything
```

No microservices, no message queue, no Redis for the hackathon build — one FastAPI
process, one Postgres database. This is intentional: fewer moving parts that can fail
mid-demo.

## 2. Request Flow Example — Idea → Architecture
1. Frontend `POST /api/projects/{id}/architect` with `{ idea_text }`
2. Backend loads the team's skills from Postgres
3. Backend calls OpenAI with a structured-output schema (problem statement, tech
   stack array with `reason` per item, MVP feature list)
4. Response validated against a Pydantic model (defense in depth — if OpenAI's
   output doesn't match the schema, backend catches it before the frontend ever sees it)
5. Result saved to `projects.architecture` (JSONB) and returned to the client
6. Frontend renders it as cards, not raw JSON

## 3. Tech Stack
| Layer | Choice | Why |
|---|---|---|
| Frontend | React (Vite), TypeScript | Fast dev server, no SSR complexity to manage under deadline |
| Styling | TailwindCSS | Speed of building consistent UI |
| State | React Query (server state) + minimal `useState`/Context (UI state) | Avoids over-engineering state management for a small app |
| Backend | FastAPI (Python) | Async, typed, fast to scaffold, great OpenAI SDK support |
| DB | PostgreSQL via Supabase | Managed Postgres + auth + storage in one place, free tier is enough |
| AI | OpenAI API (Responses API, structured outputs) | Per hackathon rules — this is the only AI provider used |
| Auth | Custom JWT (email/password) via FastAPI, OR Supabase Auth directly | Pick one early — don't build both |
| Hosting | Vercel (frontend) + Render/Railway (backend) + Supabase (DB) | Fast to deploy, free tiers |

## 4. Frontend Structure
```
src/
├── pages/
│   ├── Login.tsx  Signup.tsx
│   ├── Onboarding.tsx
│   ├── Dashboard.tsx
│   ├── TeamFind.tsx  TeamDashboard.tsx
│   ├── ProjectNew.tsx  ProjectArchitecture.tsx
│   ├── TaskBoard.tsx
│   └── Pitch.tsx  PitchDeck.tsx
├── components/
│   ├── ui/                 # buttons, cards, inputs (small, reusable)
│   ├── team/                # TeamCard, CompatibilityBadge
│   ├── project/              # ArchitectureCard, TechStackCard
│   ├── tasks/                # KanbanColumn, TaskCard
│   └── pitch/                # SlideRenderer
├── api/
│   ├── client.ts             # axios instance, auth header injection
│   ├── auth.ts  teams.ts  projects.ts  tasks.ts  pitch.ts
├── hooks/                    # useAuth, useTeam, useProject...
├── store/                    # small Context or Zustand store for UI-only state
├── types/                    # shared TS types matching backend schemas
└── App.tsx
```

## 5. Backend Structure
```
app/
├── main.py                    # FastAPI app, router mounting, CORS
├── core/
│   ├── config.py              # env vars via pydantic-settings
│   ├── security.py            # JWT, password hashing
│   └── deps.py                # get_db, get_current_user
├── db/
│   ├── base.py  session.py
│   └── models/                # SQLAlchemy models: user, team, project, task
├── routers/
│   ├── auth.py  users.py  teams.py  projects.py  tasks.py  pitch.py
├── services/
│   ├── matching.py            # compatibility scoring
│   ├── ai/
│   │   ├── client.py          # thin OpenAI wrapper: retries, timeout, error handling
│   │   ├── schemas.py         # json_schema definitions for each agent call
│   │   ├── architect.py       # builds prompt + calls OpenAI for architecture gen
│   │   ├── task_planner.py
│   │   └── pitch_coach.py
├── schemas/                   # Pydantic request/response models
└── tests/
```

## 6. Database Tables (minimum viable set)
```
users(id, email, password_hash, full_name, created_at)
profiles(user_id, bio, experience_level)
skills(id, name)
user_skills(user_id, skill_id, level)
teams(id, name, hackathon_name)
team_members(team_id, user_id, role)
team_invites(id, team_id, invited_user_id, status)
projects(id, team_id, idea_text, architecture JSONB)
tasks(id, project_id, title, description, status, assignee_id, est_hours)
pitch_documents(id, project_id, devpost_md TEXT, deck_json JSONB)
```

## 7. Matching Score (kept simple on purpose)
`score = (skill_gap_coverage * 0.6) + (interest_overlap * 0.4)`
Compute in plain Python — no embeddings needed for a hackathon MVP. Skip the vector
DB entirely; it's overkill at this scale and one more thing that can break live.