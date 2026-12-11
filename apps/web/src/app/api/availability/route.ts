import { connection } from "next/server";
import { availabilityQuery } from "@/shared/contract";
import { handle, json } from "@/server/core/errors";
import { queryObject } from "@/server/core/params";
import { appContext } from "@/server/services/app-context";
import { getAvailability } from "@/server/services/booking";

export const GET = handle(async (request: Request) => {
  await connection();
  const query = availabilityQuery.parse(queryObject(request, ["date", "party"]));
  return json(getAvailability(query, appContext()));
});
