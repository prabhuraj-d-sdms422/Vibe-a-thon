# Verification

Checked on 11 Dec 2026 at 16:50–16:57 IST against the running app (`npm run dev`, http://localhost:3000) with freshly seeded demo data. Two kinds of evidence: actions in the browser (the host stand and `/book`), and a scripted pass over the HTTP API covering the acceptance criteria and edge cases in [requirements.md](requirements.md).

| ID | Requirement | Result | Evidence |
|---|---|---|---|
| R1 | Book a table online | PASS | `/book`: party 8, today → 17:00–19:45 struck through (L1 held by Iyer at 18:00), booked 20:00 → confirmation FB-4QKE, visible on the host stand. API: 44 slots for tomorrow; empty name, party 9, bad phone, 23:30, a past time and 31 days ahead each → 422 with a message saying what to fix; malformed JSON → 400. |
| R2 | Auto-assign tables, never double-book | PASS | Party of 2 placed on W1 (a 2-top). Two parties of 8 submitted at once for the last fitting table (L1, 21:45) → one 201, one 409 `slot_taken`; 21:45 for 8 then shows unavailable. The same phone at the same time again → 409 `duplicate`. |
| R3 | Manage the day's bookings | PASS | Host stand "Today" lists bookings by time; Mehta shows "24 min late". Cancel → 200 and the slot is bookable again; no-show on a cancelled booking → 409 `invalid_transition`. Phone bookings are made on `/book` (the host stand has staff work only). |
| R4 | Live floor plan | PASS | Floor shows 13 tables in all five states (free, reserved soon, seated with turn ring, running long, needs reset) with a legend. A booking made in another tab appeared on the floor at the next 10-second poll. |
| R5 | Seat with a recommended table | PASS | "Seat" on Mehta dims tables that can't take 4 and lights M3 with a brass halo: "Their booked table. Seats 4, free until 18:30". Seated → table turns green. Choosing B2 for Okafor warned "Booked at 17:30 for Kapoor, 5" and the server answered 409 `upcoming_booking` → "Seat anyway at B2". Occupied table → 409 `table_busy`; party of 6 at a 2-top → 409 `too_small`. |
| R6 | Turn tables | PASS | M4 (running long, 106 of 90 min, shown red) → "Party left" → hatched "Needs reset" → "Table reset" → free. API: seat 201 → leave 200 (`needs_reset`) → reset 200 (`free`). |
| R7 | Walk-in waitlist with honest quotes | PASS | Party of 2 quoted 0 min (a 2-top is free); party of 6 quoted 120 min, because B1 goes to the party of 5 ahead in the queue, B2 is booked at 17:30 and L1 at 18:00. Toast: "About 2 h. Position 3 in line." Remove → 204. |
| + | Simple guest flow and receipt | PASS | At 390 px: step 1 shows only "How many guests?"; 4 guests → Today → Dinner tab shows only open times 18:00 to 21:45 → 20:30 → "Choose on the map" → M5 → Continue → details → FB-34AA on M5. "Download receipt" produced Juniper-Table-FB-34AA.png with code, name, party, date, time, table and policy. |
| + | Restaurant page for guests | PASS | `/book` at 1440 and 390: photos, chef's specials, menu and "What guests say" (4.4 from 8 reviews) under the intro; on a phone the booking card comes first. `POST /api/reviews` with rating 9 → 422; cross-site → 403. 3 service tests (seed once, new review on top and in the average, bad input rejected). Back/Next: Back returns to the previous question; Next waits for an answer. |
| + | Pick your table on the map | PASS | `/book`, party 2 at 20:00 → "Choose on the map": W3 haloed as our pick, taken and too-big tables dimmed; picked W2 → "Book table W2 for 2 at 20:00" → FB-Y9RS on W2. Tests: picked table booked as is; taken → 409 `table_taken`; 4-top for 6 → 409 `table_unsuitable`. |
| + | Manager dashboard | PASS | `/manager`: 64 covers (46 booked, 18 walk-in), 15 of 52 seated, 12 still to arrive (1 late), 3 parties waiting; seats-in-use chart with capacity line and now marker ("Busiest at 19:00: 26 of 52 seats"); table use ranked. 5 tests on the bucket and utilisation maths. |
| + | English and Hindi | PASS | Toggle on `/book`, `/` and `/manager`; whole booking flow, host stand and dashboard shown in Hindi (Devanagari font), choice kept after reload; errors from the server shown in Hindi. |
| + | AI assistant | PASS (no key here) | "Ask Floorbook" button on all three screens; without a key `POST /api/assistant` → 503 `ai_not_configured` and the sheet says the assistant is off; bad body → 422. 14 tests with a stubbed model: tool round-trip, booking proposal, round cap, bad tool arguments, retry on 5xx only. |
| P2 | Timeline of the day by table | PASS | Toggle "Timeline": one row per table, bookings as brass bars, seated parties green, running long red, a "now" line; tapping a booking bar starts its seat flow on the floor. |

## Checks

- `npm test`: 9 files, 60 tests pass (scheduling engine, services against SQLite with a fixed clock, table choice and abuse limits, dashboard maths, AI tool loop with a stubbed model, rate limiter, request contract, date helpers).
- Review fixes applied after `/ship-check`'s three reviews: seat flow no longer pre-selects a booked table that clashes; stale responses dropped; refresh after an action never skipped; no-show only once 15 min late; waitlist scoped to today and capped at 50; phone numbers need 7 to 15 digits; one phone can hold 2 bookings a day and 1 waitlist place; writes must be same-origin JSON under 16 KB; booking tags and chips meet AA contrast; controls 40 px and up.
- `npm run lint`: clean. `tsc --noEmit`: clean.
- Browser console: no errors on `/` or `/book` during the flows above.
- Screens at 1440 and 390 px: [screenshots/](screenshots/).
