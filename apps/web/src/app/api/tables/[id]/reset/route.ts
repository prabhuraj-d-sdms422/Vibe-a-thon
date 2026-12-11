import { handle, json } from "@/server/core/errors";
import { tableIdParam } from "@/server/core/params";
import { appContext } from "@/server/services/app-context";
import { resetTable } from "@/server/services/seating";

export const POST = handle(async (_request: Request, context: { params: Promise<{ id: string }> }) => {
  const id = tableIdParam((await context.params).id);
  return json(resetTable(id, appContext()));
});
