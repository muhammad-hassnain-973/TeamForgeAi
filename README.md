<<<<<<< HEAD
# TeamForge AI

> **Repository for judges:** `https://github.com/<your-github-username>/TeamForgeAI`  
> Replace this placeholder with the public repository URL before submitting to Devpost. If the repository is private, share it with `testing@devpost.com` and `build-week-event@openai.com`.



## The problem

Hackathon teams often lose critical early hours deciding what to build, how to divide the work, and how to explain the final project. TeamForge AI turns those unstructured decisions into usable, structured outputs that move a project forward.

## What it does

1. **Project brief** — A project lead provides a project name, hackathon name, expected team size, and a detailed idea.
2. **AI Architect** — Produces a structured problem statement, MVP feature list, and technology recommendations with reasons.
3. **Task Planner** — Converts an approved architecture into small, estimated tasks on a drag-and-drop Kanban board.
4. **Pitch Coach** — Generates a Devpost-ready write-up and slide-deck outline, with single-slide regeneration and browser PDF export.
5. **Demo fallback** — Loads a complete Campus Connect demo workspace when a live AI call is unavailable during a presentation.

## Demo sample data

| Field | Value |
|---|---|
| Project name | Campus Connect |
| Hackathon name | Build for Students 2026 |
| Planned team size | 3 |
| Overview | A web platform that centralizes university workshops, society meetings, competitions, career fairs, and sports activities into one personalized dashboard. Students can discover relevant events, filter by date or category, RSVP, and receive reminders. Organizers can publish events through a simple form rather than relying on scattered WhatsApp messages, posters, and social posts. |

Alternatively, after creating an account and profile, use **Load Demo Project** on the dashboard to seed the same end-to-end fallback data.

## Technology

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, TanStack Query |
| Backend | FastAPI, Pydantic, SQLAlchemy, Alembic |
| Database | PostgreSQL / Supabase |
| AI | OpenAI Responses API with structured outputs |
| Authentication | Email/password JWT authentication |

## How GPT-5.6 and Codex were used

### GPT-5.6

The three AI workflows use OpenAI's **Responses API** with Pydantic-backed structured outputs rather than free-form text parsing:

| Workflow | Structured result |
|---|---|
| AI Architect | Problem statement, recommended stack, MVP features |
| Task Planner | Actionable tasks, estimates, skill tags, priorities |
| Pitch Coach | Devpost Markdown and slide-outline JSON; individual slide revisions |

Set `OPENAI_MODEL=gpt-5.6` (or the exact event-approved GPT-5.6 model identifier) in `backend/.env` for the submitted deployment. The model is configured through an environment variable, never hard-coded or exposed to the frontend.

### Codex

Codex accelerated the development workflow by helping the team:

- Turn the product requirements into a phased implementation plan and keep scope constrained to the hackathon MVP.
- Scaffold typed FastAPI routes, SQLAlchemy models, Alembic migrations, React Query data flows, and TypeScript interfaces.
- Implement the structured-output contracts for architecture, task planning, and pitch generation.
- Build and verify the Kanban board, marketing landing page, loading/error states, and deterministic demo fallback.
- Run backend compilation/tests and production frontend builds after each major phase.

Key product decisions remained explicit and reviewable: no microservices, no real-time WebSockets, no teammate-matching workflow, no third-party AI provider, and no raw AI JSON shown to users.

## Run locally

### Prerequisites

- Python 3.12+
- Node.js 20+
- PostgreSQL database (Supabase is supported)
- OpenAI API key with access to the event-approved model

### 1. Configure the backend

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `backend/.env`:

```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT.supabase.co:5432/postgres
OPENAI_API_KEY=sk-your-key
OPENAI_MODEL=gpt-5.6
JWT_SECRET_KEY=replace-with-a-long-random-secret
CORS_ORIGINS=http://localhost:5173
```

Apply the database schema and start the API:

```powershell
python -m alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

### 2. Configure the frontend

In a second terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

The app is available at [http://localhost:5173](http://localhost:5173).

### 3. Verify the installation

With the backend running:

```text
GET http://localhost:8000/api/health
GET http://localhost:8000/api/health/db
GET http://localhost:8000/api/health/openai
```

## Test flow

1. Create an account and complete the skills/profile onboarding.
2. Create the Campus Connect project brief above.
3. Generate and approve the architecture.
4. Generate tasks, then drag cards between **To Do**, **In Progress**, and **Done**.
5. Generate the pitch; revise one slide with a focused instruction.
6. Use **Export / Save PDF** to open the browser print dialog and save the pitch as a PDF.
7. If live AI is unavailable, use **Load Demo Project** from the dashboard.

## Project structure

```text
frontend/              React single-page application
backend/app/           FastAPI routes, services, schemas, and database models
backend/alembic/       Versioned PostgreSQL migrations
docs/                  Product requirements, architecture, phases, and rules
```

## Scope and safeguards

- OpenAI calls happen only on the backend; API keys are never sent to the browser.
- Each AI workflow returns validated, typed structured data.
- The backend retries failed OpenAI requests and returns a safe frontend error state.
- `.env` files, secrets, virtual environments, and `node_modules` must not be committed.
- The MVP intentionally excludes real-time collaboration, OAuth, billing, GitHub integrations, and other out-of-scope features.

## License

Add a license file before making the repository public (for example, the MIT License).
=======
# TeamForgeAi
TeamForge AI is a hackathon project-planning co-pilot. It takes a project lead from a short project brief to a practical architecture, a build-ready task board, and a judge-ready pitch—without turning the experience into a generic chatbot.
>>>>>>> 5ecd42f9d4f609a7e434069c1b13900840ff11a7
