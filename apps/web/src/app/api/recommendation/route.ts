import { connection } from "next/server";
import { recommendationQuery } from "@/shared/contract";
import { handle, json } from "@/server/core/errors";
import { queryObject } from "@/server/core/params";
import { appContext } from "@/server/services/app-context";
import { getRecommendation } from "@/server/services/seating";

export const GET = handle(async (request: Request) => {
  await connection();
  const query = recommendationQuery.parse(queryObject(request, ["party", "reservationId"]));
  return json(getRecommendation(query, appContext()));
});
