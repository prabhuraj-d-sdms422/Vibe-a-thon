@AGENTS.md

## Claude Code in this repo

- **Model:** Opus 5.5 at max effort for the session and for every subagent. Pass `model: "opus"` and `effort: "max"` on every Agent call. Never use Fable.
- **Commands:** `/kickoff <problem statement>` starts the build. `/ship-check` at 17:40 IST verifies, reviews and pushes.
- **Skills:** `ui-playbook` together with `frontend-design` before any UI work; `dataviz` before any chart. The superpowers process skills (brainstorming, writing-plans, test-driven-development, worktrees and the rest) are not used here, because `/kickoff` and `/ship-check` replace them. If they still load, skip them.
- **Docs:** check library APIs with context7, or the bundled docs listed in AGENTS.md §5, before writing code from memory.
- **Verify:** start the app with preview_start `app` (`.claude/launch.json`), use the feature in the browser pane, read console and network errors, and screenshot at 1440 and 390 px wide.
- **Parallel work:** once `docs/approach.md` fixes the API contract and the design tokens exist, slices that touch different directories may run in parallel subagents (for example `apps/api` and `apps/web`). Never put two writers in one directory. Brief each subagent with the requirement IDs, the contract and the files it owns; the main thread integrates and verifies.
- **Speed:** put independent tool calls in one message; run long installs and servers in the background; don't re-read files you just wrote; no recaps between steps.
- **Talking to the user:** short progress lines with the time. Ask only blocking questions, as a single multiple-choice question.
- **Output style:** concise. No "Insight" blocks or tutorials during the build.
