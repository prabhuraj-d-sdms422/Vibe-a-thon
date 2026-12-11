import { and, asc, eq, isNull } from "drizzle-orm";
import type { Now } from "../core/clock";
import { minutesSince } from "../core/clock";
import { diningTables, reservations, seatings, type DiningTable, type Reservation, type Seating } from "../db/schema";
import type { Interval } from "../engine/types";
import type { Executor } from "./context";

/** The tables and every interval that blocks them on one date. */
export type Day = {
  tables: DiningTable[];
  /** Booked (not yet seated) reservations for the date. */
  booked: Reservation[];
  /** Seatings still on a table (open or waiting for a reset); only on today. */
  onFloor: Seating[];
  busy: Interval[];
};

const RESET_MIN = 10;
const RUNNING_LONG_GRACE_MIN = 5;

export function seatingInterval(s: Seating, now: Now): Interval {
  const base = { tableId: s.tableId, name: s.guestName, size: s.partySize };
  if (s.leftAt !== null) return { ...base, kind: "reset", start: now.minutes, end: now.minutes + RESET_MIN };
  const seatedMin = now.minutes - minutesSince(now, s.seatedAt);
  return {
    ...base,
    kind: "seated",
    start: seatedMin,
    end: Math.max(seatedMin + s.expectedMin, now.minutes + RUNNING_LONG_GRACE_MIN),
  };
}

export function bookingInterval(r: Reservation): Interval {
  return {
    tableId: r.tableId,
    start: r.startMin,
    end: r.startMin + r.durationMin,
    kind: "booking",
    reservationId: r.id,
    name: r.guestName,
    size: r.partySize,
  };
}

export function loadDay(db: Executor, date: string, now: Now): Day {
  const tables = db.select().from(diningTables).orderBy(asc(diningTables.id)).all();
  const booked = db
    .select()
    .from(reservations)
    .where(and(eq(reservations.date, date), eq(reservations.status, "booked")))
    .all();
  const onFloor = date === now.date ? db.select().from(seatings).where(isNull(seatings.clearedAt)).all() : [];
  const busy = [...booked.map(bookingInterval), ...onFloor.map((s) => seatingInterval(s, now))];
  return { tables, booked, onFloor, busy };
}
