import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import { nowIn } from "../core/clock";
import { getConfig } from "../core/config";
import { AppError } from "../core/errors";
import { openDb } from "../db/client";
import { diningTables } from "../db/schema";
import { createReservation, getTableChoices, updateReservationStatus } from "./booking";
import type { Ctx } from "./context";
import { getFloor } from "./floor";
import { FLOOR_PLAN } from "./seed";
import { addToWaitlist } from "./waitlist";

const MIGRATIONS = fileURLToPath(new URL("../../../drizzle", import.meta.url));
const TZ = "Asia/Kolkata";
const TODAY = "2026-12-11";
/** 19:00 in Asia/Kolkata (UTC+5:30). */
const AT_1900 = Date.UTC(2026, 11, 11, 13, 30);

function makeCtx(ms = AT_1900): Ctx {
  const db = openDb(":memory:", MIGRATIONS);
  db.insert(diningTables).values(FLOOR_PLAN).run();
  return { db, now: nowIn(TZ, ms), config: getConfig() };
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

function expectCode(fn: () => unknown, code: string): void {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe(code);
    return;
  }
  throw new Error(`expected ${code}`);
}

const idOf = (ctx: Ctx, label: string) => getFloor(ctx).tables.find((t) => t.label === label)!.id;

describe("guest table picker", () => {
  let ctx: Ctx;
  beforeEach(() => {
    ctx = makeCtx();
  });

  it("marks which tables a party can have and suggests the best fit", () => {
    const choices = getTableChoices({ date: TODAY, time: "20:00", party: 2 }, ctx);
    const best = choices.tables.find((t) => t.id === choices.bestTableId)!;
    expect(best.seats).toBe(2);
    expect(choices.tables.find((t) => t.label === "L1")!.available).toBe(false);
  });

  it("books the picked table, and refuses it once taken", () => {
    const w3 = idOf(ctx, "W3");
    expect(createReservation(guest({ tableId: w3 }), ctx).reservation.tableLabel).toBe("W3");
    expect(getTableChoices({ date: TODAY, time: "20:00", party: 2 }, ctx).tables.find((t) => t.id === w3)!.available).toBe(false);
    expectCode(() => createReservation(guest({ tableId: w3, phone: "+91 98200 16666" }), ctx), "table_taken");
  });

  it("refuses a picked table that doesn't suit the party", () => {
    expectCode(() => createReservation(guest({ partySize: 6, tableId: idOf(ctx, "W1") }), ctx), "table_unsuitable");
  });
});

describe("abuse limits and status rules", () => {
  it("caps one phone at two bookings a day", () => {
    const ctx = makeCtx();
    createReservation(guest({ time: "19:30" }), ctx);
    createReservation(guest({ time: "20:30" }), ctx);
    expectCode(() => createReservation(guest({ time: "21:30" }), ctx), "too_many_bookings");
  });

  it("allows a no-show only once the party is 15 minutes late", () => {
    const ctx = makeCtx();
    const { reservation } = createReservation(guest({ time: "19:15" }), ctx);
    expectCode(() => updateReservationStatus(reservation.id, { status: "no_show" }, ctx), "too_early");
    ctx.now = nowIn(TZ, AT_1900 + 30 * 60_000);
    expect(updateReservationStatus(reservation.id, { status: "no_show" }, ctx).reservation.status).toBe("no_show");
  });

  it("ignores yesterday's waitlist and refuses the same phone twice", () => {
    const yesterday = makeCtx(AT_1900 - 24 * 60 * 60_000);
    addToWaitlist({ guestName: "Leftover", phone: "+91 98200 17777", partySize: 8 }, yesterday);
    const ctx: Ctx = { ...yesterday, now: nowIn(TZ, AT_1900) };
    const entry = addToWaitlist({ guestName: "Kabir", phone: "+91 98200 18888", partySize: 8 }, ctx).entry;
    expect(entry.position).toBe(1);
    expectCode(() => addToWaitlist({ guestName: "Kabir", phone: "+91 98200 18888", partySize: 2 }, ctx), "already_waiting");
  });
});
