import type { BookingView, ReservationView, SeatingView, TableView } from "@/shared/contract";
import { minutesSince, type Now } from "../core/clock";
import { toHHMM } from "../core/time";
import type { DiningTable, Reservation, Seating } from "../db/schema";
import { tableState } from "../engine/floor";
import type { Day } from "./day";

const LATE_AFTER_MIN = 15;

/** How a reservation status reads in a sentence ("This booking is already …"). */
export const STATUS_WORDS: Record<Reservation["status"], string> = {
  booked: "booked",
  seated: "seated",
  completed: "finished",
  cancelled: "cancelled",
  no_show: "marked as a no-show",
};

export function toReservationView(r: Reservation, tableLabel: string): ReservationView {
  return {
    id: r.id,
    code: r.code,
    guestName: r.guestName,
    partySize: r.partySize,
    date: r.date,
    time: toHHMM(r.startMin),
    tableLabel,
    status: r.status,
  };
}

export function toBookingView(r: Reservation, tableLabel: string, now: Now): BookingView {
  return {
    id: r.id,
    code: r.code,
    time: toHHMM(r.startMin),
    guestName: r.guestName,
    partySize: r.partySize,
    phone: r.phone,
    notes: r.notes,
    tableId: r.tableId,
    tableLabel,
    status: r.status,
    durationMin: r.durationMin,
    late: r.status === "booked" && r.date === now.date && now.minutes >= r.startMin + LATE_AFTER_MIN,
  };
}

export function toSeatingView(s: Seating): SeatingView {
  return {
    id: s.id,
    tableId: s.tableId,
    partySize: s.partySize,
    guestName: s.guestName,
    seatedAt: s.seatedAt,
    expectedMin: s.expectedMin,
  };
}

export function toTableView(table: DiningTable, day: Day, now: Now): TableView {
  const seating = day.onFloor.find((s) => s.tableId === table.id) ?? null;
  const status = tableState(
    seating && {
      seatingId: seating.id,
      name: seating.guestName,
      size: seating.partySize,
      seatedAt: seating.seatedAt,
      expectedMin: seating.expectedMin,
      elapsedMin: minutesSince(now, seating.seatedAt),
      left: seating.leftAt !== null,
    },
    day.booked
      .filter((r) => r.tableId === table.id)
      .map((r) => ({
        reservationId: r.id,
        startMin: r.startMin,
        durationMin: r.durationMin,
        name: r.guestName,
        size: r.partySize,
      })),
    now.minutes,
  );
  return {
    id: table.id,
    label: table.label,
    seats: table.seats,
    shape: table.shape,
    x: table.x,
    y: table.y,
    w: table.w,
    h: table.h,
    ...status,
  };
}
