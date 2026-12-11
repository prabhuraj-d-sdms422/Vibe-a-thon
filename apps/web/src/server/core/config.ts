import { z } from "zod";

/** Fast, cheap and reliable at tool calling; override with OPENROUTER_MODEL. */
export const DEFAULT_OPENROUTER_MODEL = "anthropic/claude-haiku-5.5";

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "must be HH:MM");

const timeZone = z.string().refine((tz) => {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}, "must be an IANA time zone such as Asia/Kolkata");

const configSchema = z.object({
  RESTAURANT_TZ: timeZone.default("Asia/Kolkata"),
  DATABASE_PATH: z.string().min(1).default("data/floorbook.db"),
  OPEN_TIME: hhmm.default("11:00"),
  LAST_SEATING: hhmm.default("21:45"),
  CLOSE_TIME: hhmm.default("23:00"),
  BOOKING_HORIZON_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  /** Optional: without it the assistant reports that it is off and everything else works. */
  OPENROUTER_API_KEY: z
    .string()
    .trim()
    .optional()
    .transform((key) => key || undefined),
  OPENROUTER_MODEL: z
    .string()
    .trim()
    .regex(/^[\w.:~/-]{0,100}$/, "must be an OpenRouter model id such as anthropic/claude-haiku-5.5")
    .optional()
    .transform((model) => model || DEFAULT_OPENROUTER_MODEL),
});

export type Config = z.infer<typeof configSchema>;

let cached: Config | undefined;

/** Reads and validates the environment once; an invalid value stops the server with a clear message. */
export function getConfig(): Config {
  if (cached) return cached;
  const parsed = configSchema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid configuration: ${problems}`);
  }
  cached = parsed.data;
  return cached;
}
