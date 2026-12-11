import { connection } from "next/server";
import { createReviewBody } from "@/shared/contract-reviews";
import { handle, json, readJson } from "@/server/core/errors";
import { rateLimit } from "@/server/core/rate-limit";
import { appContext } from "@/server/services/app-context";
import { addReview, listReviews } from "@/server/services/reviews";

const REVIEWS_PER_MINUTE = 5;

export const GET = handle(async () => {
  await connection();
  return json(listReviews(appContext()));
});

export const POST = handle(async (request: Request) => {
  rateLimit(request, "reviews", REVIEWS_PER_MINUTE);
  const body = createReviewBody.parse(await readJson(request));
  return json({ review: addReview(body, appContext()) }, 201);
});
