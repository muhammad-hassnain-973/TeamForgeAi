<!-- phase.md -->
# TeamForge AI — Build Phases

Build and prompt Antigravity **one phase at a time**. Don't ask for the whole app in
one go — each phase should produce something that runs and can be demoed on its own
before moving to the next.

## Phase 0 — Foundation (setup)
- Repo scaffolding: Vite + React + TS frontend, FastAPI backend, Supabase project
- Postgres schema for `users`, `profiles`, `skills`, `user_skills`
- Env config wiring (OpenAI key, DB URL) — verify a "hello world" call to each

## Phase 1 — Auth & Onboarding
- Signup / login (email + password, JWT)
- Profile creation: skills picker, interests, experience level
- Basic protected dashboard route
- **Demo checkpoint:** can create an account and see an empty dashboard

## Phase 2 — Removed from MVP
- Team formation, teammate matching, invitations, and compatibility scoring are not part of this product flow.
- A signed-in user completes a profile and acts as the hackathon project lead.

## Phase 3 — AI Architect Agent (highest-impact phase)
- `/project/new` project brief: project name, hackathon name, planned team size, and idea
- OpenAI structured-output call → architecture JSON (problem statement, tech
  stack + reasons, MVP features)
- Render as editable cards, "Approve Architecture" action
- **Demo checkpoint:** submitting a project brief produces a full structured plan on screen

## Phase 4 — Task Breakdown
- Task Planner agent generates tasks from approved architecture
- Kanban board (manual drag/drop, polling-based refresh)
- **Demo checkpoint:** approving architecture auto-populates a working task board

## Phase 5 — Pitch Coach Agent
- Generate Devpost write-up + slide-deck JSON from architecture + task state
- Render deck client-side, PDF export
- **Demo checkpoint:** one click produces a presentable deck from real project data

## Phase 6 — Polish & Demo Rehearsal
- Empty states, loading states, error states for every screen
- Seed a realistic demo project, task board, and pitch ahead of time as a fallback if live typing
  glitches
- Full run-through timed to under 3 minutes, matching the demo script
- Final visual pass using design.md (colors, spacing, fonts consistent everywhere)

## Notes on Sequencing
- Never start a phase until the previous one's demo checkpoint actually works.
- If time runs short, cut from the bottom of this list (Phase 6 polish first, then
  Phase 4/5 scope) — never cut Phase 3, it's the core proof point.
