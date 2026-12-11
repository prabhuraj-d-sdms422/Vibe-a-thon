import { createSeatingBody } from "@/shared/contract";
import { handle, json, readJson } from "@/server/core/errors";
import { appContext } from "@/server/services/app-context";
import { seatParty } from "@/server/services/seating";

export const POST = handle(async (request: Request) => {
  const body = createSeatingBody.parse(await readJson(request));
  return json(seatParty(body, appContext()), 201);
});
