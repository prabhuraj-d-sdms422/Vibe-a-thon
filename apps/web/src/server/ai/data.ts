import { asc, eq } from "drizzle-orm";
import { invalid } from "../core/errors";
import { isRealDate, toHHMM } from "../core/time";
import { diningTables, reservations } from "../db/schema";
import { getAvailability } from "../services/booking";
import type { Ctx } from "../services/context";
import { getFloor } from "../services/floor";
import type { AssistantData, BookingRow } from "./tools";

export const MAX_BOOKING_ROWS = 50;

function bookingsOn(ctx: Ctx, date: string): BookingRow[] {
  if (!isRealDate(date)) throw invalid("Use a real date like 2026-12-11.");
  return ctx.db
    .select({
      startMin: reservations.startMin,
      name: reservations.guestName,
      party: reservations.partySize,
      table: diningTables.label,
      status: reservations.status,
    })
    .from(reservations)
    .leftJoin(diningTables, eq(reservations.tableId, diningTables.id))
    .where(eq(reservations.date, date))
    .orderBy(asc(reservations.startMin))
    .limit(MAX_BOOKING_ROWS)
    .all()
    .map((r) => ({ time: toHHMM(r.startMin), name: r.name, party: r.party, table: r.table ?? "?", status: r.status }));
}

/** The live, read-only data the assistant's tools see for one request. */
export function liveData(ctx: Ctx): AssistantData {
  return {
    availability: (date, party) => getAvailability({ date, party }, ctx),
    floor: () => getFloor(ctx),
    bookings: (date) => bookingsOn(ctx, date),
  };
}
