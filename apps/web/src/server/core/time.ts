/** Pure time helpers. Times of day are minutes after midnight in the restaurant time zone. */

export const MINUTES_PER_DAY = 24 * 60;

export function toHHMM(minutes: number): string {
  const m = ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export function parseHHMM(value: string): number {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}

/** True when the string is a real calendar date (the format is checked by the contract). */
export function isRealDate(date: string): boolean {
  const [y, m, d] = date.split("-").map(Number);
  const probe = new Date(Date.UTC(y, m - 1, d));
  return probe.getUTCFullYear() === y && probe.getUTCMonth() === m - 1 && probe.getUTCDate() === d;
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export function roundUpTo(minutes: number, step: number): number {
  return Math.ceil(minutes / step) * step;
}

export function roundDownTo(minutes: number, step: number): number {
  return Math.floor(minutes / step) * step;
}

/** Times every `step` minutes from `from` to `to`, both included. */
export function slotTimes(from: number, to: number, step = 15): number[] {
  const slots: number[] = [];
  for (let t = from; t <= to; t += step) slots.push(t);
  return slots;
}
