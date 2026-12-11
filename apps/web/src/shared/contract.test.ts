import { describe, expect, it } from "vitest";
import { createReservationBody, createWaitlistBody } from "@/shared/contract";

const valid = { guestName: "Asha Menon", phone: "+91 98200 12345", partySize: 4, date: "2026-12-11", time: "19:30" };

describe("request contract", () => {
  it("accepts real names, including accents, apostrophes and hyphens", () => {
    for (const guestName of ["O'Brien", "Zoë Kowalski", "Anne-Marie", "J. Rao", "Walk-in"]) {
      expect(createReservationBody.safeParse({ ...valid, guestName }).success).toBe(true);
    }
  });

  it("rejects markup, empty and overlong names", () => {
    for (const guestName of ["<script>alert(1)</script>", "   ", "x".repeat(61), "Rao; DROP TABLE"]) {
      expect(createReservationBody.safeParse({ ...valid, guestName }).success).toBe(false);
    }
  });

  it("bounds party size and formats", () => {
    expect(createReservationBody.safeParse({ ...valid, partySize: 0 }).success).toBe(false);
    expect(createReservationBody.safeParse({ ...valid, partySize: 9 }).success).toBe(false);
    expect(createReservationBody.safeParse({ ...valid, time: "25:00" }).success).toBe(false);
    expect(createReservationBody.safeParse({ ...valid, phone: "call me" }).success).toBe(false);
    expect(createReservationBody.safeParse({ ...valid, phone: "-------" }).success).toBe(false);
    expect(createReservationBody.safeParse({ ...valid, phone: "+91 98200 12345 678 90" }).success).toBe(false);
    expect(createWaitlistBody.safeParse({ guestName: "Rao", phone: "+91 98200 12345", partySize: "3" }).success).toBe(true);
  });
});
