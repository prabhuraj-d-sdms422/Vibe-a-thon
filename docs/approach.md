# Approach

## Solution

Floorbook merges the reservation book and the floor chart into one surface. Every booking, seated party, table being reset and walk-in quote is modelled the same way: an **interval of time on a specific table**. A small, pure scheduling engine answers every question from those intervals: which times can a party of 4 book on Saturday, which table should this party get, when will a table for 6 free up. The guest booking page and the host stand both call that engine through a typed HTTP API, so the times a guest is offered, the table a host is recommended and the wait a walk-in is quoted can never disagree. The host stand is a live floor plan of the room, polled every 10 seconds, with tonight's bookings and the waitlist beside it.

## Stack

- **Template B: Next.js 16 full-stack** (App Router, TypeScript strict, Tailwind v4, shadcn/ui v4 on Base UI), **Drizzle ORM + better-sqlite3**, **Zod**, **Vitest**.
- Why not an LLM: fitting parties to tables over time is a constraint problem with an exact answer. A deterministic engine is instant, testable and explainable ("seats 4, free until 21:15"); an LLM would add latency, cost and wrong answers to the one thing that must be right. AI tooling was used to build it (Claude Code, prompts in `PROMPTS.md`), not inside it.
- Nothing added to the template beyond `motion` (already installed) for the one seating animation.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    Book["/book (guest booking)"]
    Host["/ (host stand: floor plan, tonight, waitlist)"]
  end
  subgraph "Next.js server (apps/web)"
    Routes["Route handlers src/app/api/**\nZod-validate, map errors to {error:{code,message}}"]
    RL["Rate limiter (per IP)"]
    Services["Services src/server/services\nbooking, seating, waitlist, floor"]
    Engine["Engine src/server/engine (pure)\nintervals, availability, assignTable, recommend, quoteWait, tableState"]
    Repo["Repositories src/server/db\nDrizzle schema + queries"]
    Clock["Clock: now in RESTAURANT_TZ"]
  end
  DB[(SQLite data/floorbook.db)]
  Book -- fetch --> Routes
  Host -- "poll GET /api/floor every 10 s, POST actions" --> Routes
  Routes --> RL
  Routes --> Services
  Services --> Engine
  Services --> Repo
  Services --> Clock
  Repo --> DB
```

Imports point down only: routes → services → engine and repositories. The engine imports nothing but types and config; it is where the logic is and where the tests are.

### The interval model

```mermaid
flowchart TB
  R["Booking (booked or seated)\n[start, start + expected)"] --> I["Busy intervals per table, for a date"]
  W["Walk-in seating (open)\n[seatedAt, seatedAt + expected), extended to now + 5 if running long"] --> I
  N["Table needs reset\n[now, now + 10)"] --> I
  I --> A["availability(date, party): slots with a fitting table"]
  I --> T["assignTable(date, start, party): best fit or null"]
  I --> Q["quoteWait(party, queue): earliest start for each queued party"]
  I --> S["tableState(now): free / reserved soon / seated / running long / needs reset"]
```

Best fit: among tables with `minSeats ≤ party ≤ seats` and no overlap with `[start, start + expected)`, pick the fewest empty seats, then the least idle gap before the new interval (packs the evening tightly, keeps long free runs for later bookings), then the table label.

## Data model

| Entity | Fields |
|---|---|
| `dining_tables` | `id` int pk, `label` text unique (W1, M3, B1, L1), `seats` int, `minSeats` int, `shape` enum round/square/booth/long, `zone` enum window/main/booth, `x` `y` `w` `h` real (floor-plan units, 1000 × 620 viewBox) |
| `reservations` | `id` text pk (uuid), `code` text unique (FB-7K2Q), `guestName` text ≤ 60, `phone` text, `partySize` int 1–8, `date` text YYYY-MM-DD, `startMin` int (minutes after midnight), `durationMin` int, `tableId` int fk, `status` enum booked/seated/completed/cancelled/no_show, `notes` text ≤ 280, `createdAt` int ms |
| `seatings` | `id` text pk, `tableId` int fk, `partySize` int, `guestName` text, `source` enum reservation/walk_in/waitlist, `reservationId` text null fk, `seatedAt` int ms, `expectedMin` int, `leftAt` int ms null, `clearedAt` int ms null |
| `waitlist` | `id` text pk, `guestName` text, `phone` text, `partySize` int, `joinedAt` int ms, `quotedMin` int, `status` enum waiting/seated/removed |

Indexes: `reservations(date, tableId)`, `reservations(date, status)`, `seatings(tableId, clearedAt)`.

## API contract

All bodies are JSON. Errors: `{"error": {"code": "...", "message": "..."}}` with 400 (malformed), 404 (not found), 409 (conflict), 422 (validation), 429 (rate limited), 500 (unexpected, message generic). Times are `HH:MM` strings on the wire, dates `YYYY-MM-DD`.

| Method & path | Request | Response | Errors |
|---|---|---|---|
| `GET /api/health` | | `{status:"ok", db:true, now:"2026-12-11T19:42"}` | |
| `GET /api/availability?date&party` | query: date, party 1–8 | `{date, party, slots:[{time:"19:30", available:true}]}` | 422 bad date/party/closed day |
| `POST /api/reservations` | `{guestName, phone, partySize, date, time, notes?}` | 201 `{reservation:{id, code, guestName, partySize, date, time, tableLabel, status}}` | 422 validation / past / closed; 409 `slot_taken`, `duplicate`; 429 |
| `GET /api/floor` | | `{now:{date, time}, tables:[TableView], bookings:[BookingView], waitlist:[WaitlistView], stats:{seatedCovers, totalSeats, bookingsLeft}}` | |
| `PATCH /api/reservations/:id` | `{status:"cancelled" \| "no_show"}` | `{reservation}` | 404; 409 `invalid_transition` |
| `GET /api/recommendation?party&reservationId?` | | `{best:{tableId, label, reason} \| null, options:[{tableId, label, fits, warning?}]}` | 422 |
| `POST /api/seatings` | `{tableId, partySize, guestName, reservationId?, waitlistId?, force?}` | 201 `{seating}` | 409 `table_busy`, `too_small`, `upcoming_booking` (needs `force`); 404; 422 |
| `POST /api/seatings/:id/leave` | | `{seating}` (table now needs reset) | 404; 409 |
| `POST /api/tables/:id/reset` | | `{table}` (free) | 404; 409 `not_needing_reset` |
| `POST /api/waitlist` | `{guestName, phone, partySize}` | 201 `{entry:{id, quotedMin, position}}` | 422; 429 |
| `DELETE /api/waitlist/:id` | | 204 | 404 |

`TableView` = `{id, label, seats, shape, x, y, w, h, state: "free"|"reserved_soon"|"seated"|"running_long"|"needs_reset", party?:{name, size, seatedAt, expectedMin, elapsedMin}, next?:{time, name, size}}`.

## Key decisions

- **One interval model for bookings, seatings and resets** → availability, recommendations and wait quotes can't contradict each other. Rejected: separate "reservation slots" and "table status" tables, which is how double-booking happens.
- **Minutes-after-midnight in the restaurant time zone** for booking times, epoch ms for live events → no time-zone library, trivial comparisons, testable with a fixed clock. Rejected: Date objects everywhere.
- **Assignment re-checked inside a SQLite transaction** at insert → the race for the last table resolves to one booking and one 409. Rejected: trusting the availability the client saw.
- **Route handlers, not Server Actions,** for every mutation → an explicit HTTP contract with status codes that the guest page, the host stand and tests share. Rejected: Server Actions, which hide status codes and are harder to rate-limit.
- **Polling every 10 s** for the live floor → simple and reliable on a local demo. Rejected: WebSockets/SSE, more moving parts for little gain at one host stand.

## Build order

| Slice | Requirements | Timebox (IST) |
|---|---|---|
| Foundation: tokens, fonts, Drizzle schema, seed relative to now, health | | 16:45–16:55 |
| S1 Engine + booking: interval engine with tests, availability, booking API, `/book` page | R1, R2 | 16:55–17:10 |
| S2 Live floor + tonight's book: `/api/floor`, floor plan SVG, bookings rail with cancel/no-show | R4, R3 | 17:10–17:20 |
| S3 Seating + turning: recommendation, seat flow on the floor, party left, table reset | R5, R6 | 17:20–17:30 |
| S4 Waitlist: quote engine, add/seat/remove | R7 | 17:30–17:37 |
| Ship check | all | 17:40–18:00 |

Engine and services (`src/server`) and UI (`src/app`, `src/components`) can be built by two agents in parallel once this contract exists.

## Risks

1. **Time handling bugs** (the floor looks wrong at the demo hour). Fallback: one `clock` module, seed data generated relative to now, engine tests with a fixed clock.
2. **better-sqlite3 native build on the judge's machine.** It loads here (Node 24); fallback: README notes `npm rebuild better-sqlite3`; the DB file is created and seeded on first request, so no migration step can be forgotten.
3. **Scope overrun.** Cut line: R7 waitlist quotes fall back to "next fitting table frees at" without queue simulation; the floor keeps five states but drops the turn ring animation.

## Demo (90 seconds)

1. Open `/`: the floor is live: green tables with turn rings filling, a brass tag "19:30 Mehta, 4" on M3, one slate table needing reset, one red table running long.
2. In Tonight, Mehta is late → **Seat**. The floor dims tables that don't fit and lights the recommended table: "M5 seats 4, free until 21:45". **Seat Mehta at M5**: the table fills green and its ring starts.
3. Click the slate table → **Table reset** → it's free. Click a seated table → **Party left**.
4. Waitlist → add a walk-in party of 6 → quoted "about 25 min, 1st in line" because booth B1 is due to finish at 20:05.
5. Open `/book` in a new tab: party 4, today → 20:00 is greyed out (full), book 20:15 → confirmation code. Back on the host stand it appears in Tonight and as a brass tag on its table within 10 s.
6. Submit the same last slot twice from two tabs: the second gets "That time was just taken".
