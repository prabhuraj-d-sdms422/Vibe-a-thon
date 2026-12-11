import { connection } from "next/server";
import { tableChoicesQuery } from "@/shared/contract";
import { handle, json } from "@/server/core/errors";
import { queryObject } from "@/server/core/params";
import { appContext } from "@/server/services/app-context";
import { getTableChoices } from "@/server/services/booking";

/** The guest's table map: which tables a party can have at one date and time. */
export const GET = handle(async (request: Request) => {
  await connection();
  const query = tableChoicesQuery.parse(queryObject(request, ["date", "time", "party"]));
  return json(getTableChoices(query, appContext()));
});
