import type { AssistantLocale, AssistantProposal, AssistantRequest, AssistantResponse, AssistantTurn } from "@/shared/contract-assistant";
import { log } from "../core/logger";
import type { ChatClient, ChatMessage } from "./openrouter";
import { delimitUserText, systemPrompt, type PromptFacts } from "./prompt";
import { runTool, toolSpecs, type AssistantData } from "./tools";

export const MAX_TOOL_ROUNDS = 4;
export const MAX_CALLS_PER_ROUND = 4;
const MAX_TOKENS = 500;
const TEMPERATURE = 0.2;

const FALLBACK: Record<AssistantLocale, string> = {
  en: "I couldn't work that out. Try asking in a simpler way.",
  hi: "मैं इसका जवाब नहीं निकाल पाया। कृपया थोड़ा आसान तरीके से पूछें।",
};

export type AssistantDeps = { chat: ChatClient; model: string; data: AssistantData; facts: PromptFacts };

function toChatMessage(turn: AssistantTurn): ChatMessage {
  return turn.role === "user"
    ? { role: "user", content: delimitUserText(turn.content) }
    : { role: "assistant", content: turn.content };
}

function cleanReply(content: string | null, locale: AssistantLocale): string {
  const text = (content ?? "").replace(/\*\*|__|`/g, "").trim();
  return text || FALLBACK[locale];
}

/**
 * The bounded tool loop: up to MAX_TOOL_ROUNDS rounds of tool calls, then one last turn with tools
 * switched off so the model must answer in text. A successful propose_booking becomes the proposal.
 */
export async function runAssistant(input: AssistantRequest, deps: AssistantDeps): Promise<AssistantResponse> {
  const tools = toolSpecs(input.mode);
  const messages: ChatMessage[] = [
    { role: "system", content: systemPrompt(input.mode, input.locale, deps.facts) },
    ...input.messages.map(toChatMessage),
  ];
  let proposal: AssistantProposal | undefined;

  for (let round = 0; ; round++) {
    const lastRound = round >= MAX_TOOL_ROUNDS;
    const reply = await deps.chat({
      model: deps.model,
      messages,
      tools,
      tool_choice: lastRound ? "none" : "auto",
      max_tokens: MAX_TOKENS,
      temperature: TEMPERATURE,
    });
    if (lastRound || reply.toolCalls.length === 0) {
      log.info("assistant answered", { mode: input.mode, locale: input.locale, toolRounds: round, proposal: Boolean(proposal) });
      return proposal ? { reply: cleanReply(reply.content, input.locale), proposal } : { reply: cleanReply(reply.content, input.locale) };
    }
    const calls = reply.toolCalls.slice(0, MAX_CALLS_PER_ROUND);
    messages.push({ role: "assistant", content: reply.content, tool_calls: calls });
    for (const call of calls) {
      const outcome = runTool(input.mode, call, deps.data);
      if (outcome.proposal) proposal = outcome.proposal;
      messages.push({ role: "tool", tool_call_id: call.id, content: outcome.content });
    }
  }
}
