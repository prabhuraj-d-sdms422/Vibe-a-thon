import { updateReservationBody } from "@/shared/contract";
import { handle, json, readJson } from "@/server/core/errors";
import { uuidParam } from "@/server/core/params";
import { appContext } from "@/server/services/app-context";
import { updateReservationStatus } from "@/server/services/booking";

export const PATCH = handle(async (request: Request, context: { params: Promise<{ id: string }> }) => {
  const id = uuidParam((await context.params).id, "booking");
  const body = updateReservationBody.parse(await readJson(request));
  return json(updateReservationStatus(id, body, appContext()));
});
