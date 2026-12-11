# AGENTS.md

How work is done in this repository. Claude Code reads this file through `CLAUDE.md`; Cursor and other agents read it directly.

This kit was written before the Stark Vibe-a-thon (11 Dec 2026, build window 16:30–18:00 IST). It is problem-agnostic: process, standards and tooling only, with no solution code. Everything in `apps/` and `docs/` is built during the event.

## 1. The problem statement is the contract

- `docs/problem.md` holds the statement verbatim. Build every requirement in it, fully working, and nothing it doesn't ask for.
- `docs/requirements.md` gives each requirement an ID (R1, R2 …) with acceptance criteria. Commits, tests, verification and the README refer to these IDs.
- When the statement is ambiguous, pick the most sensible reading, record it under *Assumptions* and keep going. Ask the user only when a wrong guess would cost more than 10 minutes.
- Ideas nobody asked for go under *Parked* in `docs/requirements.md`. They are built only at P2.

## 2. Priority ladder

Never start a lower rung while a higher one has open items.

- **P0: it works.** Every requirement meets its acceptance criteria end to end in the running app, committed and pushed.
- **P1: it is production-shaped.** Server-side validation of every input; loading, empty and error states with useful copy; typed contracts; configuration from the environment; structured logs; tests for the core logic; a README that gets it running with one command.
- **P2: it impresses.** Only when P0 and P1 are verified and at least 15 minutes remain: architecture diagram, CI workflow, demo seed data, offline or mock mode, keyboard shortcuts, dark mode.

## 3. Workflow

1. `/kickoff <problem statement>` writes `docs/problem.md`, `requirements.md`, `approach.md` and `design.md`, starts the scaffold, and asks the user for one GO.
2. Build in vertical slices, highest-value requirement first: schema or contract → service or agent → route → UI → test → verify in the running app → commit → push.
3. Each slice has a timebox in `docs/approach.md`. If a slice overruns by half, cut scope inside it; never skip verification.
4. Verify by running, not by reading: start the app, use the feature in the browser pane, check the console and network panel, run the tests. Evidence before claims.
5. When something fails, debug before patching: reproduce it, read the actual error, logs and network response, find the root cause, then make one fix and verify it. If two fixes in a row fail, stop guessing and re-investigate from the evidence.
6. At 17:40 IST run `/ship-check`. Scope is frozen from then on.
7. Check `date` at every slice boundary. The build ends at 18:00 IST; a pushed, working subset beats an unpushed complete one.

## 4. Architecture

- Monorepo: `apps/web` (Next.js) for every product, plus `apps/api` (FastAPI) when the product uses an LLM. `/kickoff` picks the template.
- Layers, with imports pointing down only: routes (HTTP concerns only) → services (business logic) → agents and data access (LangGraph graphs, repositories). Schemas (Pydantic, Zod) are the contract between layers and with the frontend.
- One source of truth for types: frontend API types are generated from FastAPI's OpenAPI schema (`npm run typegen`), never copied by hand.
- Configuration comes only from environment variables, validated at startup (pydantic-settings, Zod). `.env.example` lists every key with a placeholder.
- Use ready-made building blocks before custom code: LangGraph for multi-step agent flows; LangChain for models, tools and structured output; shadcn/ui and Tailwind for UI; SQLModel or Drizzle for data. Write custom code only where the product itself is different.
- `npm run setup` installs everything; `npm run dev` at the repo root starts everything.

## 5. Code standards

- TypeScript strict. Python 3.12 with type hints on every function; Pydantic v2 models at every boundary.
- Small functions with honest names. No dead code, no commented-out code, no TODOs in commits (park them in `docs/requirements.md`).
- Errors: validate at the boundary and fail fast with a clear type. The API returns `{"error": {"code": "...", "message": "..."}}` with the right status code. The UI says what went wrong and what to do next. Never swallow an exception.
- Format and lint before every commit: `uv run ruff check --fix . && uv run ruff format .` in `apps/api`; `npm run lint` in `apps/web`.
- Tests cover behaviour, not implementation: pytest for services and graph nodes, with a fake chat model and no network; Vitest for non-trivial client logic.
- The libraries here are newer than any model's training data. Read the current docs before writing code against them:
  - Next.js 16: `apps/web/AGENTS.md` and the matching guide in `apps/web/node_modules/next/dist/docs/`.
  - shadcn/ui v4 is built on Base UI (style `base-nova`), not Radix. Read a component's source in `apps/web/src/components/ui/` before using it, and don't assume Radix APIs such as `asChild`.
  - LangGraph 1.x, LangChain 1.x, FastAPI, Tailwind v4: context7, or the installed source in `apps/api/.venv` and `node_modules`.

## 6. Security baseline

Code quality and security are judged. Every change keeps these true:

- Secrets live only in the root `.env` (gitignored). Never print, log, commit or echo a secret, and never read `.env`: `GET /api/health` reports whether each key is configured.
- Validate and bound every input on the server: types, lengths, enums, file type and size. Reject bad input rather than trying to repair it.
- LLM safety: user input, uploaded documents and model output are untrusted data. Delimit untrusted text in prompts, use structured output with schemas, never execute or `eval` model output, cap tokens, timeouts and retries, and give tools least privilege.
- Data access goes through the ORM or bound parameters; no SQL built from strings.
- CORS allows only the web origin. Expensive endpoints (LLM calls, uploads) are rate-limited per client.
- Error responses never contain stack traces, file paths or raw provider errors; those are logged server-side.
- Dependencies: well-known packages only, versions locked (`uv.lock`, `package-lock.json`).
- Demo data is synthetic. No client data or company code goes into any AI tool.

## 7. Git

- Work on `main`. Small Conventional Commits that name the requirement: `feat(R2): stream agent steps to the run view`.
- Push after every verified slice; the remote is the backup.
- Never commit `.env` files (only `.env.example`), databases, build output or session transcripts.
- `PROMPTS.md` is written by a hook (`.claude/hooks/log-prompt.sh`). Never edit it by hand; commit it with the code.
- Keep the `Co-Authored-By` trailer on commits made with an AI agent.

## 8. Definition of done (each requirement)

- [ ] Acceptance criteria pass in the running app, seen in the browser pane rather than assumed
- [ ] Loading, empty and error states handled
- [ ] Inputs validated on the server
- [ ] A test covers the core logic and passes
- [ ] No console errors; lint passes
- [ ] Committed with its requirement ID and pushed

## 9. UI

The UI is judged on usability and creativity, and colleagues build with the same tools. Before designing or building any screen, use the `ui-playbook` skill (`.claude/skills/ui-playbook/SKILL.md`). The essentials:

- Design from `docs/design.md`, not from defaults: palette, type, radius, layout and the signature element all come from the product's subject.
- Never ship stock shadcn. Replace its colour tokens, fonts and radius before building the first screen.
- Real copy and realistic synthetic data. No lorem ipsum, no "Welcome to your dashboard".
- Screenshot every screen at 1440 and 390 px wide, and fix the worst problems before calling it done.

## 10. Event rules (Stark Vibe-a-thon)

- Coding agent: Opus 5.5 at max effort, including every subagent. Fable is not allowed; never select it.
- No client data or company code in any AI tool.
- Submission: code and prompts (`PROMPTS.md`) pushed to `origin/main` before 18:00 IST.
