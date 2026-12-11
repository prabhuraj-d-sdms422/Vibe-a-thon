# Verification

Checked on 11 Dec 2026 at 16:50–16:57 IST against the running app (`npm run dev`, http://localhost:3000) with freshly seeded demo data. Two kinds of evidence: actions in the browser (the host stand and `/book`), and a scripted pass over the HTTP API covering the acceptance criteria and edge cases in [requirements.md](requirements.md).

| ID | Requirement | Result | Evidence |
|---|---|---|---|
| R1 | Book a table online | PASS | `/book`: party 8, today → 17:00–19:45 struck through (L1 held by Iyer at 18:00), booked 20:00 → confirmation FB-4QKE, visible on the host stand. API: 44 slots for tomorrow; empty name, party 9, bad phone, 23:30, a past time and 31 days ahead each → 422 with a message saying what to fix; malformed JSON → 400. |
| R2 | Auto-assign tables, never double-book | PASS | Party of 2 placed on W1 (a 2-top). Two parties of 8 submitted at once for the last fitting table (L1, 21:45) → one 201, one 409 `slot_taken`; 21:45 for 8 then shows unavailable. The same phone at the same time again → 409 `duplicate`. |
| R3 | Manage the day's bookings | PASS | Host stand "Today" lists bookings by time; Mehta shows "24 min late". Cancel → 200 and the slot is bookable again; no-show on a cancelled booking → 409 `invalid_transition`. "New booking" sheet takes phone bookings with the same form. |
| R4 | Live floor plan | PASS | Floor shows 13 tables in all five states (free, reserved soon, seated with turn ring, running long, needs reset) with a legend. A booking made in another tab appeared on the floor at the next 10-second poll. |
| R5 | Seat with a recommended table | PASS | "Seat" on Mehta dims tables that can't take 4 and lights M3 with a brass halo: "Their booked table. Seats 4, free until 18:30". Seated → table turns green. Choosing B2 for Okafor warned "Booked at 17:30 for Kapoor, 5" and the server answered 409 `upcoming_booking` → "Seat anyway at B2". Occupied table → 409 `table_busy`; party of 6 at a 2-top → 409 `too_small`. |
| R6 | Turn tables | PASS | M4 (running long, 106 of 90 min, shown red) → "Party left" → hatched "Needs reset" → "Table reset" → free. API: seat 201 → leave 200 (`needs_reset`) → reset 200 (`free`). |
| R7 | Walk-in waitlist with honest quotes | PASS | Party of 2 quoted 0 min (a 2-top is free); party of 6 quoted 120 min, because B1 goes to the party of 5 ahead in the queue, B2 is booked at 17:30 and L1 at 18:00. Toast: "About 2 h. Position 3 in line." Remove → 204. |
| P2 | Timeline of the day by table | PASS | Toggle "Timeline": one row per table, bookings as brass bars, seated parties green, running long red, a "now" line; tapping a booking bar starts its seat flow on the floor. |

## Checks

- `npm test`: 5 files, 35 tests pass (scheduling engine, services against SQLite with a fixed clock, rate limiter, request contract, date helpers).
- `npm run lint`: clean. `tsc --noEmit`: clean.
- Browser console: no errors on `/` or `/book` during the flows above.
- Screens at 1440 and 390 px: [screenshots/](screenshots/).
