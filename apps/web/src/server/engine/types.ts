/** A table as the engine sees it. */
export type TableSpec = { id: number; label: string; seats: number; minSeats: number };

/**
 * A stretch of time (minutes after midnight) during which a table is not available:
 * a booking, a seated party, a reset after a party left, or a simulated waitlist hold.
 */
export type Interval = {
  tableId: number;
  start: number;
  end: number;
  kind: "booking" | "seated" | "reset" | "hold";
  reservationId?: string;
  name?: string;
  size?: number;
};
