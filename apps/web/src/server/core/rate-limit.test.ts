import { beforeEach, describe, expect, it } from "vitest";
import { AppError } from "./errors";
import { rateLimit, resetRateLimits } from "./rate-limit";

const from = (ip: string) => new Request("http://localhost/api/reservations", { headers: { "x-forwarded-for": `${ip}, 10.0.0.1` } });

describe("rateLimit", () => {
  beforeEach(resetRateLimits);

  it("allows up to the limit per client and minute, then answers 429 with a retry time", () => {
    const t0 = 1_000_000;
    for (let i = 0; i < 3; i++) rateLimit(from("1.1.1.1"), "test", 3, t0 + i);
    let error: unknown;
    try {
      rateLimit(from("1.1.1.1"), "test", 3, t0 + 10_000);
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).status).toBe(429);
    expect((error as AppError).retryAfterSec).toBe(50);
    expect(() => rateLimit(from("2.2.2.2"), "test", 3, t0 + 10_000)).not.toThrow();
    expect(() => rateLimit(from("1.1.1.1"), "test", 3, t0 + 60_001)).not.toThrow();
  });
});
