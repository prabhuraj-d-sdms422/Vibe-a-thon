import type { CreateSeatingResponse, RecommendationResponse, SeatingView, TableView } from "@/shared/contract";
import { createSeatingBody } from "@/shared/contract";
import { and, eq, isNotNull, isNull } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import type { z } from "zod";
import { conflict, notFound } from "../core/errors";
import { log } from "../core/logger";
import { toHHMM } from "../core/time";
import { diningTables, reservations, seatings, waitlist, type Seating } from "../db/schema";
import { recommendNow } from "../engine/floor";
import { expectedMinutes, firstConflict } from "../engine/schedule";
import type { Ctx, Executor } from "./context";
import { loadDay } from "./day";
import { STATUS_WORDS, toSeatingView, toTableView } from "./views";

export type CreateSeatingInput = z.output<typeof createSeatingBody>;

export function getRecommendation(query: { party: number; reservationId?: string }, ctx: Ctx): RecommendationResponse {
  let preferTableId: number | undefined;
  if (query.reservationId) {
    const r = ctx.db.select().from(reservations).where(eq(reservations.id, query.reservationId)).get();
    if (!r) throw notFound("We couldn't find that booking.");
    if (r.date === ctx.now.date) preferTableId = r.tableId;
  }
  const day = loadDay(ctx.db, ctx.now.date, ctx.now);
  return recommendNow(day.tables, day.busy, query.party, ctx.now.minutes, {
    excludeReservationId: query.reservationId,
    preferTableId,
  });
}

function bookedReservationForToday(db: Executor, id: string, ctx: Ctx) {
  const r = db.select().from(reservations).where(eq(reservations.id, id)).get();
  if (!r) throw notFound("We couldn't find that booking.");
  if (r.status !== "booked") throw conflict("invalid_transition", `This booking is already ${STATUS_WORDS[r.status]}.`);
  if (r.date !== ctx.now.date) throw conflict("invalid_transition", `This booking is for ${r.date}, not today.`);
  return r;
}

function waitingEntry(db: Executor, id: string) {
  const entry = db.select().from(waitlist).where(eq(waitlist.id, id)).get();
  if (!entry || entry.status !== "waiting") throw notFound("That party is no longer on the waitlist.");
  return entry;
}

export function seatParty(input: CreateSeatingInput, ctx: Ctx): CreateSeatingResponse {
  const { now } = ctx;
  const seating = ctx.db.transaction(
    (tx) => {
      const table = tx.select().from(diningTables).where(eq(diningTables.id, input.tableId)).get();
      if (!table) throw notFound("We couldn't find that table.");
      const reservation = input.reservationId ? bookedReservationForToday(tx, input.reservationId, ctx) : null;
      const entry = input.waitlistId ? waitingEntry(tx, input.waitlistId) : null;

      const day = loadDay(tx, now.date, now);
      const current = day.onFloor.find((s) => s.tableId === table.id);
      if (current) {
        throw conflict(
          "table_busy",
          current.leftAt === null
            ? `${table.label} is occupied right now.`
            : `${table.label} needs resetting before the next party.`,
        );
      }
      if (input.partySize > table.seats) {
        throw conflict("too_small", `${table.label} seats ${table.seats}; this party is ${input.partySize}.`);
      }
      const expectedMin = expectedMinutes(input.partySize);
      const others = reservation ? day.busy.filter((i) => i.reservationId !== reservation.id) : day.busy;
      const clash = firstConflict(others, table.id, now.minutes, now.minutes + expectedMin);
      if (clash && !input.force) {
        throw conflict(
          "upcoming_booking",
          `${table.label} is booked at ${toHHMM(clash.start)} for ${clash.name}. Seat anyway?`,
        );
      }

      const row: Seating = {
        id: randomUUID(),
        tableId: table.id,
        partySize: input.partySize,
        guestName: input.guestName,
        source: reservation ? "reservation" : entry ? "waitlist" : "walk_in",
        reservationId: reservation?.id ?? null,
        seatedAt: now.ms,
        expectedMin,
        leftAt: null,
        clearedAt: null,
      };
      tx.insert(seatings).values(row).run();
      if (reservation) {
        tx.update(reservations).set({ status: "seated", tableId: table.id }).where(eq(reservations.id, reservation.id)).run();
      }
      if (entry) tx.update(waitlist).set({ status: "seated" }).where(eq(waitlist.id, entry.id)).run();
      log.info("party seated", { seatingId: row.id, table: table.label, party: row.partySize, source: row.source });
      return row;
    },
    { behavior: "immediate" },
  );
  return { seating: toSeatingView(seating) };
}

export function partyLeft(seatingId: string, ctx: Ctx): { seating: SeatingView } {
  return ctx.db.transaction(
    (tx) => {
      const s = tx.select().from(seatings).where(eq(seatings.id, seatingId)).get();
      if (!s) throw notFound("We couldn't find that seated party.");
      if (s.leftAt !== null) throw conflict("already_left", "This party has already left.");
      tx.update(seatings).set({ leftAt: ctx.now.ms }).where(eq(seatings.id, s.id)).run();
      if (s.reservationId) {
        tx.update(reservations).set({ status: "completed" }).where(eq(reservations.id, s.reservationId)).run();
      }
      log.info("party left", { seatingId: s.id, tableId: s.tableId });
      return { seating: toSeatingView(s) };
    },
    { behavior: "immediate" },
  );
}

export function resetTable(tableId: number, ctx: Ctx): { table: TableView } {
  return ctx.db.transaction(
    (tx) => {
      const table = tx.select().from(diningTables).where(eq(diningTables.id, tableId)).get();
      if (!table) throw notFound("We couldn't find that table.");
      const left = tx
        .select()
        .from(seatings)
        .where(and(eq(seatings.tableId, tableId), isNotNull(seatings.leftAt), isNull(seatings.clearedAt)))
        .get();
      if (!left) throw conflict("not_needing_reset", `${table.label} doesn't need resetting.`);
      tx.update(seatings).set({ clearedAt: ctx.now.ms }).where(eq(seatings.id, left.id)).run();
      log.info("table reset", { table: table.label });
      return { table: toTableView(table, loadDay(tx, ctx.now.date, ctx.now), ctx.now) };
    },
    { behavior: "immediate" },
  );
}
