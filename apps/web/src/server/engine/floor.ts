import type { RecommendationResponse, TableState, TableView } from "@/shared/contract";
import { roundUpTo, toHHMM } from "../core/time";
import { assignTable, expectedMinutes, firstConflict, freeReason, nextBusyStart, onTable } from "./schedule";
import type { Interval, TableSpec } from "./types";

const RESERVED_SOON_MIN = 30;
const QUOTE_STEP_MIN = 5;

export function isOccupiedNow(busy: Interval[], tableId: number, nowMin: number): boolean {
  return onTable(busy, tableId).some(
    (i) => (i.kind === "seated" || i.kind === "reset") && i.start <= nowMin && nowMin < i.end,
  );
}

function describeConflict(i: Interval): string {
  return i.kind === "booking" ? `Booked at ${toHHMM(i.start)} for ${i.name}, ${i.size}` : `Busy until ${toHHMM(i.end)}`;
}

export type RecommendOptions = { excludeReservationId?: string; preferTableId?: number };

/**
 * Tables a party could sit at right now, whether each fits without colliding with a later booking,
 * and the best one (the party's booked table when it still works, else the best fit).
 */
export function recommendNow(
  tables: TableSpec[],
  busy: Interval[],
  party: number,
  nowMin: number,
  { excludeReservationId, preferTableId }: RecommendOptions = {},
): RecommendationResponse {
  const relevant = excludeReservationId ? busy.filter((i) => i.reservationId !== excludeReservationId) : busy;
  const end = nowMin + expectedMinutes(party);
  const evaluated = tables
    .filter((t) => t.seats >= party && !isOccupiedNow(relevant, t.id, nowMin))
    .map((table) => {
      const clash = firstConflict(relevant, table.id, nowMin, end);
      const tooBig = table.minSeats > party;
      const warning = clash ? describeConflict(clash) : tooBig ? "Bigger than needed" : undefined;
      const nextStart = nextBusyStart(onTable(relevant, table.id), nowMin) ?? Number.MAX_SAFE_INTEGER;
      return { table, fits: !clash && !tooBig, warning, empty: table.seats - party, nextStart };
    })
    .sort(
      (a, b) =>
        Number(b.fits) - Number(a.fits) ||
        a.empty - b.empty ||
        b.nextStart - a.nextStart ||
        a.table.label.localeCompare(b.table.label),
    );
  const preferred = evaluated.find((e) => e.fits && e.table.id === preferTableId);
  const chosen = preferred ?? evaluated.find((e) => e.fits);
  const best = chosen
    ? {
        tableId: chosen.table.id,
        label: chosen.table.label,
        reason: `${preferred ? "Their booked table. " : ""}${freeReason(chosen.table, relevant, nowMin)}`,
      }
    : null;
  const options = evaluated.map((e) => ({
    tableId: e.table.id,
    label: e.table.label,
    fits: e.fits,
    ...(e.warning ? { warning: e.warning } : {}),
  }));
  return { best, options };
}

export type QueueEntry = { id: string; partySize: number };

/**
 * Honest wait quotes: each queued party (in joining order) gets the earliest start on a fitting table
 * that is free for its expected time, and holds that table before the next party is quoted.
 * The quote is in minutes from now (rounded up to 5), or null when nothing frees up before close.
 */
export function quoteWaits(
  tables: TableSpec[],
  busy: Interval[],
  queue: QueueEntry[],
  nowMin: number,
  closeMin: number,
): Map<string, number | null> {
  const simulated = [...busy];
  const quotes = new Map<string, number | null>();
  for (const entry of queue) {
    let quote: number | null = null;
    for (let t = nowMin; t < closeMin; t += QUOTE_STEP_MIN) {
      const assignment = assignTable(tables, simulated, entry.partySize, t);
      if (!assignment) continue;
      simulated.push({ tableId: assignment.table.id, start: t, end: t + expectedMinutes(entry.partySize), kind: "hold" });
      quote = roundUpTo(t - nowMin, QUOTE_STEP_MIN);
      break;
    }
    quotes.set(entry.id, quote);
  }
  return quotes;
}

export type SeatingInfo = {
  seatingId: string;
  name: string;
  size: number;
  seatedAt: number;
  expectedMin: number;
  elapsedMin: number;
  left: boolean;
};

export type BookingInfo = { reservationId: string; startMin: number; durationMin: number; name: string; size: number };

export type TableStatus = { state: TableState; party?: TableView["party"]; next?: TableView["next"] };

/**
 * What a table is doing right now. A booked party that has not arrived holds its table
 * from 30 minutes before its time until its expected end (or until cancelled / no-show).
 */
export function tableState(seating: SeatingInfo | null, bookings: BookingInfo[], nowMin: number): TableStatus {
  const upcoming = bookings
    .filter((b) => b.startMin + b.durationMin > nowMin)
    .sort((a, b) => a.startMin - b.startMin);
  const nextBooking = upcoming[0];
  const next = nextBooking
    ? { reservationId: nextBooking.reservationId, time: toHHMM(nextBooking.startMin), name: nextBooking.name, size: nextBooking.size }
    : undefined;
  const party = seating
    ? {
        seatingId: seating.seatingId,
        name: seating.name,
        size: seating.size,
        seatedAt: seating.seatedAt,
        expectedMin: seating.expectedMin,
        elapsedMin: seating.elapsedMin,
      }
    : undefined;

  let state: TableState = "free";
  if (seating?.left) state = "needs_reset";
  else if (seating) state = seating.elapsedMin > seating.expectedMin ? "running_long" : "seated";
  else if (upcoming.some((b) => b.startMin <= nowMin + RESERVED_SOON_MIN)) state = "reserved_soon";

  return { state, ...(party ? { party } : {}), ...(next ? { next } : {}) };
}
