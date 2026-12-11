/**
 * The HTTP contract for POST /api/assistant: the Floorbook assistant for guests (finding a table)
 * and the floor manager (read-only questions about tonight). Validated on the server.
 */
import { z } from "zod";

export const ASSISTANT_MODES = ["guest", "manager"] as const;
export const ASSISTANT_LOCALES = ["en", "hi"] as const;
export const MAX_ASSISTANT_TURNS = 12;
export const MAX_ASSISTANT_CHARS = 500;

const assistantTurn = z.object({
  role: z.enum(["user", "assistant"]),
  content: z
    .string()
    .trim()
    .min(1, "A message can't be empty")
    .max(MAX_ASSISTANT_CHARS, `Keep each message under ${MAX_ASSISTANT_CHARS} characters`),
});

export const assistantBody = z.object({
  mode: z.enum(ASSISTANT_MODES, { error: 'mode must be "guest" or "manager"' }),
  locale: z.enum(ASSISTANT_LOCALES, { error: 'locale must be "en" or "hi"' }).default("en"),
  messages: z
    .array(assistantTurn)
    .min(1, "Ask a question first")
    .max(MAX_ASSISTANT_TURNS, `Send at most ${MAX_ASSISTANT_TURNS} messages`)
    .refine((turns) => turns.at(-1)?.role === "user", "The last message must come from the user"),
});

export type AssistantMode = (typeof ASSISTANT_MODES)[number];
export type AssistantLocale = (typeof ASSISTANT_LOCALES)[number];
export type AssistantTurn = z.infer<typeof assistantTurn>;
export type AssistantBody = z.input<typeof assistantBody>;
export type AssistantRequest = z.output<typeof assistantBody>;

/** A slot the assistant checked is open; the guest confirms it on the booking form. */
export type AssistantProposal = { partySize: number; date: string; time: string };
export type AssistantResponse = { reply: string; proposal?: AssistantProposal };
