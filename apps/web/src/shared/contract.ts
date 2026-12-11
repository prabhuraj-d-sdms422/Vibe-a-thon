/**
 * The HTTP contract between the Floorbook server (src/app/api, src/server) and the UI.
 * Request schemas are validated on the server; response types are what the UI renders.
 * Times on the wire are "HH:MM" in the restaurant time zone, dates "YYYY-MM-DD".
 */
import { z } from "zod";

export const MAX_PARTY = 8;

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 19:30");
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2026-12-11");
const partySize = z.coerce
  .number({ error: "Party size must be a number" })
  .int("Party size must be a whole number")
  .min(1, "A party needs at least 1 guest")
  .max(MAX_PARTY, `For ${MAX_PARTY + 1} or more guests, call the restaurant`);
const guestName = z
  .string()
  .trim()
  .min(1, "Enter the guest's name")
  .max(60, "Keep the name under 60 characters")
  .regex(/^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u, "Use letters, spaces, apostrophes or hyphens in the name");
const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9 ()-]{7,20}$/, "Enter a phone number with 7 to 15 digits")
  .refine((value) => {
    const digits = value.replace(/\D/g, "").length;
    return digits >= 7 && digits <= 15;
  }, "Enter a phone number with 7 to 15 digits");

export const availabilityQuery = z.object({ date, party: partySize });

export const createReservationBody = z.object({
  guestName,
  phone,
  partySize,
  date,
  time,
  notes: z.string().trim().max(280, "Keep notes under 280 characters").optional().default(""),
  /** A table the guest picked on the map; omitted means "best available". */
  tableId: z.coerce.number().int().positive().optional(),
});

export const tableChoicesQuery = z.object({ date, time, party: partySize });

export const updateReservationBody = z.object({
  status: z.enum(["cancelled", "no_show"]),
});

export const recommendationQuery = z.object({
  party: partySize,
  reservationId: z.string().uuid().optional(),
});

export const createSeatingBody = z.object({
  tableId: z.coerce.number().int().positive(),
  partySize,
  guestName,
  reservationId: z.string().uuid().optional(),
  waitlistId: z.string().uuid().optional(),
  force: z.boolean().optional().default(false),
});

export const createWaitlistBody = z.object({ guestName, phone, partySize });

export type AvailabilityQuery = z.infer<typeof availabilityQuery>;
export type CreateReservationBody = z.input<typeof createReservationBody>;
export type UpdateReservationBody = z.infer<typeof updateReservationBody>;
export type CreateSeatingBody = z.input<typeof createSeatingBody>;
export type CreateWaitlistBody = z.infer<typeof createWaitlistBody>;

export type TableShape = "round" | "square" | "booth" | "long";
export type TableZone = "window" | "main" | "booth";
export type TableState = "free" | "reserved_soon" | "seated" | "running_long" | "needs_reset";
export type ReservationStatus = "booked" | "seated" | "completed" | "cancelled" | "no_show";

export type ApiError = { error: { code: string; message: string } };

export type Slot = { time: string; available: boolean };
export type AvailabilityResponse = { date: string; party: number; slots: Slot[] };

export type ReservationView = {
  id: string;
  code: string;
  guestName: string;
  partySize: number;
  date: string;
  time: string;
  tableLabel: string;
  status: ReservationStatus;
};
export type CreateReservationResponse = { reservation: ReservationView };

/** One table on the guest's map: where it is and whether this party can have it at this time. */
export type TableChoice = {
  id: number;
  label: string;
  seats: number;
  shape: TableShape;
  zone: TableZone;
  x: number;
  y: number;
  w: number;
  h: number;
  available: boolean;
};
export type TableChoicesResponse = {
  date: string;
  time: string;
  party: number;
  /** The table "best available" would give this party, or null when none fits. */
  bestTableId: number | null;
  tables: TableChoice[];
};

export type TableView = {
  id: number;
  label: string;
  seats: number;
  shape: TableShape;
  x: number;
  y: number;
  w: number;
  h: number;
  state: TableState;
  /** Present when seated, running long or needs reset (the party that sat there). */
  party?: {
    seatingId: string;
    name: string;
    size: number;
    seatedAt: number;
    expectedMin: number;
    elapsedMin: number;
  };
  /** The next booking on this table today, if any. */
  next?: { reservationId: string; time: string; name: string; size: number };
};

export type BookingView = {
  id: string;
  code: string;
  time: string;
  guestName: string;
  partySize: number;
  phone: string;
  notes: string;
  tableId: number;
  tableLabel: string;
  status: ReservationStatus;
  /** Expected dining time for the party size; the booking holds its table this long. */
  durationMin: number;
  /** Booked and 15+ minutes past its time. */
  late: boolean;
};

export type WaitlistView = {
  id: string;
  guestName: string;
  phone: string;
  partySize: number;
  joinedAt: number;
  waitedMin: number;
  /** Current estimate in minutes, recomputed on every read; null when no fitting table frees up before close. */
  quotedMin: number | null;
  position: number;
};

export type FloorResponse = {
  now: { date: string; time: string; label: string };
  tables: TableView[];
  bookings: BookingView[];
  waitlist: WaitlistView[];
  stats: { seatedCovers: number; totalSeats: number; bookingsLeft: number };
  /** Opening and closing time today, "HH:MM". */
  service: { open: string; close: string };
};

export type RecommendationResponse = {
  best: { tableId: number; label: string; reason: string } | null;
  options: { tableId: number; label: string; fits: boolean; warning?: string }[];
};

export type SeatingView = {
  id: string;
  tableId: number;
  partySize: number;
  guestName: string;
  seatedAt: number;
  expectedMin: number;
};
export type CreateSeatingResponse = { seating: SeatingView };
export type CreateWaitlistResponse = {
  entry: { id: string; quotedMin: number | null; position: number };
};
