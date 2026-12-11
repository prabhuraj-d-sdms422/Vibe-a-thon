type Level = "info" | "warn" | "error";
type Fields = Record<string, unknown>;

const PII_KEYS = new Set(["phone"]);

/** Keeps only the last 4 digits so logs never hold a full phone number. */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return `***${digits.slice(-4)}`;
}

function scrub(fields: Fields): Fields {
  const out: Fields = {};
  for (const [key, value] of Object.entries(fields)) {
    out[key] = PII_KEYS.has(key) && typeof value === "string" ? maskPhone(value) : value;
  }
  return out;
}

function write(level: Level, msg: string, fields: Fields = {}): void {
  const line = JSON.stringify({ ts: new Date().toISOString(), level, msg, ...scrub(fields) });
  if (level === "error") console.error(line);
  else console.log(line);
}

export const log = {
  info: (msg: string, fields?: Fields) => write("info", msg, fields),
  warn: (msg: string, fields?: Fields) => write("warn", msg, fields),
  error: (msg: string, fields?: Fields) => write("error", msg, fields),
};
