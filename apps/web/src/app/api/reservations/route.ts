import { createReservationBody } from "@/shared/contract";
import { handle, json, readJson } from "@/server/core/errors";
import { rateLimit } from "@/server/core/rate-limit";
import { appContext } from "@/server/services/app-context";
import { createReservation } from "@/server/services/booking";

const BOOKINGS_PER_MINUTE = 10;

export const POST = handle(async (request: Request) => {
  rateLimit(request, "reservations", BOOKINGS_PER_MINUTE);
  const body = createReservationBody.parse(await readJson(request));
  return json(createReservation(body, appContext()), 201);
});
