import { AppError } from "./errors";

const WINDOW_MS = 60_000;
const MAX_TRACKED_CLIENTS = 10_000;
const hits = new Map<string, number[]>();

function forgetIdleClients(nowMs: number): void {
  for (const [key, times] of hits) {
    if (times.every((t) => nowMs - t >= WINDOW_MS)) hits.delete(key);
  }
}

export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "local";
}

/** Sliding-window limit per client and bucket; throws a 429 AppError when exceeded. */
export function rateLimit(request: Request, bucket: string, limit: number, nowMs: number = Date.now()): void {
  if (hits.size > MAX_TRACKED_CLIENTS) forgetIdleClients(nowMs);
  const key = `${bucket}:${clientKey(request)}`;
  const recent = (hits.get(key) ?? []).filter((t) => nowMs - t < WINDOW_MS);
  if (recent.length >= limit) {
    const retryAfterSec = Math.max(1, Math.ceil((recent[0] + WINDOW_MS - nowMs) / 1000));
    hits.set(key, recent);
    throw new AppError(
      "rate_limited",
      429,
      `Too many requests. Try again in ${retryAfterSec} seconds.`,
      retryAfterSec,
    );
  }
  recent.push(nowMs);
  hits.set(key, recent);
}

export function resetRateLimits(): void {
  hits.clear();
}
