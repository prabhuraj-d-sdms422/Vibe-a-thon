---
description: Start the build from the problem statement - requirements, approach, design, scaffold, then build
argument-hint: <paste the full problem statement>
---

# Kickoff

The problem statement, verbatim:

<problem_statement>
$ARGUMENTS
</problem_statement>

If the statement above is empty, ask the user to paste it and stop. Otherwise start at once. Follow AGENTS.md throughout, work in parallel wherever steps don't depend on each other, and don't recap.

## 0. Start

1. One Bash call: `date`, and if the repo has no commits yet, commit the kit on its own, tag it and push it:

   ```bash
   date; git rev-parse -q --verify HEAD >/dev/null || { git add -A -- . ':!PROMPTS.md' && git commit -q -m "chore: add AI build kit prepared before the event" -m "Process and tooling only: AGENTS.md, CLAUDE.md and the .claude commands, skill, hook and settings. Problem-agnostic, written before 16:30 IST, no solution code." && git tag kit && git push -u origin main --tags; }
   ```

2. Pick the template (see Templates below) and start the scaffold in the background: `bash .claude/scripts/scaffold.sh a` (or `b`). It runs the official CLIs and installs dependencies from a warm cache in a minute or two, and it writes no application code. Write the docs while it runs.

## 1. Understand (about 6 minutes)

Write `docs/problem.md`: the statement verbatim, nothing added.

Write `docs/requirements.md`:

- **Summary:** the problem in two sentences: who it is for, and what success looks like for them.
- **Requirements:** R1 to Rn, one per stated need (split compound sentences). For each: the requirement in the statement's own words; *Acceptance:* one to three checks someone could perform in the running app; *Priority:* P0 if stated, P1 if implied by "a working product".
- **Edge cases:** the inputs and situations that would break a naive version: empty, huge, malformed, duplicate, adversarial, a slow or failing LLM.
- **Assumptions:** each ambiguity, the reading chosen and why.
- **Out of scope:** the tempting things the statement does not ask for.
- **Parked:** empty for now; ideas land here during the build.

Write `docs/approach.md`:

- **Solution:** one paragraph.
- **Stack:** the template and one line on why; anything added to it and why.
- **Architecture:** a mermaid diagram of components and data flow. For AI products, a second diagram of the LangGraph graph: nodes, edges, state fields.
- **Data model:** entities and fields.
- **API contract:** each endpoint with method, path, request, response and errors; for streaming, the event types and their payloads.
- **AI design** (if any): the model (set by environment), the job of each prompt, tools, structured outputs, guardrails, and what happens when the model fails or is slow.
- **Key decisions:** three to five lines of decision, reason, alternative rejected.
- **Build order:** vertical slices mapped to requirement IDs, each with a timebox, every P0 slice done by 17:30.
- **Risks:** the top three and the fallback for each.
- **Demo:** the 90-second path a judge will see, step by step.

## 2. Design (about 5 minutes)

Use the `ui-playbook` skill together with the `frontend-design` skill, and write `docs/design.md` exactly as the playbook's design pass describes. Run its genericness review and fix the doc before writing any UI code.

## 3. GO

Show the user at most 12 lines: requirement IDs and titles, the stack, the signature element, the build order with timeboxes, and the riskiest assumption. Then ask one AskUserQuestion with the options "Go" and "Change something". Apply any change to the docs before continuing.

## 4. Foundation (about 8 minutes)

Wait for the scaffold to finish (fix and rerun it if it failed), then:

- Root files: `.env.example` (every key, with placeholder values and a comment each), the product name in the root `package.json`, a `README.md` skeleton.
- Template A: the `apps/api/app` package: `main.py` (app factory, CORS from settings, error handlers returning the `{"error": ...}` shape, routers), `core/config.py` (pydantic-settings reading the root `.env`, which is `../../.env` from `apps/api`), `GET /api/health`, pytest and ruff configuration in `pyproject.toml`.
- Design tokens and fonts from `docs/design.md` (playbook §1, "Tokens before screens"), the page title and favicon. Remove the starter page content.
- `npm run dev` starts cleanly: open the app with preview_start `app` and check it loads without console errors; for Template A, check `/api/health` as well.
- Commit `chore: scaffold <stack> with design tokens` and push.

## 5. Build

Work through the build order in `docs/approach.md` slice by slice, as AGENTS.md §3 and the definition of done in §8 describe. Commit and push after each verified slice. Check `date` at every slice boundary and re-plan if behind. At 17:40 IST run `/ship-check`.

## Templates

**A: AI product.** The default whenever the problem involves an LLM: chat, agents, extraction, summarising, classification, recommendations, document understanding.

- `apps/web`: Next.js 16 (App Router, TypeScript strict, Tailwind v4, shadcn/ui v4). UI only; it talks to the API.
- `apps/api`: FastAPI, LangGraph and LangChain on Python 3.12 (uv), Pydantic v2, SQLite through SQLModel.
- API layout: `app/main.py`; `app/core/` (config, logging, errors); `app/api/routes/` (HTTP only); `app/schemas/` (the Pydantic contract); `app/services/` (logic); `app/agents/` (`graph.py` with the StateGraph, `state.py`, `nodes.py`, `prompts.py`, `tools.py`); `app/db/`; `tests/`.
- Models: `init_chat_model(settings.llm_model)`, so the provider is a setting (`LLM_MODEL=anthropic:<model>` or `openai:<model>`). Structured output with `.with_structured_output(<Pydantic model>)`. Timeouts and retries set on the model.
- Streaming: `POST /api/runs` returns server-sent events (sse-starlette) from `graph.astream(..., stream_mode=["updates", "messages"])`, with event types such as `step`, `token`, `result`, `error` and `done`. The web app reads them with `fetch` and a stream reader (EventSource can't POST) inside one `useRun` hook, and renders the steps with `trace`.
- `GET /api/health` returns `{"status": "ok", "llm_configured": true}` and never echoes a secret.
- Tests replace the model with LangChain's fake chat models; no network in tests.
- Root scripts (written by the scaffold): `dev` (web on :3000, API on :8000), `setup`, `lint`, `test`, `typegen` (OpenAPI to `apps/web/src/lib/api-types.ts`; run it while the API is up).

**B: Non-AI product.** CRUD, workflow, tracking or dashboard problems with no model calls.

- `apps/web` only: Next.js 16 full-stack. `src/app` (routes, Server Components, Server Actions or Route Handlers); `src/server/` (services, `db/` with Drizzle and better-sqlite3, Zod schemas); `src/components/`; `src/lib/`. Vitest for services.
- Root scripts (written by the scaffold): `dev`, `setup`, `lint`, `test`.
