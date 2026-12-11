import { z } from "zod";
import type { Config } from "../core/config";
import { AppError } from "../core/errors";
import { log } from "../core/logger";

export const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const TIMEOUT_MS = 20_000;
const MAX_ATTEMPTS = 2;

const toolCallSchema = z.object({
  id: z.string().min(1),
  type: z.literal("function").default("function"),
  function: z.object({ name: z.string(), arguments: z.string().default("") }),
});

const completionSchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({
          content: z.string().nullish(),
          tool_calls: z.array(toolCallSchema).nullish(),
        }),
      }),
    )
    .min(1),
});

export type ToolCall = z.output<typeof toolCallSchema>;
export type ToolSpec = {
  type: "function";
  function: { name: string; description: string; parameters: Record<string, unknown> };
};
export type ChatMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };
export type ChatRequest = {
  model: string;
  messages: ChatMessage[];
  tools: ToolSpec[];
  tool_choice: "auto" | "none";
  max_tokens: number;
  temperature: number;
};
export type ChatReply = { content: string | null; toolCalls: ToolCall[] };
/** One model turn: the conversation so far in, the model's text or tool calls out. */
export type ChatClient = (request: ChatRequest) => Promise<ChatReply>;

type Attempt = { ok: true; reply: ChatReply } | { ok: false; retryable: boolean; timedOut: boolean };

export function assistantSettings(config: Config): { apiKey: string; model: string } {
  if (!config.OPENROUTER_API_KEY) {
    throw new AppError("ai_not_configured", 503, "The assistant is off. Add OPENROUTER_API_KEY to .env to turn it on.");
  }
  return { apiKey: config.OPENROUTER_API_KEY, model: config.OPENROUTER_MODEL };
}

/** Provider text can echo request details; keep logs short and never hold anything key-shaped. */
function masked(text: string): string {
  return text.replace(/sk-[\w-]{4,}/g, "sk-***").slice(0, 300);
}

async function attemptOnce(apiKey: string, request: ChatRequest, fetchImpl: typeof fetch): Promise<Attempt> {
  let response: Response;
  try {
    response = await fetchImpl(OPENROUTER_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "X-Title": "Floorbook" },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    log.warn("assistant: provider unreachable", { timedOut, error: masked(String(error)) });
    return { ok: false, retryable: true, timedOut };
  }
  if (!response.ok) {
    const detail = masked(await response.text().catch(() => ""));
    log.error("assistant: provider error", { status: response.status, detail });
    return { ok: false, retryable: response.status >= 500, timedOut: false };
  }
  const parsed = completionSchema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) {
    log.error("assistant: unexpected provider response", { issue: parsed.error.issues[0]?.message });
    return { ok: false, retryable: false, timedOut: false };
  }
  const message = parsed.data.choices[0].message;
  return { ok: true, reply: { content: message.content ?? null, toolCalls: message.tool_calls ?? [] } };
}

/** OpenRouter's OpenAI-compatible chat endpoint with a 20 s timeout and one retry on 5xx, network errors and timeouts. */
export function openRouterClient(apiKey: string, fetchImpl: typeof fetch = fetch): ChatClient {
  return async (request) => {
    for (let attempt = 1; ; attempt++) {
      const result = await attemptOnce(apiKey, request, fetchImpl);
      if (result.ok) return result.reply;
      if (!result.retryable || attempt >= MAX_ATTEMPTS) {
        throw result.timedOut
          ? new AppError("ai_unavailable", 504, "The assistant took too long to answer. Try again in a moment.")
          : new AppError("ai_unavailable", 502, "The assistant can't answer right now. Try again in a moment.");
      }
    }
  };
}
