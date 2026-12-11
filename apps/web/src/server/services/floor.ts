import type { FloorResponse, TableView, WaitlistView } from "@/shared/contract";
import { and, asc, eq, gte } from "drizzle-orm";
import { dayLabel, minutesSince, type Now } from "../core/clock";
import { toHHMM } from "../core/time";
import { reservations, waitlist, type WaitlistEntry } from "../db/schema";
import { quoteWaits } from "../engine/floor";
import { serviceHours } from "./booking";
import type { Ctx, Executor } from "./context";
import { loadDay, type Day } from "./day";
import { toBookingView, toTableView } from "./views";

const MINUTE_MS = 60_000;

/** Midnight in the restaurant's time zone, as epoch ms. */
export function startOfDayMs(now: Now): number {
  return now.ms - now.minutes * MINUTE_MS - (now.ms % MINUTE_MS);
}

/** Today's waiting parties in queue order; parties left over from an earlier day don't hold tables. */
export function waitingQueue(db: Executor, now: Now): WaitlistEntry[] {
  return db
    .select()
    .from(waitlist)
    .where(and(eq(waitlist.status, "waiting"), gte(waitlist.joinedAt, startOfDayMs(now))))
    .orderBy(asc(waitlist.joinedAt))
    .all();
}

/** Live wait quotes for everyone waiting, in queue order. */
export function quoteQueue(day: Day, queue: WaitlistEntry[], ctx: Ctx): Map<string, number | null> {
  return quoteWaits(
    day.tables,
    day.busy,
    queue.map((e) => ({ id: e.id, partySize: e.partySize })),
    ctx.now.minutes,
    serviceHours(ctx).close,
  );
}

export function tableViews(day: Day, ctx: Ctx): TableView[] {
  return day.tables.map((t) => toTableView(t, day, ctx.now));
}

export function getFloor(ctx: Ctx): FloorResponse {
  const { db, now } = ctx;
  const day = loadDay(db, now.date, now);
  const labels = new Map(day.tables.map((t) => [t.id, t.label]));

  const bookings = db
    .select()
    .from(reservations)
    .where(eq(reservations.date, now.date))
    .orderBy(asc(reservations.startMin), asc(reservations.createdAt))
    .all()
    .map((r) => toBookingView(r, labels.get(r.tableId) ?? "?", now));

  const queue = waitingQueue(db, now);
  const quotes = quoteQueue(day, queue, ctx);
  const waitlistViews: WaitlistView[] = queue.map((e, i) => ({
    id: e.id,
    guestName: e.guestName,
    phone: e.phone,
    partySize: e.partySize,
    joinedAt: e.joinedAt,
    waitedMin: minutesSince(now, e.joinedAt),
    quotedMin: quotes.get(e.id) ?? null,
    position: i + 1,
  }));

  const time = toHHMM(now.minutes);
  const hours = serviceHours(ctx);
  return {
    now: { date: now.date, time, label: `${dayLabel(now, ctx.config.RESTAURANT_TZ)}, ${time}` },
    tables: tableViews(day, ctx),
    bookings,
    waitlist: waitlistViews,
    stats: {
      seatedCovers: day.onFloor.filter((s) => s.leftAt === null).reduce((sum, s) => sum + s.partySize, 0),
      totalSeats: day.tables.reduce((sum, t) => sum + t.seats, 0),
      bookingsLeft: day.booked.length,
    },
    service: { open: toHHMM(hours.open), close: toHHMM(hours.close) },
  };
}
