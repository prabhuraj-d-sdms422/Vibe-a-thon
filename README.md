# Floorbook

**Reservations and seating on one live floor plan.** Guests book a time that really has a table, and can pick their own table on a map of the room. The host seats every party at the best table in two taps, turns tables, and gives walk-ins an honest wait. The manager sees the whole day at a glance. Every screen works in English and Hindi, and an AI assistant ("Ask Floorbook") answers guests and staff in either language.

![The host stand: live floor plan with turn rings and booking tags, today's bookings beside it](docs/screenshots/host-stand-1440.png)

## The problem

> Design a solution to improve restaurant table reservations and seating management ([docs/problem.md](docs/problem.md))

Most restaurants take bookings in one tool and seat guests from a paper chart or from memory. The result is double bookings, big tables given to small parties, vague waits for walk-ins, and a host who can't see what the room will look like in an hour. Floorbook puts the reservation book and the floor chart on one screen, driven by one scheduling engine.

## What it does

| | Requirement | How Floorbook meets it | Status |
|---|---|---|---|
| R1 | Book a table online | `/book` shows only the 15-minute times that have a table for the party size; confirmation code on success; the server rejects bad input with a message saying what to fix | PASS |
| R2 | Auto-assign tables, never double-book | Best fit (fewest empty seats, least dead time before the booking) chosen and re-checked inside a SQLite transaction; a race for the last table gives one booking and one "That time was just taken" | PASS |
| R3 | Manage the day's bookings | Today list in time order with late, seated, finished, cancelled and no-show states; seat, cancel, no-show; phone bookings go through the same guest page at `/book` | PASS |
| R4 | Live floor plan | The room drawn to shape; each table free, reserved soon, seated (a ring fills as the meal progresses), running long, or needs reset; refreshes every 10 s | PASS |
| R5 | Seat parties with a recommended table | "Seat" dims tables that can't take the party and lights the best one with a reason ("Their booked table. Seats 4, free until 18:30"); any other table can be picked, and a clash with a later booking needs an explicit "Seat anyway" | PASS |
| R6 | Turn tables | Party left, then Table reset; running-long tables turn red | PASS |
| R7 | Walk-in waitlist with honest quotes | Quotes come from a simulation of the queue against real table turn times and upcoming bookings, not from a guess | PASS |
| + | Simple guest flow and receipt | `/book` asks one question per screen (guests, day, time, where to sit, details) with big buttons, shows only times that have a table, keeps earlier answers as tappable chips, and ends with a downloadable booking receipt (PNG, in the chosen language) | PASS |
| + | Restaurant page for guests | `/book` also shows the restaurant: photos of the dining room, dishes and bar (free-licence, from Unsplash), chef's specials, a menu with ₹ prices and veg/non-veg marks, and guest reviews with an average rating; guests can add their own rating and review (`GET/POST /api/reviews`, validated, rate-limited, same-origin only). Back and Next on every booking step | PASS |
| + | Pick your table on the map | After choosing a time, guests can switch from "Best table for you" to "Choose on the map": the real room, free tables in green, our pick haloed, taken tables dimmed. The pick is re-checked in the booking transaction (`409 table_taken`, never silently moved) | PASS |
| + | Manager dashboard | `/manager`: covers booked, walk-ins, seated now against capacity, late, no-shows and cancellations, waitlist; a "seats in use through the day" chart with capacity line, now marker and busiest half-hour; table use ranked | PASS |
| + | English and Hindi | A toggle on every screen; choice remembered on the device; Hindi set in Noto Sans Devanagari; server errors shown in the chosen language | PASS |
| + | AI assistant | "Ask Floorbook" on every screen. Guests ask in plain words ("Table for 4 on Saturday at 8?"); it checks real availability and proposes a time that fills the form for the guest to confirm. Staff ask "How full are we?" or "Who is late?" and it reads the live floor. Read-only tools; nothing is booked by the AI | PASS (needs an OpenRouter key) |
| P2 | Timeline | The day as a reservation book: one row per table, every booking and seated party as a bar, a "now" line; tap a booking to seat it | PASS |

How each check was performed: [docs/verification.md](docs/verification.md). Acceptance criteria and edge cases: [docs/requirements.md](docs/requirements.md).

| Guest picks a table | Manager dashboard | Host stand on a phone |
|---|---|---|
| ![Choosing a table on the map: our pick haloed, taken tables dimmed](docs/screenshots/book-map-1440.png) | ![Today at a glance: covers, seats in use through the day, table use](docs/screenshots/manager-1440.png) | ![Host stand at 390 px](docs/screenshots/host-stand-390.png) |

| Seat flow | Timeline | Guest booking on a phone |
|---|---|---|
| ![Seat flow with the recommended table lit](docs/screenshots/seat-flow-1440.png) | ![Timeline of today by table](docs/screenshots/timeline-1440.png) | ![Guest booking at 390 px](docs/screenshots/book-390.png) |

## Who uses it

| Role | Screen | Their one job |
|---|---|---|
| Guest | `/book` (phone first) | Get a table that really exists, in under a minute, in their language |
| Host | `/` host stand (tablet at the door) | Seat every party at the right table, turn tables, quote walk-ins |
| Manager | `/manager` | See how the day is going and where the pressure will be |

Large tap targets (40 px and up), 15 to 18 px text, plain words, one question per step and a Hindi option are there for guests who don't use apps much.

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

Prerequisites: **Node 22 or newer** (tested on Node 24) and npm. No Python and no other services. An API key is only needed for the optional AI assistant.

```bash
npm run setup   # installs apps/web dependencies
npm run dev     # starts Next.js on http://localhost:3000
```

- **Host stand:** http://localhost:3000
- **Guest booking:** http://localhost:3000/book
- **Manager:** http://localhost:3000/manager

**AI assistant (optional):** put `OPENROUTER_API_KEY=sk-or-v1-...` in a `.env` file at the repo root (gitignored), then restart `npm run dev`. The model defaults to `anthropic/claude-haiku-5.5` (fast, reliable tool calling); `OPENROUTER_MODEL` overrides it. Without a key the assistant says it is off and everything else works. `GET /api/health` shows `ai_configured` without revealing the key.

The SQLite database is created at `apps/web/data/floorbook.db` and filled with synthetic demo data on first start, relative to the current time, so the floor is busy whenever you open it. To reset the demo, stop the server, delete `apps/web/data/`, and start again. Configuration is optional: see [.env.example](.env.example) (time zone, service hours, booking horizon).

If `better-sqlite3` fails to load, run `npm --prefix apps/web rebuild better-sqlite3`.

## Quality

- **Tests:** `npm test` runs the Vitest suite: the scheduling engine (best fit, overlaps, availability, wait quotes, table states, recommendations), the services against a real SQLite database with a fixed clock (booking, race, duplicate, cancel, seat, leave, reset, table choice, per-phone limits, no-show timing, yesterday's waitlist), the dashboard maths, the AI tool loop with a stubbed model (tool round-trip, proposal, round cap, retries, 503 and 422), the rate limiter, the request contract and date helpers. `npm run lint` and `npm --prefix apps/web run typecheck` are clean. CI runs all three on every push ([.github/workflows/ci.yml](.github/workflows/ci.yml)).
- **Security:** every input is validated on the server with the shared Zod contract (types, lengths, formats, ranges, path parameters); names reject markup; errors are `{"error":{"code","message"}}` without stack traces; booking, waitlist and assistant endpoints are rate-limited per client, and one phone number can hold at most 2 bookings a day and 1 waitlist place; state-changing requests must be same-origin JSON (cross-site requests get 403, other content types 415, bodies over 16 KB 413) so a page on another site can't seat or cancel anything; the waitlist is capped at 50 parties; data access is Drizzle with bound parameters; phone numbers are masked in logs; all data is synthetic.
- **AI safety:** guest and staff text is untrusted and delimited in the prompt; the model only gets read-only tools (check availability, propose a booking, read the floor and today's bookings without phone numbers), each argument validated with Zod; a booking proposal is shown to the guest, who confirms it in the normal form; 20 s timeout, one retry, 500 output tokens, at most 4 tool rounds; provider errors are logged, never shown.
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
- **Parallel subagents:** once the contract (`src/shared/contract.ts`) was fixed, one subagent built the engine, services, API and tests while the main thread built the UI, each owning separate directories. Later, three ran at once (manager dashboard, OpenRouter assistant, host stand Hindi and review fixes) while the main thread built the table picker and the security fixes.
- **Live verification in the browser pane:** every flow was used in the running app and screenshotted at 1440 and 390 px; acceptance checks were also scripted against the API ([verification](docs/verification.md)).
- **`/ship-check`** ran three review subagents in parallel (correctness, security, design) before the final push.
- **Prompt log:** a `UserPromptSubmit` hook ([.claude/hooks/log-prompt.sh](.claude/hooks/log-prompt.sh)) records every prompt with secrets and emails redacted: [PROMPTS.md](PROMPTS.md). Project settings ([.claude/settings.json](.claude/settings.json)) pin Opus for the session and subagents and deny reading `.env` files.

## Limitations and next steps

- **No staff login.** The host stand and dashboard assume the restaurant's own device and network; `/api/floor` returns guest phone numbers to anyone who can reach it. Staff sign-in (or at least HTTP Basic on staff routes) is the first thing to add before real use.
- **Rate limits trust `X-Forwarded-For`.** Without a proxy that overwrites it, a client can rotate it; the per-phone limits are the backstop.
- **Single dining room, fixed layout.** No floor-plan editor, no table joining for parties of 9+.
- **No messaging.** Confirmations are on screen only; SMS reminders would cut no-shows.
- **Polling, single process.** The in-memory rate limiter and 10-second polling suit one restaurant on one server.
- Next: floor "time travel" (scrub the floor to 20:00 using the same intervals), reminders, and turn-time learning from real seat-to-leave durations.
