import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import { nowIn } from "../core/clock";
import { getConfig } from "../core/config";
import { AppError } from "../core/errors";
import { openDb } from "../db/client";
import { diningTables } from "../db/schema";
import { getAvailability, createReservation, updateReservationStatus } from "./booking";
import type { Ctx } from "./context";
import { getFloor } from "./floor";
import { FLOOR_PLAN, seedDemoData } from "./seed";
import { getRecommendation, partyLeft, resetTable, seatParty } from "./seating";
import { addToWaitlist, removeFromWaitlist } from "./waitlist";

const MIGRATIONS = fileURLToPath(new URL("../../../drizzle", import.meta.url));
const TZ = "Asia/Kolkata";
const TODAY = "2026-12-11";
/** 19:00 in Asia/Kolkata (UTC+5:30). */
const AT_1900 = Date.UTC(2026, 11, 11, 13, 30);

function makeCtx(): Ctx {
  const db = openDb(":memory:", MIGRATIONS);
  db.insert(diningTables).values(FLOOR_PLAN).run();
  return { db, now: nowIn(TZ, AT_1900), config: getConfig() };
}

function advance(ctx: Ctx, minutes: number): void {
  ctx.now = nowIn(TZ, ctx.now.ms + minutes * 60_000);
}

const guest = (overrides: Partial<Parameters<typeof createReservation>[0]> = {}) => ({
  guestName: "Asha Menon",
  phone: "+91 98200 15555",
  partySize: 2,
  date: TODAY,
  time: "20:00",
  notes: "",
  ...overrides,
});

function expectAppError(fn: () => unknown, status: number, code: string): AppError {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).status).toBe(status);
    expect((error as AppError).code).toBe(code);
    return error as AppError;
  }
  throw new Error(`expected ${code}`);
}

const tableId = (ctx: Ctx, label: string) => getFloor(ctx).tables.find((t) => t.label === label)!.id;
const stateOf = (ctx: Ctx, label: string) => getFloor(ctx).tables.find((t) => t.label === label)!.state;

describe("booking", () => {
  let ctx: Ctx;
  beforeEach(() => {
    ctx = makeCtx();
  });

  it("assigns a fitting table and returns a confirmation code", () => {
    const { reservation } = createReservation(guest(), ctx);
    expect(reservation).toMatchObject({ tableLabel: "W1", status: "booked", time: "20:00", partySize: 2 });
    expect(reservation.code).toMatch(/^FB-[2-9A-HJKMNP-Z]{4}$/);
    expect(getFloor(ctx).bookings.map((b) => b.guestName)).toEqual(["Asha Menon"]);
  });

  it("gives the last fitting table to one booking and answers the second with 409 slot_taken", () => {
    createReservation(guest({ partySize: 8, phone: "+91 98200 10001" }), ctx);
    const slot = getAvailability({ date: TODAY, party: 8 }, ctx).slots.find((s) => s.time === "20:00");
    expect(slot?.available).toBe(false);
    const error = expectAppError(
      () => createReservation(guest({ partySize: 8, phone: "+91 98200 10002" }), ctx),
      409,
      "slot_taken",
    );
    expect(error.message).toBe("That time was just taken. Pick another time.");
  });

  it("rejects the same phone booking the same time twice", () => {
    createReservation(guest(), ctx);
    expectAppError(() => createReservation(guest({ phone: "+919820015555" }), ctx), 409, "duplicate");
  });

  it("rejects past times, closed hours, off-grid times and dates out of range", () => {
    expect(expectAppError(() => createReservation(guest({ time: "18:30" }), ctx), 422, "validation").message).toBe(
      "That time has passed. Pick a later time.",
    );
    expect(expectAppError(() => createReservation(guest({ time: "22:00" }), ctx), 422, "validation").message).toBe(
      "We take bookings from 11:00 to 21:45.",
    );
    expectAppError(() => createReservation(guest({ time: "20:10" }), ctx), 422, "validation");
    expectAppError(() => createReservation(guest({ date: "2026-12-10" }), ctx), 422, "validation");
    expectAppError(() => createReservation(guest({ date: "2027-02-01" }), ctx), 422, "validation");
    expectAppError(() => createReservation(guest({ date: "2026-02-30" }), ctx), 422, "validation");
  });

  it("frees the slot as soon as a booking is cancelled", () => {
    const { reservation } = createReservation(guest({ partySize: 8 }), ctx);
    updateReservationStatus(reservation.id, { status: "cancelled" }, ctx);
    const slot = getAvailability({ date: TODAY, party: 8 }, ctx).slots.find((s) => s.time === "20:00");
    expect(slot?.available).toBe(true);
    expect(createReservation(guest({ partySize: 8, phone: "+91 98200 10003" }), ctx).reservation.tableLabel).toBe("L1");
    expectAppError(() => updateReservationStatus(reservation.id, { status: "no_show" }, ctx), 409, "invalid_transition");
  });

  it("marks a booking late 15 minutes after its time", () => {
    createReservation(guest({ time: "19:00" }), ctx);
    expect(getFloor(ctx).bookings[0].late).toBe(false);
    advance(ctx, 15);
    expect(getFloor(ctx).bookings[0].late).toBe(true);
  });
});

describe("seating and turning tables", () => {
  let ctx: Ctx;
  beforeEach(() => {
    ctx = makeCtx();
  });

  it("seats a walk-in, then party left, then table reset", () => {
    const m1 = tableId(ctx, "M1");
    const { seating } = seatParty({ tableId: m1, partySize: 4, guestName: "Fernandes", force: false }, ctx);
    expect(stateOf(ctx, "M1")).toBe("seated");
    expect(getFloor(ctx).stats.seatedCovers).toBe(4);

    advance(ctx, 91);
    expect(stateOf(ctx, "M1")).toBe("running_long");

    partyLeft(seating.id, ctx);
    expect(stateOf(ctx, "M1")).toBe("needs_reset");
    expectAppError(() => partyLeft(seating.id, ctx), 409, "already_left");
    expectAppError(
      () => seatParty({ tableId: m1, partySize: 2, guestName: "Rao", force: false }, ctx),
      409,
      "table_busy",
    );

    expect(resetTable(m1, ctx).table.state).toBe("free");
    expectAppError(() => resetTable(m1, ctx), 409, "not_needing_reset");
  });

  it("refuses occupied and too-small tables and warns about an upcoming booking", () => {
    const m1 = tableId(ctx, "M1");
    seatParty({ tableId: m1, partySize: 4, guestName: "Fernandes", force: false }, ctx);
    expect(
      expectAppError(() => seatParty({ tableId: m1, partySize: 2, guestName: "Rao", force: false }, ctx), 409, "table_busy")
        .message,
    ).toBe("M1 is occupied right now.");
    expectAppError(
      () => seatParty({ tableId: tableId(ctx, "W2"), partySize: 4, guestName: "Rao", force: false }, ctx),
      409,
      "too_small",
    );

    createReservation(guest({ partySize: 8, time: "20:00", guestName: "Iyer" }), ctx);
    const l1 = tableId(ctx, "L1");
    expect(
      expectAppError(
        () => seatParty({ tableId: l1, partySize: 6, guestName: "Walk-in", force: false }, ctx),
        409,
        "upcoming_booking",
      ).message,
    ).toBe("L1 is booked at 20:00 for Iyer. Seat anyway?");
    expect(seatParty({ tableId: l1, partySize: 6, guestName: "Walk-in", force: true }, ctx).seating.tableId).toBe(l1);
  });

  it("recommends a booked party's own table and seats the booking", () => {
    const { reservation } = createReservation(guest({ partySize: 4, time: "19:00", guestName: "Mehta" }), ctx);
    const rec = getRecommendation({ party: 4, reservationId: reservation.id }, ctx);
    expect(rec.best?.label).toBe(reservation.tableLabel);

    const tid = rec.best!.tableId;
    seatParty({ tableId: tid, partySize: 4, guestName: "Mehta", reservationId: reservation.id, force: false }, ctx);
    const floor = getFloor(ctx);
    expect(floor.bookings[0].status).toBe("seated");
    expect(floor.tables.find((t) => t.id === tid)?.state).toBe("seated");
    expect(floor.stats.bookingsLeft).toBe(0);
  });
});

describe("waitlist", () => {
  it("quotes 0 when a table is free, seats from the queue and removes entries", () => {
    const ctx = makeCtx();
    const first = addToWaitlist({ guestName: "Rao", phone: "+91 98200 17777", partySize: 8 }, ctx).entry;
    expect(first).toMatchObject({ quotedMin: 0, position: 1 });
    const second = addToWaitlist({ guestName: "Lindqvist", phone: "+91 98200 18888", partySize: 7 }, ctx).entry;
    expect(second.position).toBe(2);
    expect(second.quotedMin).toBe(120);

    seatParty({ tableId: tableId(ctx, "L1"), partySize: 8, guestName: "Rao", waitlistId: first.id, force: false }, ctx);
    const floor = getFloor(ctx);
    expect(floor.waitlist.map((w) => [w.guestName, w.position])).toEqual([["Lindqvist", 1]]);
    expect(floor.waitlist[0].quotedMin).toBe(120);

    removeFromWaitlist(second.id, ctx);
    expect(getFloor(ctx).waitlist).toEqual([]);
    expectAppError(() => removeFromWaitlist(second.id, ctx), 404, "not_found");
  });
});

describe("demo seed", () => {
  it("builds a live floor without a single overlapping booking", () => {
    const db = openDb(":memory:", MIGRATIONS);
    const ctx: Ctx = { db, now: nowIn(TZ, AT_1900), config: getConfig() };
    seedDemoData(ctx);
    const floor = getFloor(ctx);
    expect(floor.tables).toHaveLength(13);
    expect(floor.stats.totalSeats).toBe(52);
    const states = new Set(floor.tables.map((t) => t.state));
    for (const s of ["seated", "running_long", "needs_reset", "reserved_soon", "free"]) expect(states).toContain(s);
    expect(floor.bookings.find((b) => b.guestName === "Mehta")).toMatchObject({ tableLabel: "M3", late: true });
    expect(floor.waitlist.map((w) => w.guestName)).toEqual(["Rao", "Lindqvist"]);

    const booked = floor.bookings.filter((b) => b.status === "booked");
    const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
    const span = (b: (typeof booked)[number]) => [toMin(b.time), toMin(b.time) + [0, 75, 75, 90, 90, 105, 105, 120, 120][b.partySize]];
    for (const a of booked) {
      for (const b of booked) {
        if (a.id === b.id || a.tableId !== b.tableId) continue;
        const [a0, a1] = span(a);
        const [b0, b1] = span(b);
        expect(a0 < b1 && b0 < a1).toBe(false);
      }
    }
  });
});
