import type { AvailabilityResponse, FloorResponse, Slot, TableState } from "@/shared/contract";
import { availabilityQuery, MAX_PARTY } from "@/shared/contract";
import type { AssistantMode, AssistantProposal } from "@/shared/contract-assistant";
import { z, ZodError } from "zod";
import { AppError } from "../core/errors";
import { log } from "../core/logger";
import { parseHHMM } from "../core/time";
import type { ToolCall, ToolSpec } from "./openrouter";

export type BookingRow = { time: string; name: string; party: number; table: string; status: string };

/** Read-only views of the restaurant that the tools may use. */
export type AssistantData = {
  availability(date: string, party: number): AvailabilityResponse;
  floor(): FloorResponse;
  bookings(date: string): BookingRow[];
};

export type ToolOutcome = { content: string; proposal?: AssistantProposal };

type Tool = { spec: ToolSpec; run: (args: unknown, data: AssistantData) => ToolOutcome };

const dateParam = { type: "string", description: "Date as YYYY-MM-DD" };
const partyParam = { type: "integer", minimum: 1, maximum: MAX_PARTY, description: "Number of guests" };
const proposeArgs = availabilityQuery.extend({
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "time must be HH:MM"),
});
const bookingsArgs = availabilityQuery.pick({ date: true });
const TABLE_STATES: TableState[] = ["free", "reserved_soon", "seated", "running_long", "needs_reset"];
const NEXT_ARRIVALS = 5;
const NEAREST_TIMES = 3;

function spec(name: string, description: string, properties: Record<string, unknown>): ToolSpec {
  return {
    type: "function",
    function: {
      name,
      description,
      parameters: { type: "object", properties, required: Object.keys(properties), additionalProperties: false },
    },
  };
}

const result = (value: unknown): ToolOutcome => ({ content: JSON.stringify(value) });

/** Consecutive open slots as "HH:MM-HH:MM" ranges, so a whole day fits in a few tokens. */
export function openRanges(slots: Slot[]): string[] {
  const ranges: string[] = [];
  let run: Slot[] = [];
  const close = () => {
    if (run.length) ranges.push(run.length === 1 ? run[0].time : `${run[0].time}-${run[run.length - 1].time}`);
    run = [];
  };
  for (const slot of slots) {
    if (slot.available) run.push(slot);
    else close();
  }
  close();
  return ranges;
}

function nearestOpen(slots: Slot[], time: string): string[] {
  const target = parseHHMM(time);
  return slots
    .filter((s) => s.available)
    .sort((a, b) => Math.abs(parseHHMM(a.time) - target) - Math.abs(parseHHMM(b.time) - target))
    .slice(0, NEAREST_TIMES)
    .map((s) => s.time)
    .sort();
}

const checkAvailability: Tool = {
  spec: spec(
    "check_availability",
    "List the open booking times (every 15 minutes inside each range) for a party on a date.",
    { date: dateParam, party: partyParam },
  ),
  run: (args, data) => {
    const { date, party } = availabilityQuery.parse(args);
    const ranges = openRanges(data.availability(date, party).slots);
    return result({ date, party, open_ranges: ranges, note: ranges.length ? "Bookable every 15 minutes inside each range." : "No table for this party on this date." });
  },
};

const proposeBooking: Tool = {
  spec: spec(
    "propose_booking",
    "Offer the guest one open slot to confirm. It re-checks the slot and shows the guest a confirm card; it does not create a booking.",
    { date: dateParam, time: { type: "string", description: "Time as HH:MM, on the quarter hour" }, party: partyParam },
  ),
  run: (args, data) => {
    const { date, time, party } = proposeArgs.parse(args);
    const slots = data.availability(date, party).slots;
    if (!slots.some((s) => s.time === time && s.available)) {
      return result({ ok: false, reason: "That time is not open for this party.", nearest_open: nearestOpen(slots, time) });
    }
    const proposal = { partySize: party, date, time };
    return { ...result({ ok: true, proposal, note: "The guest sees a confirm card and finishes on the booking form." }), proposal };
  },
};

const floorSummary: Tool = {
  spec: spec("get_floor_summary", "Right now: seats filled, table states, late bookings, next arrivals and the waitlist with wait quotes.", {}),
  run: (_args, data) => {
    const floor = data.floor();
    const booked = floor.bookings.filter((b) => b.status === "booked");
    const line = (b: (typeof booked)[number]) => `${b.time} ${b.guestName}, ${b.partySize} guests, table ${b.tableLabel}`;
    return result({
      now: floor.now.label,
      service_hours: `${floor.service.open}-${floor.service.close}`,
      seats_filled: `${floor.stats.seatedCovers} of ${floor.stats.totalSeats}`,
      tables_by_state: Object.fromEntries(TABLE_STATES.map((s) => [s, floor.tables.filter((t) => t.state === s).length])),
      running_long: floor.tables
        .filter((t) => t.state === "running_long" && t.party)
        .map((t) => `${t.label}: ${t.party?.name}, ${t.party?.elapsedMin} of ${t.party?.expectedMin} min`),
      late_bookings: booked.filter((b) => b.late).map(line),
      next_arrivals: booked.filter((b) => !b.late).slice(0, NEXT_ARRIVALS).map(line),
      bookings_left_today: floor.stats.bookingsLeft,
      waitlist: floor.waitlist.map(
        (w) =>
          `#${w.position} ${w.guestName}, ${w.partySize} guests, waited ${w.waitedMin} min, quote ${w.quotedMin === null ? "no table before close" : `${w.quotedMin} min`}`,
      ),
    });
  },
};

const getBookings: Tool = {
  spec: spec("get_bookings", "Bookings on a date (at most 50): time, name, party size, table and status.", { date: dateParam }),
  run: (args, data) => {
    const { date } = bookingsArgs.parse(args);
    return result({ date, bookings: data.bookings(date) });
  },
};

/** Least privilege: guests can only look up and propose times; managers get read-only floor views. */
const TOOLS: Record<AssistantMode, Tool[]> = {
  guest: [checkAvailability, proposeBooking],
  manager: [floorSummary, getBookings, checkAvailability],
};

export function toolSpecs(mode: AssistantMode): ToolSpec[] {
  return TOOLS[mode].map((t) => t.spec);
}

function parseArguments(raw: string): unknown {
  try {
    return raw.trim() ? JSON.parse(raw) : {};
  } catch {
    throw new AppError("bad_arguments", 422, "arguments must be a JSON object");
  }
}

/** Runs one tool call; every failure goes back to the model as a short error line, never thrown. */
export function runTool(mode: AssistantMode, call: ToolCall, data: AssistantData): ToolOutcome {
  const tool = TOOLS[mode].find((t) => t.spec.function.name === call.function.name);
  if (!tool) return { content: `Error: unknown tool ${call.function.name.slice(0, 40)}.` };
  try {
    return tool.run(parseArguments(call.function.arguments), data);
  } catch (error) {
    if (error instanceof ZodError) {
      const issue = error.issues[0];
      return { content: `Error: ${issue ? `${issue.path.join(".") || "arguments"}: ${issue.message}` : "invalid arguments"}.` };
    }
    if (error instanceof AppError) return { content: `Error: ${error.message}` };
    log.error("assistant: tool failed", { tool: call.function.name, error: error instanceof Error ? error.message : String(error) });
    return { content: "Error: the lookup failed. Tell the user to try again." };
  }
}
