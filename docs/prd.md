<!-- prd.md -->
# TeamForge AI — Product Requirements Document

## 1. Problem Statement
Hackathon teams waste the first several hours on things that have nothing to do with building:
finding compatible teammates, arguing over tech stack, splitting work by guesswork, and
scrambling to write a pitch at the last minute. TeamForge AI compresses all of that into a
guided, AI-assisted flow.

## 2. What We're Building
A web app that takes a team from "we just met" to "here's our pitch deck" through four
connected stages:

`Team Formation → AI Architecture → Task Breakdown → Pitch Generation`

Each stage feeds the next. The AI isn't a chatbot bolted on — it consumes real data
(skills, team composition, task state) and produces structured, usable output (JSON,
not paragraphs of prose the user has to interpret).

## 3. Target Users
| Persona | Need | Priority |
|---|---|---|
| Solo hacker | Find teammates with complementary skills fast | P0 |
| Team Lead | Turn a rough idea into a real technical plan | P0 |
| Team Member | Know exactly what to build next | P0 |
| Judge | See a coherent, working product with a real submission | P0 |
| Organizer | (Stretch) Visibility into team health | P2 — post-MVP |

## 4. Core Features (Hackathon MVP Scope)

### 4.1 Auth & Onboarding
- Email/password signup + login (skip OAuth for MVP)
- Profile: name, skills (tag picker), interests, experience level

### 4.2 Team Formation
- "Find a Team" — list of solo hackers with skills shown
- Simple compatibility score (skill-gap based, formula in architecture.md) +
  one-line AI-generated rationale
- Invite / accept flow → team becomes active

### 4.3 AI Architect Agent (the centerpiece demo moment)
- User types a one-sentence idea
- Agent returns: problem statement, target user, MVP feature list, recommended tech
  stack with a reason for each choice, and a simple architecture description
- Output is structured JSON → rendered as an editable card layout, not a wall of text
- User can approve, or regenerate a single section

### 4.4 Task Breakdown
- On approval, an agent generates a task list from the architecture (title,
  description, estimated hours, suggested skill tag)
- Tasks shown on a simple Kanban board (To Do / In Progress / Done)
- Manual drag-and-drop; assignment is manual for MVP (skip live WebSocket sync —
  polling every few seconds is enough for a demo)

### 4.5 Pitch Coach Agent (the closing demo moment)
- One click generates: a Devpost-style submission write-up + a slide-deck outline
  (title + bullets per slide) rendered client-side
- Regeneration of a single slide via a follow-up prompt in the same session
- Export to PDF

## 5. Explicitly Out of Scope for the Hackathon Build
- Real-time WebSocket sync (use polling)
- OAuth login
- Organizer dashboard
- Blocker/escalation agent
- GitHub activity integration
- Any multi-tenant / billing logic

## 6. Success Criteria (how judges will perceive it)
- A judge can go from "type an idea" to "see a generated pitch deck" in under 3 minutes
- Every AI output is structured and renders as real UI, never a raw text blob
- The app doesn't visibly break if a demo step is repeated (idempotent, no crashes)