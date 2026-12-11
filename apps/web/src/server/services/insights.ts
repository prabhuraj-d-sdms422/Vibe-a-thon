import type { BucketPhase, InsightsResponse, SeatsBucket, TableUtilisation } from "@/shared/contract-insights";
import { eq, gte, isNull, or } from "drizzle-orm";
import { dayLabel, minutesSince, type Now } from "../core/clock";
import { toHHMM } from "../core/time";
import { reservations, seatings, type Reservation, type Seating } from "../db/schema";
import type { TableSpec } from "../engine/types";
import { serviceHours } from "./booking";
import type { Ctx } from "./context";
import { bookingInterval, loadDay, seatingInterval } from "./day";
import { quoteQueue, startOfDayMs, waitingQueue } from "./floor";
import { toBookingView } from "./views";

const BUCKET_MIN = 30;

/** A party on a table for a stretch of minutes after midnight, actual or expected. */
export type GuestSpan = { tableId: number; start: number; end: number; size: number };

/**
 * Seated parties count from when they sat down until they left, or until they are expected to
 * leave while still at the table. Bookings not yet seated can only fill seats from now on.
 * Tables waiting for a reset hold no guests, so they are not seats in use.
 */
export function guestSpans(seated: Seating[], booked: Reservation[], now: Now): GuestSpan[] {
  const fromSeatings = seated.map((s) => ({
    tableId: s.tableId,
    start: now.minutes - minutesSince(now, s.seatedAt),
    end: s.leftAt === null ? seatingInterval(s, now).end : now.minutes - minutesSince(now, s.leftAt),
    size: s.partySize,
  }));
  const fromBookings = booked.map((r) => {
    const interval = bookingInterval(r);
    return { tableId: r.tableId, start: Math.max(interval.start, now.minutes), end: interval.end, size: r.partySize };
  });
  return [...fromSeatings, ...fromBookings].filter((span) => span.end > span.start);
}

/** Seats in use at one minute; a table never counts more guests than it seats. */
function seatsAt(spans: GuestSpan[], seatsByTable: Map<number, number>, minute: number): number {
  const perTable = new Map<number, number>();
  for (const span of spans) {
    if (span.start <= minute && minute < span.end) {
      perTable.set(span.tableId, (perTable.get(span.tableId) ?? 0) + span.size);
    }
  }
  let total = 0;
  for (const [tableId, guests] of perTable) total += Math.min(guests, seatsByTable.get(tableId) ?? guests);
  return total;
}

function phaseOf(start: number, end: number, nowMin: number): BucketPhase {
  if (end <= nowMin) return "past";
  return start <= nowMin ? "now" : "ahead";
}

/** Peak seats in use in every half-hour from opening to close (seats only rise when a party starts). */
export function seatsByBucket(
  spans: GuestSpan[],
  tables: Pick<TableSpec, "id" | "seats">[],
  open: number,
  close: number,
  nowMin: number,
): SeatsBucket[] {
  const seatsByTable = new Map(tables.map((t) => [t.id, t.seats]));
  const buckets: SeatsBucket[] = [];
  for (let start = open; start < close; start += BUCKET_MIN) {
    const end = Math.min(start + BUCKET_MIN, close);
    const moments = [start, ...spans.map((s) => s.start).filter((m) => m > start && m < end)];
    const seats = Math.max(...moments.map((m) => seatsAt(spans, seatsByTable, m)));
    buckets.push({ time: toHHMM(start), endTime: toHHMM(end), seats, phase: phaseOf(start, end, nowMin) });
  }
  return buckets;
}

/** The earliest half-hour with the most seats in use, or null when the day is empty. */
export function busiestBucket(buckets: SeatsBucket[]): { time: string; seats: number } | null {
  let best: SeatsBucket | null = null;
  for (const bucket of buckets) if (bucket.seats > (best?.seats ?? 0)) best = bucket;
  return best && { time: best.time, seats: best.seats };
}

/** Minutes inside [from, to) covered by at least one span; overlaps count once. */
export function coveredMinutes(spans: Pick<GuestSpan, "start" | "end">[], from: number, to: number): number {
  const clipped = spans
    .map((s) => ({ start: Math.max(s.start, from), end: Math.min(s.end, to) }))
    .filter((s) => s.end > s.start)
    .sort((a, b) => a.start - b.start);
  let total = 0;
  let reach = from;
  for (const span of clipped) {
    const start = Math.max(span.start, reach);
    if (span.end > start) {
      total += span.end - start;
      reach = span.end;
    }
  }
  return total;
}

/** Share of service minutes each table is booked or occupied, busiest first. */
export function tableUtilisation(
  spans: GuestSpan[],
  tables: Pick<TableSpec, "id" | "label" | "seats">[],
  open: number,
  close: number,
): TableUtilisation[] {
  const serviceMin = Math.max(1, close - open);
  return tables
    .map((t) => {
      const busyMin = coveredMinutes(
        spans.filter((s) => s.tableId === t.id),
        open,
        close,
      );
      return { tableId: t.id, label: t.label, seats: t.seats, busyMin, sharePct: Math.round((busyMin / serviceMin) * 100) };
    })
    .sort((a, b) => b.busyMin - a.busyMin || a.label.localeCompare(b.label, "en", { numeric: true }));
}

const sumParty = (rows: { partySize: number }[]) => rows.reduce((sum, r) => sum + r.partySize, 0);

function bookingCounts(todays: Reservation[], now: Now): InsightsResponse["bookings"] {
  const booked = todays.filter((r) => r.status === "booked");
  const lateNow = booked.filter((r) => toBookingView(r, "", now).late).length;
  return {
    total: todays.length,
    arrived: todays.filter((r) => r.status === "seated" || r.status === "completed").length,
    toArrive: booked.length - lateNow,
    lateNow,
    noShows: todays.filter((r) => r.status === "no_show").length,
    cancelled: todays.filter((r) => r.status === "cancelled").length,
  };
}

/** Today at a glance: covers, bookings, the waitlist, seats in use through the day and table use. */
export function getInsights(ctx: Ctx): InsightsResponse {
  const { db, now } = ctx;
  const day = loadDay(db, now.date, now);
  const hours = serviceHours(ctx);
  const dayStart = startOfDayMs(now);

  const todays = db.select().from(reservations).where(eq(reservations.date, now.date)).all();
  const seated = db
    .select()
    .from(seatings)
    .where(or(gte(seatings.seatedAt, dayStart), isNull(seatings.clearedAt)))
    .all();
  const spans = guestSpans(seated, day.booked, now);

  const totalSeats = day.tables.reduce((sum, t) => sum + t.seats, 0);
  const seatedNow = sumParty(day.onFloor.filter((s) => s.leftAt === null));
  const buckets = seatsByBucket(spans, day.tables, hours.open, hours.close, now.minutes);

  const queue = waitingQueue(db, now);
  const quotes = [...quoteQueue(day, queue, ctx).values()].filter((q): q is number => q !== null);

  const time = toHHMM(now.minutes);
  return {
    now: { date: now.date, time, label: `${dayLabel(now, ctx.config.RESTAURANT_TZ)}, ${time}` },
    service: { open: toHHMM(hours.open), close: toHHMM(hours.close), minutes: hours.close - hours.open },
    covers: {
      booked: sumParty(todays.filter((r) => r.status === "booked" || r.status === "seated" || r.status === "completed")),
      walkIns: sumParty(seated.filter((s) => s.source !== "reservation" && s.seatedAt >= dayStart)),
      seatedNow,
      totalSeats,
      occupancyPct: totalSeats === 0 ? 0 : Math.round((seatedNow / totalSeats) * 100),
    },
    bookings: bookingCounts(todays, now),
    waitlist: {
      parties: queue.length,
      covers: sumParty(queue),
      longestQuoteMin: quotes.length ? Math.max(...quotes) : null,
    },
    seatsByTime: { buckets, busiest: busiestBucket(buckets), totalSeats },
    tables: tableUtilisation(spans, day.tables, hours.open, hours.close),
  };
}
