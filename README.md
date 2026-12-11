# Floorbook

Restaurant reservations and seating on one live floor plan. Guests book a time that really has a table; the host seats every party at the best table in two taps, turns tables, and quotes walk-ins an honest wait.

Built for the Stark Vibe-a-thon (11 Dec 2026). Problem statement: [docs/problem.md](docs/problem.md).

## Run it

Needs Node 22+ (tested on Node 24) and npm.

```bash
npm run setup   # installs apps/web dependencies
npm run dev     # http://localhost:3000
```

- **Host stand:** http://localhost:3000 (the live floor, today's bookings, the waitlist)
- **Guest booking:** http://localhost:3000/book

The SQLite database is created at `apps/web/data/floorbook.db` and filled with synthetic demo data on first start, relative to the current time, so the floor is busy whenever you open it. Delete that file and restart to reset the demo.

```bash
npm test        # Vitest: scheduling engine and services
npm run lint
```

If `better-sqlite3` fails to load on your machine, run `npm --prefix apps/web rebuild better-sqlite3`.

## What it does

| ID | Requirement | Where |
|---|---|---|
| R1 | Book online from times that really have a fitting table | `/book`, `POST /api/reservations` |
| R2 | Automatic best-fit table assignment, no double booking | `src/server/engine`, transaction in the booking service |
| R3 | Manage today's bookings: seat, cancel, no-show, phone bookings | Host stand, Today tab, New booking |
| R4 | Live floor plan with table states and turn rings | Host stand floor |
| R5 | Seat parties with a recommended table and a reason | Seat flow on the floor |
| R6 | Turn tables: party left, table reset, running-long alerts | Table panel |
| R7 | Walk-in waitlist with wait quotes from real turn times | Waitlist tab |
| P2 | Timeline: today as a reservation book, one row per table | Host stand, Timeline toggle |

Full acceptance criteria: [docs/requirements.md](docs/requirements.md).

## How it works

Every booking, seated party and table being reset is an **interval of time on a table**. One pure scheduling engine (`apps/web/src/server/engine`) answers every question from those intervals: which times a party can book, which table fits best, when a table will free up for a walk-in. The guest page and the host stand share it through a typed HTTP API, so the times offered, the table recommended and the wait quoted can't disagree. Design and decisions: [docs/approach.md](docs/approach.md); visual design: [docs/design.md](docs/design.md).

## Configuration

All optional; see [.env.example](.env.example): restaurant time zone, service hours, booking horizon, database path.

## Security notes

- Every input is validated on the server with Zod (lengths, formats, ranges); errors return `{"error":{"code","message"}}` without internals.
- Booking and waitlist endpoints are rate-limited per client IP.
- Data access goes through Drizzle with bound parameters.
- Phone numbers are masked in logs. All data is synthetic.
- No staff login: the host stand is meant for the restaurant's own device and network (see Out of scope in the requirements).
