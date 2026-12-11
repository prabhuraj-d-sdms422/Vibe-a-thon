import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { nowIn } from "../core/clock";
import { getConfig } from "../core/config";
import { parseHHMM } from "../core/time";
import { openDb } from "../db/client";
import { diningTables, seatings } from "../db/schema";
import { createReservation, updateReservationStatus } from "./booking";
import type { Ctx } from "./context";
import { busiestBucket, coveredMinutes, getInsights, seatsByBucket, tableUtilisation, type GuestSpan } from "./insights";
import { FLOOR_PLAN } from "./seed";

const MIGRATIONS = fileURLToPath(new URL("../../../drizzle", import.meta.url));
const TZ = "Asia/Kolkata";
const TODAY = "2026-12-11";
/** 19:00 in Asia/Kolkata (UTC+5:30). */
const AT_1900 = Date.UTC(2026, 11, 11, 13, 30);
const MIN = 60_000;
const at = parseHHMM;

const TABLES = [
  { id: 1, label: "M1", seats: 4 },
  { id: 2, label: "W1", seats: 2 },
  { id: 3, label: "B1", seats: 6 },
];

describe("insights maths", () => {
  const spans: GuestSpan[] = [
    { tableId: 1, start: at("18:00"), end: at("19:30"), size: 4 },
    { tableId: 2, start: at("18:30"), end: at("19:00"), size: 2 },
    { tableId: 2, start: at("19:10"), end: at("20:00"), size: 2 },
    { tableId: 1, start: at("19:30"), end: at("21:00"), size: 4 },
    // Overlaps the party already on W1: a table never counts more guests than it seats.
    { tableId: 2, start: at("19:40"), end: at("20:00"), size: 2 },
    { tableId: 3, start: at("19:45"), end: at("20:00"), size: 5 },
  ];

  it("takes the peak seats in use in each half-hour and marks past, now and ahead", () => {
    const buckets = seatsByBucket(spans, TABLES, at("18:00"), at("20:00"), at("19:10"));
    expect(buckets).toEqual([
      { time: "18:00", endTime: "18:30", seats: 4, phase: "past" },
      { time: "18:30", endTime: "19:00", seats: 6, phase: "past" },
      { time: "19:00", endTime: "19:30", seats: 6, phase: "now" },
      { time: "19:30", endTime: "20:00", seats: 11, phase: "ahead" },
    ]);
    expect(busiestBucket(buckets)).toEqual({ time: "19:30", seats: 11 });
  });

  it("has no busiest time on an empty day", () => {
    expect(busiestBucket(seatsByBucket([], TABLES, at("18:00"), at("20:00"), at("19:10")))).toBeNull();
  });

  it("counts overlapping minutes once and clips them to service hours", () => {
    const covered = coveredMinutes(
      [
        { start: at("10:30"), end: at("11:30") },
        { start: at("11:00"), end: at("12:00") },
        { start: at("11:15"), end: at("11:45") },
        { start: at("22:30"), end: at("23:30") },
      ],
      at("11:00"),
      at("23:00"),
    );
    expect(covered).toBe(60 + 30);
  });

  it("ranks tables by the share of service time they are booked or occupied", () => {
    const ranked = tableUtilisation(spans, TABLES, at("18:00"), at("22:00"));
    expect(ranked.map((t) => [t.label, t.busyMin, t.sharePct])).toEqual([
      ["M1", 180, 75],
      ["W1", 80, 33],
      ["B1", 15, 6],
    ]);
  });
});

describe("getInsights", () => {
  function makeCtx(): Ctx {
    const db = openDb(":memory:", MIGRATIONS);
    db.insert(diningTables).values(FLOOR_PLAN).run();
    const config = { ...getConfig(), OPEN_TIME: "11:00", LAST_SEATING: "21:45", CLOSE_TIME: "23:00" };
    return { db, now: nowIn(TZ, AT_1900), config };
  }

  const guest = (name: string, phone: string, partySize: number, time: string) => ({
    guestName: name,
    phone,
    partySize,
    date: TODAY,
    time,
    notes: "",
  });

  it("derives covers, bookings and seats in use from today's data", () => {
    const ctx = makeCtx();
    const tables = ctx.db.select().from(diningTables).all();
    const tableId = (label: string) => tables.find((t) => t.label === label)!.id;

    createReservation(guest("Rohan Mehta", "+91 98200 10001", 4, "19:00"), ctx);
    createReservation(guest("Asha Menon", "+91 98200 10002", 2, "20:00"), ctx);
    const dropped = createReservation(guest("Kabir Shah", "+91 98200 10003", 2, "20:30"), ctx);
    updateReservationStatus(dropped.reservation.id, { status: "cancelled" }, ctx);

    const walkIn = { id: randomUUID(), source: "walk_in" as const, reservationId: null, clearedAt: null };
    ctx.db
      .insert(seatings)
      .values([
        // Seated 18:30, expected 90 min: still at L1 until 20:00.
        { ...walkIn, tableId: tableId("L1"), partySize: 3, guestName: "Walk-in", seatedAt: AT_1900 - 30 * MIN, expectedMin: 90, leftAt: null },
        // Sat 17:00, left 18:15 and the table was reset.
        {
          ...walkIn,
          id: randomUUID(),
          tableId: tableId("W4"),
          partySize: 2,
          guestName: "Walk-in",
          seatedAt: AT_1900 - 120 * MIN,
          expectedMin: 75,
          leftAt: AT_1900 - 45 * MIN,
          clearedAt: AT_1900 - 40 * MIN,
        },
      ])
      .run();

    ctx.now = nowIn(TZ, AT_1900 + 20 * MIN); // 19:20: Mehta is late.
    const insights = getInsights(ctx);

    expect(insights.covers).toMatchObject({ booked: 6, walkIns: 5, seatedNow: 3 });
    expect(insights.covers.occupancyPct).toBe(Math.round((3 / insights.covers.totalSeats) * 100));
    expect(insights.bookings).toEqual({ total: 3, arrived: 0, toArrive: 1, lateNow: 1, noShows: 0, cancelled: 1 });
    expect(insights.waitlist).toEqual({ parties: 0, covers: 0, longestQuoteMin: null });

    const seatsAt = (time: string) => insights.seatsByTime.buckets.find((b) => b.time === time);
    expect(insights.seatsByTime.buckets).toHaveLength(24);
    expect(seatsAt("17:00")).toMatchObject({ seats: 2, phase: "past" });
    expect(seatsAt("18:30")).toMatchObject({ seats: 3, phase: "past" });
    // The late booking only fills seats from now on: walk-in 3 + Mehta 4.
    expect(seatsAt("19:00")).toMatchObject({ seats: 7, phase: "now" });
    expect(seatsAt("20:00")).toMatchObject({ seats: 6, phase: "ahead" });
    expect(seatsAt("21:00")).toMatchObject({ seats: 2, phase: "ahead" });
    expect(insights.seatsByTime.busiest).toEqual({ time: "19:00", seats: 7 });

    const shares = insights.tables.map((t) => t.sharePct);
    expect(shares).toEqual([...shares].sort((a, b) => b - a));
    expect(insights.tables.find((t) => t.label === "W4")).toMatchObject({ busyMin: 75 });
  });
});
