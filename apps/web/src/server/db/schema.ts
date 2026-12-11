import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const TABLE_SHAPES = ["round", "square", "booth", "long"] as const;
export const TABLE_ZONES = ["window", "main", "booth"] as const;
export const RESERVATION_STATUSES = ["booked", "seated", "completed", "cancelled", "no_show"] as const;
export const SEATING_SOURCES = ["reservation", "walk_in", "waitlist"] as const;
export const WAITLIST_STATUSES = ["waiting", "seated", "removed"] as const;

export const diningTables = sqliteTable("dining_tables", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  label: text("label").notNull().unique(),
  seats: integer("seats").notNull(),
  minSeats: integer("min_seats").notNull(),
  shape: text("shape", { enum: TABLE_SHAPES }).notNull(),
  zone: text("zone", { enum: TABLE_ZONES }).notNull(),
  x: real("x").notNull(),
  y: real("y").notNull(),
  w: real("w").notNull(),
  h: real("h").notNull(),
});

export const reservations = sqliteTable(
  "reservations",
  {
    id: text("id").primaryKey(),
    code: text("code").notNull().unique(),
    guestName: text("guest_name").notNull(),
    phone: text("phone").notNull(),
    partySize: integer("party_size").notNull(),
    date: text("date").notNull(),
    startMin: integer("start_min").notNull(),
    durationMin: integer("duration_min").notNull(),
    tableId: integer("table_id")
      .notNull()
      .references(() => diningTables.id),
    status: text("status", { enum: RESERVATION_STATUSES }).notNull().default("booked"),
    notes: text("notes").notNull().default(""),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [
    index("reservations_date_table_idx").on(t.date, t.tableId),
    index("reservations_date_status_idx").on(t.date, t.status),
  ],
);

export const seatings = sqliteTable(
  "seatings",
  {
    id: text("id").primaryKey(),
    tableId: integer("table_id")
      .notNull()
      .references(() => diningTables.id),
    partySize: integer("party_size").notNull(),
    guestName: text("guest_name").notNull(),
    source: text("source", { enum: SEATING_SOURCES }).notNull(),
    reservationId: text("reservation_id").references(() => reservations.id),
    seatedAt: integer("seated_at").notNull(),
    expectedMin: integer("expected_min").notNull(),
    leftAt: integer("left_at"),
    clearedAt: integer("cleared_at"),
  },
  (t) => [index("seatings_table_cleared_idx").on(t.tableId, t.clearedAt)],
);

export const waitlist = sqliteTable("waitlist", {
  id: text("id").primaryKey(),
  guestName: text("guest_name").notNull(),
  phone: text("phone").notNull(),
  partySize: integer("party_size").notNull(),
  joinedAt: integer("joined_at").notNull(),
  quotedMin: integer("quoted_min"),
  status: text("status", { enum: WAITLIST_STATUSES }).notNull().default("waiting"),
});

export type DiningTable = typeof diningTables.$inferSelect;
export type Reservation = typeof reservations.$inferSelect;
export type Seating = typeof seatings.$inferSelect;
export type WaitlistEntry = typeof waitlist.$inferSelect;

export const reviews = sqliteTable(
  "reviews",
  {
    id: text("id").primaryKey(),
    guestName: text("guest_name").notNull(),
    rating: integer("rating").notNull(),
    comment: text("comment").notNull().default(""),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("reviews_created_idx").on(t.createdAt)],
);

export type Review = typeof reviews.$inferSelect;
