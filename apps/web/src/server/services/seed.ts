import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { log } from "../core/logger";
import { addDays, MINUTES_PER_DAY, parseHHMM, roundDownTo, roundUpTo } from "../core/time";
import { diningTables, seatings, waitlist, type DiningTable, type Seating } from "../db/schema";
import { expectedMinutes } from "../engine/schedule";
import { placeReservation, type PlacementInput } from "./booking";
import type { Ctx, Executor } from "./context";
import { loadDay } from "./day";
import { quoteQueue, waitingQueue } from "./floor";

type TableSeed = Omit<DiningTable, "id">;

const round2 = (label: string, x: number): TableSeed => ({
  label, seats: 2, minSeats: 1, shape: "round", zone: "window", x, y: 60, w: 76, h: 76,
});
const square4 = (label: string, x: number, y: number): TableSeed => ({
  label, seats: 4, minSeats: 2, shape: "square", zone: "main", x, y, w: 100, h: 100,
});
const booth6 = (label: string, y: number): TableSeed => ({
  label, seats: 6, minSeats: 4, shape: "booth", zone: "booth", x: 700, y, w: 220, h: 110,
});

/** 13 tables, 52 seats, laid out in a 1000 x 620 floor-plan viewBox (x, y = top-left). */
export const FLOOR_PLAN: TableSeed[] = [
  round2("W1", 90),
  round2("W2", 250),
  round2("W3", 410),
  round2("W4", 570),
  square4("M1", 90, 210),
  square4("M2", 260, 210),
  square4("M3", 430, 210),
  square4("M4", 90, 370),
  square4("M5", 260, 370),
  square4("M6", 430, 370),
  booth6("B1", 210),
  booth6("B2", 370),
  { label: "L1", seats: 8, minSeats: 5, shape: "long", zone: "main", x: 90, y: 510, w: 440, h: 80 },
];

const MINUTE_MS = 60_000;
const LAST_SEED_START = MINUTES_PER_DAY - 15;

type SeatingSeed = { table: string; name: string; size: number; seatedAgo: number; leftAgo?: number; booked?: boolean };

const SEATED: SeatingSeed[] = [
  { table: "M2", name: "Fernandes", size: 4, seatedAgo: 40 },
  { table: "W1", name: "Chen", size: 2, seatedAgo: 45, booked: true },
  { table: "B1", name: "Nakamura", size: 6, seatedAgo: 85 },
  { table: "M4", name: "Rossi", size: 3, seatedAgo: 100 },
  { table: "W3", name: "Haddad", size: 2, seatedAgo: 72, leftAgo: 3 },
];

type BookingSeed = { name: string; size: number; offset: number; notes?: string; status?: "cancelled"; table?: string };

/** Offsets are minutes after "now rounded up to the next quarter hour". */
const BOOKED_TODAY: BookingSeed[] = [
  { name: "Okafor", size: 2, offset: 15 },
  { name: "Kapoor", size: 5, offset: 30, notes: "One high chair, please.", table: "B2" },
  { name: "Lindgren", size: 2, offset: 30, status: "cancelled" },
  { name: "Iyer", size: 8, offset: 60, notes: "Birthday. They're bringing a cake." },
  { name: "Banerjee", size: 4, offset: 45 },
  { name: "Sato", size: 2, offset: 75, notes: "Window table if possible." },
  { name: "Desai", size: 3, offset: 90, notes: "Nut allergy at the table." },
  { name: "O'Brien", size: 4, offset: 120 },
  { name: "Menon", size: 6, offset: 135 },
  { name: "Kowalski", size: 2, offset: 150 },
];

const BOOKED_TOMORROW: BookingSeed[] = [
  { name: "Fischer", size: 2, offset: parseHHMM("19:30") },
  { name: "Mukherjee", size: 4, offset: parseHHMM("20:00"), notes: "Anniversary." },
  { name: "Alvarez", size: 6, offset: parseHHMM("20:30") },
];

let phoneCounter = 0;
function syntheticPhone(): string {
  phoneCounter += 1;
  return `+91 98200 1${String(4200 + phoneCounter * 37).padStart(4, "0")}`;
}

function seedSeatings(tx: Executor, tables: DiningTable[], ctx: Ctx, baseMs: number): void {
  const byLabel = new Map(tables.map((t) => [t.label, t]));
  for (const s of SEATED) {
    const table = byLabel.get(s.table);
    if (!table) continue;
    const seatedAt = baseMs - s.seatedAgo * MINUTE_MS;
    let reservationId: string | null = null;
    if (s.booked) {
      const placed = placeReservation(
        tx,
        {
          guestName: s.name,
          phone: syntheticPhone(),
          partySize: s.size,
          date: ctx.now.date,
          startMin: Math.max(0, roundDownTo(ctx.now.minutes - s.seatedAgo, 15)),
          notes: "",
          status: "seated",
          preferTableLabel: s.table,
        },
        ctx,
      );
      reservationId = placed?.row.id ?? null;
    }
    const row: Seating = {
      id: randomUUID(),
      tableId: table.id,
      partySize: s.size,
      guestName: s.name,
      source: reservationId ? "reservation" : "walk_in",
      reservationId,
      seatedAt,
      expectedMin: expectedMinutes(s.size),
      leftAt: s.leftAgo === undefined ? null : baseMs - s.leftAgo * MINUTE_MS,
      clearedAt: null,
    };
    tx.insert(seatings).values(row).run();
  }
}

function seedBookings(tx: Executor, date: string, base: number, list: BookingSeed[], ctx: Ctx): void {
  for (const b of list) {
    const startMin = base + b.offset;
    if (startMin < 0 || startMin > LAST_SEED_START) continue;
    const input: PlacementInput = {
      guestName: b.name,
      phone: syntheticPhone(),
      partySize: b.size,
      date,
      startMin,
      notes: b.notes ?? "",
      status: b.status,
      preferTableLabel: b.table,
    };
    placeReservation(tx, input, ctx);
  }
}

function seedWaitlist(tx: Executor, ctx: Ctx, baseMs: number): void {
  const entries = [
    { name: "Rao", size: 2, joinedAgo: 6 },
    { name: "Lindqvist", size: 5, joinedAgo: 2 },
  ];
  for (const e of entries) {
    tx.insert(waitlist)
      .values({
        id: randomUUID(),
        guestName: e.name,
        phone: syntheticPhone(),
        partySize: e.size,
        joinedAt: baseMs - e.joinedAgo * MINUTE_MS,
        quotedMin: null,
        status: "waiting",
      })
      .run();
  }
  const queue = waitingQueue(tx, ctx.now);
  const quotes = quoteQueue(loadDay(tx, ctx.now.date, ctx.now), queue, ctx);
  for (const e of queue) {
    tx.update(waitlist).set({ quotedMin: quotes.get(e.id) ?? null }).where(eq(waitlist.id, e.id)).run();
  }
}

/**
 * Synthetic demo data relative to now, so the floor is alive whenever the app opens.
 * Bookings go through the same placement as real ones, so the seed can never double-book;
 * service hours are not enforced so the demo works at any hour.
 */
export function seedDemoData(ctx: Ctx): void {
  const { now } = ctx;
  const baseMs = now.ms - (now.ms % MINUTE_MS) - (now.minutes % 5) * MINUTE_MS;
  ctx.db.transaction(
    (tx) => {
      tx.insert(diningTables).values(FLOOR_PLAN).run();
      const tables = tx.select().from(diningTables).all();
      seedSeatings(tx, tables, ctx, baseMs);
      seedBookings(
        tx,
        now.date,
        0,
        [{ name: "Mehta", size: 4, offset: roundDownTo(now.minutes - 15, 15), table: "M3", notes: "Celebrating a promotion." }],
        ctx,
      );
      seedBookings(tx, now.date, roundUpTo(now.minutes, 15), BOOKED_TODAY, ctx);
      seedBookings(tx, addDays(now.date, 1), 0, BOOKED_TOMORROW, ctx);
      seedWaitlist(tx, ctx, baseMs);
    },
    { behavior: "immediate" },
  );
  log.info("seeded demo data", { date: now.date, tables: FLOOR_PLAN.length });
}
