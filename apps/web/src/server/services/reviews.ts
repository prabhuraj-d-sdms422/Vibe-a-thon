import { randomUUID } from "node:crypto";
import { avg, count, desc } from "drizzle-orm";
import type { CreateReviewBody, ReviewsResponse, ReviewView } from "../../shared/contract-reviews";
import { type Review, reviews } from "../db/schema";
import type { Ctx } from "./context";

const LATEST = 8;
const DAY_MS = 86_400_000;

/** Synthetic first reviews so a new restaurant page is not empty. */
const SEED_REVIEWS = [
  { guestName: "Ananya Iyer", rating: 5, daysAgo: 2, comment: "Got a window table at sunset. The dal makhani was silky and the staff remembered it was my mother's birthday." },
  { guestName: "Rohan Kulkarni", rating: 4, daysAgo: 5, comment: "Seated quickly on a busy Friday. The biryani was excellent, dessert took a little while." },
  { guestName: "प्रिया शर्मा", rating: 5, daysAgo: 9, comment: "खाना बहुत स्वादिष्ट था और स्टाफ़ बहुत विनम्र। खिड़की वाली टेबल से नज़ारा शानदार था।" },
  { guestName: "Farhan Qureshi", rating: 4, daysAgo: 14, comment: "Booked for six and the long table was ready on time. The kebabs were the highlight." },
  { guestName: "Meera Nair", rating: 3, daysAgo: 19, comment: "Good food, but the main hall got loud after nine. Ask for a booth if you want to talk." },
  { guestName: "अमित वर्मा", rating: 5, daysAgo: 25, comment: "पनीर टिक्का और मसाला चाय दोनों बढ़िया। सेवा तेज़ और दोस्ताना थी।" },
  { guestName: "Kavya Reddy", rating: 4, daysAgo: 33, comment: "A quiet window seat for lunch. The thali is generous and fairly priced." },
  { guestName: "Arjun Mehta", rating: 5, daysAgo: 40, comment: "Our server suggested the prawn curry and it was the best thing we ate all month." },
] as const;

function toView(row: Review): ReviewView {
  return { id: row.id, guestName: row.guestName, rating: row.rating, comment: row.comment, createdAt: row.createdAt };
}

/** Inserts the synthetic reviews once, only while the table is empty. */
function seedReviewsIfEmpty(ctx: Ctx): void {
  ctx.db.transaction((tx) => {
    const existing = tx.select({ n: count() }).from(reviews).get();
    if ((existing?.n ?? 0) > 0) return;
    tx.insert(reviews)
      .values(
        SEED_REVIEWS.map(({ daysAgo, ...review }) => ({
          ...review,
          id: randomUUID(),
          createdAt: ctx.now.ms - daysAgo * DAY_MS,
        })),
      )
      .run();
  });
}

/** Average rating (one decimal), total count and the latest reviews, newest first. */
export function listReviews(ctx: Ctx): ReviewsResponse {
  seedReviewsIfEmpty(ctx);
  const stats = ctx.db.select({ n: count(), average: avg(reviews.rating) }).from(reviews).get();
  const rows = ctx.db.select().from(reviews).orderBy(desc(reviews.createdAt)).limit(LATEST).all();
  const average = Math.round(Number(stats?.average ?? 0) * 10) / 10;
  return { average, count: stats?.n ?? 0, reviews: rows.map(toView) };
}

/** Stores a validated review, stamped with the restaurant clock. */
export function addReview(input: CreateReviewBody, ctx: Ctx): ReviewView {
  seedReviewsIfEmpty(ctx);
  const row: Review = {
    id: randomUUID(),
    guestName: input.guestName,
    rating: input.rating,
    comment: input.comment,
    createdAt: ctx.now.ms,
  };
  ctx.db.insert(reviews).values(row).run();
  return toView(row);
}
