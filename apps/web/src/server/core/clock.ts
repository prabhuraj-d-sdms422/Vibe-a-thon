import { getConfig } from "./config";

/** The single source of "now": epoch ms plus the date and minute of day in the restaurant time zone. */
export type Now = { ms: number; date: string; minutes: number };

export function nowIn(timeZone: string, ms: number = Date.now()): Now {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(ms));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "00";
  return {
    ms,
    date: `${part("year")}-${part("month")}-${part("day")}`,
    minutes: Number(part("hour")) * 60 + Number(part("minute")),
  };
}

export function getNow(): Now {
  return nowIn(getConfig().RESTAURANT_TZ);
}

/** Whole minutes between an earlier epoch ms and now. */
export function minutesSince(now: Now, earlierMs: number): number {
  return Math.max(0, Math.floor((now.ms - earlierMs) / 60_000));
}

/** "Friday 11 Dec" in the restaurant time zone. */
export function dayLabel(now: Now, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "short",
  }).format(new Date(now.ms));
}
