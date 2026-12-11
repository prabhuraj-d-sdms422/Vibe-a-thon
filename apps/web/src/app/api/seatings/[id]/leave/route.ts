import { handle, json } from "@/server/core/errors";
import { uuidParam } from "@/server/core/params";
import { appContext } from "@/server/services/app-context";
import { partyLeft } from "@/server/services/seating";

export const POST = handle(async (_request: Request, context: { params: Promise<{ id: string }> }) => {
  const id = uuidParam((await context.params).id, "seating");
  return json(partyLeft(id, appContext()));
});
