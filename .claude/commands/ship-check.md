---
description: Final verification, parallel reviews, README and push (run at about 17:40 IST)
---

# Ship check

Run `date`. Scope is frozen: from here on only fixes, docs and the push.

## 1. Verify every requirement

Start the app (preview_start `app`). For each requirement in `docs/requirements.md`, perform its acceptance checks in the running app and write `docs/verification.md`: a table of ID, requirement, PASS or FAIL, and one line of evidence. Run `npm run lint` and `npm run test`. Save screenshots of the main screens at 1440 px and 390 px wide to `docs/screenshots/`; the README uses them.

A FAIL outranks everything below: fix it, verify it again, commit.

## 2. Reviews in parallel

In one message, start three subagents with `model: "opus"` and `effort: "max"`. Give each the review range `kit..HEAD` (`git diff kit..HEAD`; if the `kit` tag is missing, use the root commit) and `docs/requirements.md`. Each returns at most eight findings ranked by severity, each with `file:line`, the problem, a concrete failure scenario and the fix. Reviewers read and report; they don't edit files.

1. **Correctness:** bugs, unhandled errors, edge cases from `docs/requirements.md` that break, contract mismatches between `apps/api` and `apps/web`, dead code.
2. **Security:** AGENTS.md §6 point by point, plus secrets in code or history, SQL and prompt injection, unsafe handling of uploads and model output, CORS, rate limits, leaked error details, risky dependencies.
3. **Design:** read the screenshots in `docs/screenshots/` and `docs/design.md`, and critique them against the `ui-playbook` skill (§2, §3, §7). The most visible problems come first.

While they run, write the README.

## 3. README.md

Written for a judge who has five minutes:

1. Product name and a one-line pitch, then the main screenshot.
2. **The problem**, in two or three lines, linking `docs/problem.md`.
3. **What it does:** a table of requirement, how the product meets it, and status, linking `docs/verification.md`.
4. **How it works:** the architecture diagram, and for AI products the agent graph, from `docs/approach.md`.
5. **Run it:** prerequisites (Node 20+, Python 3.12, uv), `cp .env.example .env` and which key to set, `npm run setup`, `npm run dev`, and the URLs.
6. **Quality:** the tests and how to run them, the security measures in place, the key decisions.
7. **How AI was used:** Claude Code on Opus 5.5 at max effort, with this repo's kit: the AGENTS.md rules, `/kickoff` and `/ship-check`, the `ui-playbook` skill, the prompt-logging hook with redaction, the project settings, parallel review subagents, and live verification in the browser pane. Link `PROMPTS.md`.
8. **Limitations and next steps:** honest and short.

## 4. Fix, then push

- Fix every high-severity finding that fits in the time left, and verify again what you touched. Record the rest under *Known limitations* in the README.
- Final checks: `git status` shows only intended files; no `.env`, database or build output is staged; `PROMPTS.md` exists and has entries.
- Commit (`fix(...)` commits for fixes, then `docs: README, verification and screenshots`), push to `origin main`, and confirm with `git log origin/main -1`.
- Tell the user, in at most 10 lines: what passed, what is known to be limited, and the demo script from `docs/approach.md`.
