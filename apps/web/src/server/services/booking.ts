import type { AvailabilityResponse, CreateReservationResponse, ReservationView } from "@/shared/contract";
import { createReservationBody, updateReservationBody } from "@/shared/contract";
import { and, eq } from "drizzle-orm";
import { randomInt, randomUUID } from "node:crypto";
import type { z } from "zod";
import { conflict, invalid, notFound } from "../core/errors";
import { log } from "../core/logger";
import { addDays, isRealDate, parseHHMM, slotTimes } from "../core/time";
import { diningTables, reservations, type Reservation } from "../db/schema";
import { assignTable, availability, expectedMinutes, fits, isFree } from "../engine/schedule";
import type { Ctx, Executor } from "./context";
import { loadDay } from "./day";
import { STATUS_WORDS, toReservationView } from "./views";

export type CreateReservationInput = z.output<typeof createReservationBody>;
export type UpdateReservationInput = z.output<typeof updateReservationBody>;

const SLOT_STEP_MIN = 15;
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";


export function serviceHours(ctx: Ctx) {
  return {
    open: parseHHMM(ctx.config.OPEN_TIME),
    lastSeating: parseHHMM(ctx.config.LAST_SEATING),
    close: parseHHMM(ctx.config.CLOSE_TIME),
  };
}

function assertBookableDate(date: string, ctx: Ctx): void {
  const horizon = ctx.config.BOOKING_HORIZON_DAYS;
  if (!isRealDate(date)) throw invalid("Use a real date like 2026-12-11.");
  if (date < ctx.now.date) throw invalid("That date has passed. Pick today or a later date.");
  if (date > addDays(ctx.now.date, horizon)) throw invalid(`We take bookings up to ${horizon} days ahead.`);
}

function assertBookableTime(date: string, startMin: number, ctx: Ctx): void {
  const { open, lastSeating } = serviceHours(ctx);
  if (startMin < open || startMin > lastSeating) {
    throw invalid(`We take bookings from ${ctx.config.OPEN_TIME} to ${ctx.config.LAST_SEATING}.`);
  }
  if (startMin % SLOT_STEP_MIN !== 0) throw invalid("Pick a time on the quarter hour, like 19:15.");
  if (date === ctx.now.date && startMin < ctx.now.minutes) throw invalid("That time has passed. Pick a later time.");
}

export function getAvailability(query: { date: string; party: number }, ctx: Ctx): AvailabilityResponse {
  assertBookableDate(query.date, ctx);
  const { open, lastSeating } = serviceHours(ctx);
  const day = loadDay(ctx.db, query.date, ctx.now);
  const nowMin = query.date === ctx.now.date ? ctx.now.minutes : null;
  const slots = availability(day.tables, day.busy, query.party, slotTimes(open, lastSeating, SLOT_STEP_MIN), nowMin);
  return { date: query.date, party: query.party, slots };
}

function digits(phone: string): string {
  return phone.replace(/\D/g, "");
}

function hasDuplicate(db: Executor, phone: string, date: string, startMin: number): boolean {
  return db
    .select({ phone: reservations.phone })
    .from(reservations)
    .where(and(eq(reservations.date, date), eq(reservations.startMin, startMin), eq(reservations.status, "booked")))
    .all()
    .some((r) => digits(r.phone) === digits(phone));
}

function uniqueCode(db: Executor): string {
  for (;;) {
    const code = `FB-${Array.from({ length: 4 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("")}`;
    const taken = db.select({ id: reservations.id }).from(reservations).where(eq(reservations.code, code)).get();
    if (!taken) return code;
  }
}

export type PlacementInput = {
  guestName: string;
  phone: string;
  partySize: number;
  date: string;
  startMin: number;
  notes: string;
  status?: Reservation["status"];
  preferTableLabel?: string;
};

/**
 * Puts a booking on the best free table (or the preferred one if it fits and is free) and inserts it.
 * Returns null when no fitting table is free. Call inside a transaction.
 */
export function placeReservation(db: Executor, input: PlacementInput, ctx: Ctx): { row: Reservation; tableLabel: string } | null {
  const day = loadDay(db, input.date, ctx.now);
  const end = input.startMin + expectedMinutes(input.partySize);
  const preferred = day.tables.find(
    (t) => t.label === input.preferTableLabel && fits(t, input.partySize) && isFree(day.busy, t.id, input.startMin, end),
  );
  const table = preferred ?? assignTable(day.tables, day.busy, input.partySize, input.startMin)?.table;
  if (!table) return null;
  const row: Reservation = {
    id: randomUUID(),
    code: uniqueCode(db),
    guestName: input.guestName,
    phone: input.phone,
    partySize: input.partySize,
    date: input.date,
    startMin: input.startMin,
    durationMin: expectedMinutes(input.partySize),
    tableId: table.id,
    status: input.status ?? "booked",
    notes: input.notes,
    createdAt: ctx.now.ms,
  };
  db.insert(reservations).values(row).run();
  return { row, tableLabel: table.label };
}

export function createReservation(input: CreateReservationInput, ctx: Ctx): CreateReservationResponse {
  assertBookableDate(input.date, ctx);
  const startMin = parseHHMM(input.time);
  assertBookableTime(input.date, startMin, ctx);

  const placed = ctx.db.transaction(
    (tx) => {
      if (hasDuplicate(tx, input.phone, input.date, startMin)) {
        throw conflict("duplicate", "You already have a booking at that time.");
      }
      const result = placeReservation(tx, { ...input, startMin }, ctx);
      if (!result) throw conflict("slot_taken", "That time was just taken. Pick another time.");
      return result;
    },
    { behavior: "immediate" },
  );

  log.info("reservation created", {
    reservationId: placed.row.id,
    date: input.date,
    time: input.time,
    party: input.partySize,
    table: placed.tableLabel,
    phone: input.phone,
  });
  return { reservation: toReservationView(placed.row, placed.tableLabel) };
}

export function updateReservationStatus(
  id: string,
  input: UpdateReservationInput,
  ctx: Ctx,
): { reservation: ReservationView } {
  return ctx.db.transaction(
    (tx) => {
      const found = tx
        .select({ r: reservations, label: diningTables.label })
        .from(reservations)
        .innerJoin(diningTables, eq(diningTables.id, reservations.tableId))
        .where(eq(reservations.id, id))
        .get();
      if (!found) throw notFound("We couldn't find that booking.");
      if (found.r.status !== "booked") {
        throw conflict("invalid_transition", `This booking is already ${STATUS_WORDS[found.r.status]}.`);
      }
      tx.update(reservations).set({ status: input.status }).where(eq(reservations.id, id)).run();
      log.info("reservation status changed", { reservationId: id, status: input.status });
      return { reservation: toReservationView({ ...found.r, status: input.status }, found.label) };
    },
    { behavior: "immediate" },
  );
}
