# Floorbook

**Reservations and seating on one live floor plan.** Guests can only book times that really have a table; the host seats every party at the best table in two taps, turns tables, and gives walk-ins an honest wait.

![The host stand: live floor plan with turn rings and booking tags, today's bookings beside it](docs/screenshots/host-stand-1440.png)

## The problem

> Design a solution to improve restaurant table reservations and seating management ([docs/problem.md](docs/problem.md))

Most restaurants take bookings in one tool and seat guests from a paper chart or from memory. The result is double bookings, big tables given to small parties, vague waits for walk-ins, and a host who can't see what the room will look like in an hour. Floorbook puts the reservation book and the floor chart on one screen, driven by one scheduling engine.

## What it does

| | Requirement | How Floorbook meets it | Status |
|---|---|---|---|
| R1 | Book a table online | `/book` shows only the 15-minute times that have a table for the party size; confirmation code on success; the server rejects bad input with a message saying what to fix | PASS |
| R2 | Auto-assign tables, never double-book | Best fit (fewest empty seats, least dead time before the booking) chosen and re-checked inside a SQLite transaction; a race for the last table gives one booking and one "That time was just taken" | PASS |
| R3 | Manage the day's bookings | Today list in time order with late, seated, finished, cancelled and no-show states; seat, cancel, no-show; phone bookings from "New booking" | PASS |
| R4 | Live floor plan | The room drawn to shape; each table free, reserved soon, seated (a ring fills as the meal progresses), running long, or needs reset; refreshes every 10 s | PASS |
| R5 | Seat parties with a recommended table | "Seat" dims tables that can't take the party and lights the best one with a reason ("Their booked table. Seats 4, free until 18:30"); any other table can be picked, and a clash with a later booking needs an explicit "Seat anyway" | PASS |
| R6 | Turn tables | Party left, then Table reset; running-long tables turn red | PASS |
| R7 | Walk-in waitlist with honest quotes | Quotes come from a simulation of the queue against real table turn times and upcoming bookings, not from a guess | PASS |
| P2 | Timeline | The day as a reservation book: one row per table, every booking and seated party as a bar, a "now" line; tap a booking to seat it | PASS |

How each check was performed: [docs/verification.md](docs/verification.md). Acceptance criteria and edge cases: [docs/requirements.md](docs/requirements.md).

| Seat flow | Timeline | Guest booking on a phone |
|---|---|---|
| ![Seat flow with the recommended table lit](docs/screenshots/seat-flow-1440.png) | ![Timeline of today by table](docs/screenshots/timeline-1440.png) | ![Guest booking at 390 px](docs/screenshots/book-390.png) |

## How it works

Every booking, seated party and table being reset is **an interval of time on one table**. A small, pure scheduling engine answers every question from those intervals: which times a party of 4 can book on Saturday, which table this party should get, when a table for 6 will free up. The guest page and the host stand both go through it, so the times offered, the table recommended and the wait quoted can't disagree.

```mermaid
flowchart LR
  subgraph Browser
    Book["/book: guest booking"]
    Host["/: host stand (floor, timeline, today, waitlist)"]
  end
  subgraph "Next.js 16 server (apps/web)"
    Routes["Route handlers src/app/api\nZod validation, {error:{code,message}}, rate limits"]
    Services["Services src/server/services\nbooking, seating, waitlist, floor (transactions)"]
    Engine["Engine src/server/engine (pure)\navailability, assignTable, recommendNow, quoteWaits, tableState"]
    Repo["Drizzle schema + queries src/server/db"]
  end
  DB[(SQLite)]
  Book --> Routes
  Host -- "poll /api/floor every 10 s, POST actions" --> Routes
  Routes --> Services --> Engine
  Services --> Repo --> DB
```

```mermaid
flowchart TB
  R["Booked reservation: start → start + expected time"] --> I["Busy intervals per table, per day"]
  W["Seated party: seated → expected finish (or now, if running long)"] --> I
  N["Table needing reset: now → now + 10 min"] --> I
  I --> A["availability: slots with a fitting table"]
  I --> T["assignTable: best fit or 409"]
  I --> Q["quoteWaits: queue simulation"]
  I --> S["tableState: what the floor shows"]
```

Expected dining time comes from party size (2: 75 min, 4: 90, 6: 105, 8: 120). The full design, data model and API contract are in [docs/approach.md](docs/approach.md); the visual design (palette from the host stand's leather book, laminated floor chart and brass table markers) is in [docs/design.md](docs/design.md).

## Run it

Prerequisites: **Node 22 or newer** (tested on Node 24) and npm. No API keys, no Python, no external services.

```bash
npm run setup   # installs apps/web dependencies
npm run dev     # starts Next.js on http://localhost:3000
```

- **Host stand:** http://localhost:3000
- **Guest booking:** http://localhost:3000/book

The SQLite database is created at `apps/web/data/floorbook.db` and filled with synthetic demo data on first start, relative to the current time, so the floor is busy whenever you open it. To reset the demo, stop the server, delete `apps/web/data/`, and start again. Configuration is optional: see [.env.example](.env.example) (time zone, service hours, booking horizon).

If `better-sqlite3` fails to load, run `npm --prefix apps/web rebuild better-sqlite3`.

## Quality

- **Tests:** `npm test` runs 35 Vitest tests: the scheduling engine (best fit, overlaps, availability, wait quotes, table states, recommendations), the services against a real SQLite database with a fixed clock (booking, race, duplicate, cancel, seat, leave, reset), the rate limiter, the request contract and date helpers. `npm run lint` and `npm --prefix apps/web run typecheck` are clean. CI runs all three on every push ([.github/workflows/ci.yml](.github/workflows/ci.yml)).
- **Security:** every input is validated on the server with the shared Zod contract (types, lengths, formats, ranges, path parameters); names reject markup; errors are `{"error":{"code","message"}}` without stack traces; booking and waitlist endpoints are rate-limited per client; data access is Drizzle with bound parameters; phone numbers are masked in logs; all data is synthetic.
- **Key decisions:**
  - One interval model for bookings, seatings and resets, so availability, recommendations and quotes can't contradict each other.
  - A deterministic engine instead of an LLM: fitting parties to tables has an exact answer, and it must be instant and explainable.
  - Assignment is re-checked inside a transaction, so the client's view of availability is never trusted.
  - Route handlers with an explicit HTTP contract (not Server Actions), shared by the guest page, the host stand and the tests.
  - Polling every 10 s instead of WebSockets: simpler and reliable for one host stand.

## How AI was used

Built in the 90-minute window with **Claude Code on Opus 5.5 at max effort** (including every subagent), driven by this repo's kit:

- **[AGENTS.md](AGENTS.md)** sets the rules: the statement is the contract, the priority ladder (works, then production-shaped, then impressive), layered architecture, the security baseline and the definition of done.
- **`/kickoff`** turned the one-line statement into [requirements](docs/requirements.md) with IDs and acceptance criteria, an [approach](docs/approach.md) with the API contract and timeboxed slices, and a [design](docs/design.md) from the **`ui-playbook`** skill (with a genericness review), then asked for one GO.
- **Parallel subagents:** once the contract (`src/shared/contract.ts`) was fixed, one subagent built the engine, services, API and tests while the main thread built the UI, each owning separate directories.
- **Live verification in the browser pane:** every flow was used in the running app and screenshotted at 1440 and 390 px; acceptance checks were also scripted against the API ([verification](docs/verification.md)).
- **`/ship-check`** ran three review subagents in parallel (correctness, security, design) before the final push.
- **Prompt log:** a `UserPromptSubmit` hook ([.claude/hooks/log-prompt.sh](.claude/hooks/log-prompt.sh)) records every prompt with secrets and emails redacted: [PROMPTS.md](PROMPTS.md). Project settings ([.claude/settings.json](.claude/settings.json)) pin Opus for the session and subagents and deny reading `.env` files.

## Limitations and next steps

- **No staff login.** The host stand assumes the restaurant's own device and network; roles and sign-in are the first thing to add before real use.
- **Single dining room, fixed layout.** No floor-plan editor, no table joining for parties of 9+.
- **No messaging.** Confirmations are on screen only; SMS reminders would cut no-shows.
- **Polling, single process.** The in-memory rate limiter and 10-second polling suit one restaurant on one server.
- Next: floor "time travel" (scrub the floor to 20:00 using the same intervals), reminders, and turn-time learning from real seat-to-leave durations.
