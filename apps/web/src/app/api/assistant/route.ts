import { runAssistant } from "@/server/ai/assistant";
import { liveData } from "@/server/ai/data";
import { assistantSettings, openRouterClient } from "@/server/ai/openrouter";
import { getConfig } from "@/server/core/config";
import { handle, json, readJson } from "@/server/core/errors";
import { rateLimit } from "@/server/core/rate-limit";
import { assistantBody } from "@/shared/contract-assistant";
import { appContext } from "@/server/services/app-context";

const ASSISTANT_REQUESTS_PER_MINUTE = 20;

export const POST = handle(async (request: Request) => {
  rateLimit(request, "assistant", ASSISTANT_REQUESTS_PER_MINUTE);
  const body = assistantBody.parse(await readJson(request));
  const { apiKey, model } = assistantSettings(getConfig());
  const ctx = appContext();
  return json(await runAssistant(body, { chat: openRouterClient(apiKey), model, data: liveData(ctx), facts: ctx }));
});
