/** Calendar helpers for "YYYY-MM-DD" strings. Dates are treated as plain calendar days (UTC math), never shifted by the browser's zone. */

function toUtc(date: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function addDays(date: string, days: number): string {
  const next = toUtc(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });
const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const long = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

export function dayChipLabel(date: string, today: string): { top: string; bottom: string } {
  const top = date === today ? "Today" : date === addDays(today, 1) ? "Tomorrow" : weekday.format(toUtc(date));
  return { top, bottom: dayMonth.format(toUtc(date)) };
}

export function longDateLabel(date: string): string {
  return long.format(toUtc(date));
}

/** "19:30" → minutes after midnight. */
export function minutesOf(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

/** Minutes → "1 h 05 min" style duration for the floor. */
export function durationLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, "0")} min`;
}
