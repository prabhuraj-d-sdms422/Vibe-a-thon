/** The HTTP contract for guest reviews: what POST /api/reviews accepts and what GET /api/reviews returns. */
import { z } from "zod";

export const MAX_COMMENT = 400;
export const MAX_RATING = 5;

export const createReviewBody = z.object({
  guestName: z
    .string()
    .trim()
    .min(1, "Enter your name")
    .max(60, "Keep the name under 60 characters")
    .regex(/^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u, "Use letters, spaces, apostrophes or hyphens in the name"),
  rating: z
    .number({ error: "Choose a rating from 1 to 5 stars" })
    .int("Choose a whole number of stars")
    .min(1, "Choose at least 1 star")
    .max(MAX_RATING, `Ratings go up to ${MAX_RATING} stars`),
  comment: z.string().trim().max(MAX_COMMENT, `Keep the review under ${MAX_COMMENT} characters`).default(""),
});

export type CreateReviewBody = z.infer<typeof createReviewBody>;

/** createdAt is epoch milliseconds. */
export type ReviewView = { id: string; guestName: string; rating: number; comment: string; createdAt: number };
export type ReviewsResponse = { average: number; count: number; reviews: ReviewView[] };
export type CreateReviewResponse = { review: ReviewView };
