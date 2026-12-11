/**
 * GET /api/insights: "today at a glance" for the manager.
 * Times are "HH:MM" in the restaurant time zone; every number is derived from today's bookings,
 * seatings and waitlist with the same interval model the host stand uses.
 */

/** Where a half-hour sits relative to now. */
export type BucketPhase = "past" | "now" | "ahead";

/** Peak seats in use (past) or expected in use (ahead) during one half-hour of service. */
export type SeatsBucket = { time: string; endTime: string; seats: number; phase: BucketPhase };

/** Share of service time a table is booked or occupied today. */
export type TableUtilisation = { tableId: number; label: string; seats: number; busyMin: number; sharePct: number };

export type InsightsResponse = {
  now: { date: string; time: string; label: string };
  service: { open: string; close: string; minutes: number };
  covers: {
    /** Guests on today's booked, seated and finished reservations. */
    booked: number;
    /** Guests seated without a booking today (walk-ins and the waitlist). */
    walkIns: number;
    seatedNow: number;
    totalSeats: number;
    occupancyPct: number;
  };
  bookings: { total: number; arrived: number; toArrive: number; lateNow: number; noShows: number; cancelled: number };
  waitlist: { parties: number; covers: number; longestQuoteMin: number | null };
  seatsByTime: { buckets: SeatsBucket[]; busiest: { time: string; seats: number } | null; totalSeats: number };
  tables: TableUtilisation[];
};
