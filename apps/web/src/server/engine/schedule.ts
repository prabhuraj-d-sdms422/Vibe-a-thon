import type { Slot } from "@/shared/contract";
import { MINUTES_PER_DAY, toHHMM } from "../core/time";
import type { Interval, TableSpec } from "./types";

/** Expected dining time by party size (docs/requirements.md, Assumptions). */
export function expectedMinutes(party: number): number {
  if (party <= 2) return 75;
  if (party <= 4) return 90;
  if (party <= 6) return 105;
  return 120;
}

export function fits(table: TableSpec, party: number): boolean {
  return table.minSeats <= party && party <= table.seats;
}

export function onTable(busy: Interval[], tableId: number): Interval[] {
  return busy.filter((i) => i.tableId === tableId);
}

/** The earliest interval on the table that overlaps [start, end), if any. */
export function firstConflict(busy: Interval[], tableId: number, start: number, end: number): Interval | undefined {
  return onTable(busy, tableId)
    .filter((i) => i.start < end && start < i.end)
    .sort((a, b) => a.start - b.start)[0];
}

export function isFree(busy: Interval[], tableId: number, start: number, end: number): boolean {
  return firstConflict(busy, tableId, start, end) === undefined;
}

function previousEnd(intervals: Interval[], start: number): number | null {
  const ends = intervals.filter((i) => i.end <= start).map((i) => i.end);
  return ends.length ? Math.max(...ends) : null;
}

/** Start of the next interval at or after `from`, or null when the table is clear for the night. */
export function nextBusyStart(intervals: Interval[], from: number): number | null {
  const starts = intervals.filter((i) => i.start >= from).map((i) => i.start);
  return starts.length ? Math.min(...starts) : null;
}

export function freeReason(table: TableSpec, busy: Interval[], start: number): string {
  const next = nextBusyStart(onTable(busy, table.id), start);
  return next === null
    ? `Seats ${table.seats}, free for the rest of the night`
    : `Seats ${table.seats}, free until ${toHHMM(next)}`;
}

export type Assignment = { table: TableSpec; reason: string };

/**
 * Best fitting table for a party starting at `startMin`, or null when none is free:
 * fewest empty seats, then the least idle gap since the table's previous interval, then label.
 */
export function assignTable(
  tables: TableSpec[],
  busy: Interval[],
  party: number,
  startMin: number,
): Assignment | null {
  const end = startMin + expectedMinutes(party);
  const ranked = tables
    .filter((t) => fits(t, party) && isFree(busy, t.id, startMin, end))
    .map((t) => {
      const prev = previousEnd(onTable(busy, t.id), startMin);
      return { table: t, empty: t.seats - party, gap: startMin - (prev ?? -MINUTES_PER_DAY) };
    })
    .sort((a, b) => a.empty - b.empty || a.gap - b.gap || a.table.label.localeCompare(b.table.label));
  const best = ranked[0];
  return best ? { table: best.table, reason: freeReason(best.table, busy, startMin) } : null;
}

/** Every table, and whether this party could have it from `startMin` (the guest's table map). */
export function tableChoices<T extends TableSpec>(
  tables: T[],
  busy: Interval[],
  party: number,
  startMin: number,
): { table: T; available: boolean }[] {
  const end = startMin + expectedMinutes(party);
  return tables.map((table) => ({ table, available: fits(table, party) && isFree(busy, table.id, startMin, end) }));
}

/** Bookable times for a party; when `nowMin` is given (today) earlier times are unavailable. */
export function availability(
  tables: TableSpec[],
  busy: Interval[],
  party: number,
  slots: number[],
  nowMin: number | null,
): Slot[] {
  return slots.map((t) => ({
    time: toHHMM(t),
    available: (nowMin === null || t >= nowMin) && assignTable(tables, busy, party, t) !== null,
  }));
}
