import { describe, expect, it } from "vitest";
import { parseHHMM as m } from "../core/time";
import { quoteWaits, recommendNow, tableState, type SeatingInfo } from "./floor";
import { assignTable, availability, expectedMinutes } from "./schedule";
import type { Interval, TableSpec } from "./types";

const table = (id: number, label: string, seats: number, minSeats: number): TableSpec => ({ id, label, seats, minSeats });
const W1 = table(1, "W1", 2, 1);
const W2 = table(2, "W2", 2, 1);
const M1 = table(3, "M1", 4, 2);
const M2 = table(4, "M2", 4, 2);
const B1 = table(5, "B1", 6, 4);
const L1 = table(6, "L1", 8, 5);
const TABLES = [W1, W2, M1, M2, B1, L1];

const booking = (t: TableSpec, start: string, size: number, name = "Chen"): Interval => ({
  tableId: t.id,
  start: m(start),
  end: m(start) + expectedMinutes(size),
  kind: "booking",
  reservationId: `${name}-${start}`,
  name,
  size,
});
const seated = (t: TableSpec, start: number, end: number): Interval => ({ tableId: t.id, start, end, kind: "seated" });

describe("expectedMinutes", () => {
  it("grows with the party size", () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8].map(expectedMinutes)).toEqual([75, 75, 90, 90, 105, 105, 120, 120]);
  });
});

describe("assignTable", () => {
  it("puts a party of 2 on a 2-top when one is free", () => {
    expect(assignTable(TABLES, [], 2, m("19:00"))?.table.label).toBe("W1");
  });

  it("never overlaps an existing interval", () => {
    const busy = [booking(W1, "19:00", 2), booking(W2, "18:30", 2)];
    expect(assignTable(TABLES, busy, 2, m("19:30"))?.table.label).toBe("M1");
    const full = [...busy, booking(M1, "19:00", 4), booking(M2, "19:00", 4)];
    expect(assignTable(TABLES, full, 2, m("19:30"))).toBeNull();
  });

  it("prefers the table with the least idle time before the booking", () => {
    const busy = [booking(W1, "16:00", 2), booking(W2, "17:30", 2)];
    const result = assignTable(TABLES, busy, 2, m("19:00"));
    expect(result?.table.label).toBe("W2");
    expect(result?.reason).toBe("Seats 2, free for the rest of the night");
  });

  it("explains until when the table is free", () => {
    const busy = [booking(W1, "21:00", 2)];
    expect(assignTable([W1], busy, 2, m("19:00"))?.reason).toBe("Seats 2, free until 21:00");
  });

  it("refuses parties outside a table's min and max seats", () => {
    expect(assignTable([B1], [], 2, m("19:00"))).toBeNull();
    expect(assignTable([M1], [], 5, m("19:00"))).toBeNull();
  });
});

describe("availability", () => {
  const slots = [m("18:00"), m("19:00"), m("20:00"), m("21:00")];

  it("disables a time when the only fitting table is booked", () => {
    const result = availability(TABLES, [booking(L1, "19:00", 8)], 8, slots, null);
    expect(result).toEqual([
      { time: "18:00", available: false },
      { time: "19:00", available: false },
      { time: "20:00", available: false },
      { time: "21:00", available: true },
    ]);
  });

  it("disables times that have already passed today", () => {
    const result = availability(TABLES, [], 2, slots, m("18:10"));
    expect(result.map((s) => s.available)).toEqual([false, true, true, true]);
  });
});

describe("quoteWaits", () => {
  it("quotes 0 when a fitting table is free now", () => {
    expect(quoteWaits(TABLES, [], [{ id: "a", partySize: 2 }], m("19:00"), m("23:00")).get("a")).toBe(0);
  });

  it("quotes when the fitting table frees up and pushes the next party in line later", () => {
    const now = m("19:00");
    const busy = [seated(B1, now - 80, now + 25), seated(L1, now - 10, now + 110)];
    const quotes = quoteWaits(
      TABLES,
      busy,
      [
        { id: "first", partySize: 6 },
        { id: "second", partySize: 5 },
      ],
      now,
      m("23:00"),
    );
    expect(quotes.get("first")).toBe(25);
    expect(quotes.get("second")).toBe(110);
  });

  it("returns null when nothing frees up before close", () => {
    const now = m("22:00");
    const busy = [seated(L1, now - 10, now + 110)];
    expect(quoteWaits([L1], busy, [{ id: "x", partySize: 8 }], now, m("23:00")).get("x")).toBeNull();
  });
});

describe("tableState", () => {
  const now = m("19:00");
  const party = (elapsedMin: number, left = false): SeatingInfo => ({
    seatingId: "s1",
    name: "Rossi",
    size: 3,
    seatedAt: 0,
    expectedMin: 90,
    elapsedMin,
    left,
  });
  const soon = { reservationId: "r1", startMin: m("19:20"), durationMin: 90, name: "Mehta", size: 4 };

  it("covers all five states", () => {
    expect(tableState(null, [], now).state).toBe("free");
    expect(tableState(null, [soon], now)).toMatchObject({
      state: "reserved_soon",
      next: { time: "19:20", name: "Mehta", size: 4 },
    });
    expect(tableState(party(30), [], now).state).toBe("seated");
    expect(tableState(party(95), [], now).state).toBe("running_long");
    expect(tableState(party(80, true), [], now).state).toBe("needs_reset");
  });

  it("is free (with a next booking) when the booking is more than 30 minutes away", () => {
    const later = { ...soon, startMin: m("20:30") };
    expect(tableState(null, [later], now)).toMatchObject({ state: "free", next: { time: "20:30" } });
  });
});

describe("recommendNow", () => {
  const now = m("19:00");

  it("prefers the reservation's own table and ignores that booking as a conflict", () => {
    const own = booking(M2, "19:00", 4, "Mehta");
    const result = recommendNow(TABLES, [own], 4, now, { excludeReservationId: own.reservationId, preferTableId: M2.id });
    expect(result.best?.label).toBe("M2");
    expect(result.best?.reason).toBe("Their booked table. Seats 4, free for the rest of the night");
  });

  it("warns about a booking that starts before the party would finish", () => {
    const result = recommendNow([M1, M2], [booking(M1, "20:15", 4, "Chen")], 4, now);
    expect(result.best?.label).toBe("M2");
    expect(result.options.find((o) => o.label === "M1")).toEqual({
      tableId: M1.id,
      label: "M1",
      fits: false,
      warning: "Booked at 20:15 for Chen, 4",
    });
  });

  it("leaves out occupied tables and says when nothing fits", () => {
    const result = recommendNow([M1, B1], [seated(M1, now - 30, now + 60)], 4, now);
    expect(result.options.map((o) => o.label)).toEqual(["B1"]);
    expect(result.best?.label).toBe("B1");
    expect(recommendNow([M1], [seated(M1, now - 30, now + 60)], 4, now).best).toBeNull();
  });
});
