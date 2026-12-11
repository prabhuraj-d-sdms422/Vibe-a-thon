# Requirements

## Summary

Restaurants take bookings in one tool and seat guests from a paper chart or memory, so tables get double-booked, big tables go to small parties, walk-ins get vague wait times and the host can't see what the room will look like in an hour. Floorbook is for the host at the front door (and the guests booking online): success means every booking lands on a table that really fits, nobody is double-booked, and the host can seat, turn and quote any party in a couple of taps from one live view of the floor.

## Requirements

Statement: "improve restaurant **table reservations** and **seating management**". Each need below is split out of those two halves.

### Table reservations

**R1. Book a table online.** A guest (or the host taking a phone call) chooses party size, date and time from times that actually have a fitting table, enters name, phone and notes, and gets a confirmation code.
- *Acceptance:* on `/book`, picking party size and date shows the 15-minute times for that day; times with no fitting table are disabled.
- *Acceptance:* submitting valid details shows a confirmation with a code, and the booking appears in the host stand's list for that day.
- *Acceptance:* invalid input (empty name, bad phone, party of 0 or 20, a past time, a closed hour) is rejected by the server with a message saying what to fix.
- *Priority:* P0

**R2. Assign tables automatically and never double-book.** Each booking is placed on a specific table: the smallest one that fits, preferring the one that leaves the least dead time. The server re-checks inside a transaction so two guests can't take the same table and time.
- *Acceptance:* a party of 2 is placed on a 2-top, not a 4-top, when a 2-top is free.
- *Acceptance:* when the last fitting table at 20:00 is taken, 20:00 shows as unavailable; a second submission for it gets "That time was just taken" (HTTP 409), not a second booking on the same table.
- *Priority:* P0

**R3. Manage the day's bookings.** The host sees the day's bookings in time order with status (booked, late, seated, finished, cancelled, no-show) and can seat, cancel or mark a no-show, and add a phone booking.
- *Acceptance:* the host stand lists today's bookings by time; a booking 15+ minutes past its time shows as late.
- *Acceptance:* cancelling or marking no-show frees its table for new bookings at that time immediately.
- *Priority:* P0

### Seating management

**R4. Live floor plan.** One view of the dining room drawn to shape, where every table shows its state right now: free, reserved soon (booking within 30 min), seated (how far through its expected time), running long, or needs resetting.
- *Acceptance:* the floor shows every table with its label and seats, coloured by state, with a legend.
- *Acceptance:* changes made anywhere (a new online booking, a seating) appear on the floor within 10 seconds without a reload.
- *Priority:* P0

**R5. Seat parties with a recommended table.** When a booked party arrives or a walk-in comes in, the system recommends the best table available now (fits the party, won't collide with an upcoming booking) and says why; the host can accept it or pick another table on the floor.
- *Acceptance:* choosing "Seat" on a booking highlights the recommended table on the floor with a one-line reason; confirming marks the table seated and the booking seated.
- *Acceptance:* picking a table that is occupied or too small is refused with a reason; picking one that collides with a later booking warns before seating.
- *Priority:* P0

**R6. Turn tables.** The host marks a party as left (table needs resetting) and the table as reset (free again); seated time is tracked against the expected time for the party size.
- *Acceptance:* a seated table can be marked "Party left", turns to needs-reset, then "Table reset" makes it free.
- *Acceptance:* a party seated longer than its expected time shows as running long.
- *Priority:* P0

**R7. Walk-in waitlist with honest wait quotes.** The host adds a walk-in party to the waitlist and gets a quoted wait computed from when fitting tables will actually free up (current parties' expected finish, upcoming bookings, parties ahead in the queue); the host can seat or remove them.
- *Acceptance:* adding a party shows a quoted wait in minutes (0 when a fitting table is free now) and their place in the queue.
- *Acceptance:* seating from the waitlist removes the entry and seats the party; the next party's quote updates.
- *Priority:* P1 (implied: seating management for walk-ins, not only bookings)

## Edge cases

- **Party bigger than any table** (9+): rejected with "For 9 or more guests, call the restaurant"; table joining is out of scope.
- **Past or closed times:** a booking for a past slot today, before opening, after last seating or more than 30 days ahead is rejected server-side even if the UI was bypassed.
- **Race for the last table:** two submissions for the same slot; the second gets 409 because assignment and insert run in one SQLite transaction.
- **Duplicate submit:** the same phone booking the same date and time twice is rejected as a duplicate.
- **Malformed or hostile input:** overlong names or notes, HTML/script in notes, non-numeric party size, bad dates: Zod rejects or bounds them; React escapes output.
- **Seating conflicts:** seating at an occupied, needs-reset or too-small table is refused; seating at a table with a booking starting before the party would finish warns and needs confirmation.
- **No table fits right now:** the recommendation says so and offers the waitlist with a quote.
- **Late and no-show parties:** bookings 15 minutes late are flagged; the host can release the table with "No-show".
- **Empty states:** no bookings today, empty waitlist, no times left on a date.
- **Clock:** the server's clock in the restaurant time zone is the single source of "now"; the client only renders.
- **Abuse of the public booking endpoint:** rate-limited per client IP.

## Assumptions

- **One restaurant, one dining room**, configured in code with 13 tables (52 seats). Multi-location is out of scope.
- **Service hours** 11:00 to 23:00, last booking 21:45, 15-minute slots, bookable up to 30 days ahead; the restaurant time zone comes from `RESTAURANT_TZ` (default `Asia/Kolkata`).
- **Expected dining time by party size:** 1–2 guests 75 min, 3–4 guests 90 min, 5–6 guests 105 min, 7–8 guests 120 min. These drive availability, recommendations and wait quotes.
- **No staff login.** The host stand runs on the restaurant's own device on its network; authentication is listed under Out of scope rather than half-built.
- **No messaging.** Confirmation is shown on screen with a code; SMS or email is out of scope.
- **"Improve"** is read as: fewer double bookings, better table fit, faster seating decisions and accurate walk-in quotes, not as analytics or marketing.
- **Data is synthetic**, seeded relative to the current time so the floor is alive whenever the app is opened.

## Added at the product owner's request (17:00)

After the first ship-check the product owner asked for: an interface that non-technical and older guests can use, English and Hindi, a manager dashboard, an AI assistant for guests and staff (models via OpenRouter), and seat-map selection like cinema booking. Built as: larger controls and text with one question per step; a language toggle on every screen; `/manager` "Today at a glance"; "Ask Floorbook" with read-only tools whose booking proposals the guest confirms; and "Choose on the map" on `/book`, re-checked in the booking transaction. Roles: guest, host, manager (no sign-in yet, see README limitations).

## Out of scope

- Deposits, payments, cancellation fees
- SMS, email or WhatsApp confirmations and reminders
- Staff accounts, roles and login
- Joining tables for large parties
- Multiple restaurants, floor-plan editor
- POS integration, reporting dashboards, guest CRM

## Parked

- **Timeline view (built at P2, 16:55):** the day as a reservation book, one row per table with every booking and seated party as a bar in time, so the host can see the gaps a walk-in fits into. Tapping a booking starts its seat flow.
- Floor "time travel": scrub the floor plan forward to see it at 20:00 (projected states from the same intervals).
- Joining tables for parties of 9+ (needs adjacency data on the floor plan).
- SMS confirmations and reminders; staff login with roles.
