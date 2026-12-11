import { connection } from "next/server";
import { handle, json } from "@/server/core/errors";
import { appContext } from "@/server/services/app-context";
import { getInsights } from "@/server/services/insights";

export const GET = handle(async () => {
  await connection();
  return json(getInsights(appContext()));
});
