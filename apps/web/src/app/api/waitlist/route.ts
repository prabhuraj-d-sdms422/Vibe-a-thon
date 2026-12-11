import { createWaitlistBody } from "@/shared/contract";
import { handle, json, readJson } from "@/server/core/errors";
import { rateLimit } from "@/server/core/rate-limit";
import { appContext } from "@/server/services/app-context";
import { addToWaitlist } from "@/server/services/waitlist";

const JOINS_PER_MINUTE = 30;

export const POST = handle(async (request: Request) => {
  rateLimit(request, "waitlist", JOINS_PER_MINUTE);
  const body = createWaitlistBody.parse(await readJson(request));
  return json(addToWaitlist(body, appContext()), 201);
});
