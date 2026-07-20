<!-- rules.md -->
# TeamForge AI — Build Rules

## 1. AI Provider
- **Only** the OpenAI API is used for all AI functionality (per hackathon rules).
  Model reference in prompts/config: `gpt-5.6` (use whatever exact model string the
  hackathon's allowed list specifies — don't hardcode a guess, read it from env config).
- Use the **Responses API with structured outputs** (`response_format` / strict JSON
  schema mode) for every agent call — Architect, Task Planner, Pitch Coach. Never
  parse free-text with regex to extract structured data.
- Do NOT integrate any other model provider (no Anthropic, no local models) — keep
  the AI surface area to exactly what the rules allow, so there's nothing to explain
  away to judges.

## 2. API Key Handling
- Keys live in environment variables only (`.env`, excluded via `.gitignore`) —
  never hardcoded, never committed, never logged.
- Backend is the only thing that talks to OpenAI. The frontend never sees the API
  key or calls OpenAI directly.
- Wrap every OpenAI call with: timeout, retry (max 2, exponential backoff), and a
  fallback error response the frontend can render gracefully (never let a raw 500
  or a stack trace hit the screen during a demo).
- Log request cost/token usage server-side only, never expose it in the UI.

## 3. What to Use
- FastAPI + Pydantic for all request/response validation — no bare dicts.
- SQLAlchemy + Alembic for migrations — no manual SQL run against production.
- React Query for all server data — don't duplicate server state into local state.
- TailwindCSS utility classes — no separate large CSS files to maintain under time pressure.
- python-dotenv / pydantic-settings for config loading.

## 4. What to Avoid
- Avoid Next.js/SSR — adds build complexity with no payoff for a 2–3 day build.
- Avoid microservices, message queues, or Redis — one backend process, one database.
  Extra infrastructure is extra things that can fail on stage.
- Avoid vector databases / embeddings for matching — the simple scoring formula in
  architecture.md is enough for the demo and has zero extra moving parts.
- Avoid WebSockets for realtime sync — use a short polling interval instead; it's
  invisible in a live demo and far less fragile to wire up under deadline.
- Avoid any leftover tool-branding in code comments, README text, or commit
  messages (e.g. generated boilerplate headers, tool-specific file markers). Clean
  commit messages, a plain README, and code that reads like it was written by your
  team — not evidence of which editor or assistant you used.
- Avoid committing `.env`, API keys, or Supabase service-role keys to the repo.
- Avoid over-scoping: nothing in "Explicitly Out of Scope" (see prd.md) gets built
  before everything in the MVP scope is working end-to-end.

## 5. Error Handling Standard
- Every OpenAI-calling endpoint returns a typed error shape (`{ error: string,
  retryable: bool }`) on failure — the frontend always has something sane to show.
- Validate OpenAI's structured output against a Pydantic model before persisting or
  returning it — if the model ever returns malformed JSON, catch it server-side.

## 6. Git & Submission Hygiene
- Small, descriptive commits per feature, not one giant commit at the deadline.
- README covers: problem, solution, tech stack, setup steps, and what OpenAI feature
  each agent uses (Structured Outputs, function calling if used, etc.) — judges read
  this closely.
- No secrets, no `.env` files, no `node_modules`/`venv` committed.