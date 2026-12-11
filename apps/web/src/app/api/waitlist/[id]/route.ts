import { handle } from "@/server/core/errors";
import { uuidParam } from "@/server/core/params";
import { appContext } from "@/server/services/app-context";
import { removeFromWaitlist } from "@/server/services/waitlist";

export const DELETE = handle(async (_request: Request, context: { params: Promise<{ id: string }> }) => {
  const id = uuidParam((await context.params).id, "waitlist");
  removeFromWaitlist(id, appContext());
  return new Response(null, { status: 204 });
});
