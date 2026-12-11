/** Calendar helpers for "YYYY-MM-DD" strings. Dates are plain calendar days (UTC math), never shifted by the browser's zone. */
import type { Locale } from "@/lib/i18n";

const INTL_LOCALE: Record<Locale, string> = { en: "en-GB", hi: "hi-IN" };

function toUtc(date: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function addDays(date: string, days: number): string {
  const next = toUtc(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

const format = (locale: Locale, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(INTL_LOCALE[locale], { ...options, timeZone: "UTC" });

const RELATIVE: Record<Locale, { today: string; tomorrow: string }> = {
  en: { today: "Today", tomorrow: "Tomorrow" },
  hi: { today: "आज", tomorrow: "कल" },
};

export function dayChipLabel(date: string, today: string, locale: Locale = "en"): { top: string; bottom: string } {
  const top =
    date === today
      ? RELATIVE[locale].today
      : date === addDays(today, 1)
        ? RELATIVE[locale].tomorrow
        : format(locale, { weekday: "short" }).format(toUtc(date));
  return { top, bottom: format(locale, { day: "numeric", month: "short" }).format(toUtc(date)) };
}

export function longDateLabel(date: string, locale: Locale = "en"): string {
  return format(locale, { weekday: "long", day: "numeric", month: "long" }).format(toUtc(date));
}

/** "19:30" → minutes after midnight. */
export function minutesOf(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

const UNITS: Record<Locale, { min: string; hour: string }> = {
  en: { min: "min", hour: "h" },
  hi: { min: "मिनट", hour: "घंटे" },
};

/** Minutes → "45 min", "1 h", "1 h 05 min" (or the Hindi equivalent). */
export function durationLabel(minutes: number, locale: Locale = "en"): string {
  const unit = UNITS[locale];
  if (minutes < 60) return `${minutes} ${unit.min}`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} ${unit.hour}` : `${hours} ${unit.hour} ${String(rest).padStart(2, "0")} ${unit.min}`;
}
