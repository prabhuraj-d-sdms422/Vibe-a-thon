import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createReviewBody } from "../../shared/contract-reviews";
import { nowIn } from "../core/clock";
import { getConfig } from "../core/config";
import { openDb } from "../db/client";
import type { Ctx } from "./context";
import { addReview, listReviews } from "./reviews";

const MIGRATIONS = fileURLToPath(new URL("../../../drizzle", import.meta.url));
const AT_1900 = Date.UTC(2026, 11, 11, 13, 30);

function makeCtx(ms = AT_1900): Ctx {
  return { db: openDb(":memory:", MIGRATIONS), now: nowIn("Asia/Kolkata", ms), config: getConfig() };
}

describe("reviews", () => {
  it("seeds synthetic reviews once, newest first, within the past six weeks", () => {
    const ctx = makeCtx();
    const first = listReviews(ctx);
    expect(first.count).toBe(8);
    expect(first.reviews).toHaveLength(8);
    expect(first.average).toBeGreaterThanOrEqual(3);
    expect(first.average).toBeLessThanOrEqual(5);
    const times = first.reviews.map((r) => r.createdAt);
    expect(times).toEqual([...times].sort((a, b) => b - a));
    expect(Math.min(...times)).toBeGreaterThanOrEqual(AT_1900 - 42 * 86_400_000);
    expect(listReviews(ctx).count).toBe(8);
  });

  it("adds a review at the top and updates the average", () => {
    const ctx = makeCtx();
    const before = listReviews(ctx);
    const review = addReview(createReviewBody.parse({ guestName: "  Neha Joshi ", rating: 1, comment: " Cold food. " }), ctx);
    expect(review).toMatchObject({ guestName: "Neha Joshi", rating: 1, comment: "Cold food.", createdAt: AT_1900 });
    const after = listReviews(ctx);
    expect(after.count).toBe(before.count + 1);
    expect(after.reviews[0].id).toBe(review.id);
    expect(after.reviews).toHaveLength(8);
    expect(after.average).toBeLessThan(before.average);
  });

  it("rejects ratings outside 1 to 5, bad names and long comments", () => {
    expect(createReviewBody.safeParse({ guestName: "Asha", rating: 0 }).success).toBe(false);
    expect(createReviewBody.safeParse({ guestName: "Asha", rating: 6 }).success).toBe(false);
    expect(createReviewBody.safeParse({ guestName: "Asha", rating: 4.5 }).success).toBe(false);
    expect(createReviewBody.safeParse({ guestName: "<script>", rating: 4 }).success).toBe(false);
    expect(createReviewBody.safeParse({ guestName: "Asha", rating: 4, comment: "x".repeat(401) }).success).toBe(false);
    expect(createReviewBody.parse({ guestName: "अमित वर्मा", rating: 5 }).comment).toBe("");
  });
});
