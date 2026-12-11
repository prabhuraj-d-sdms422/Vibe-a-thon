import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { getNow } from "@/server/core/clock";
import { handle, json } from "@/server/core/errors";
import { log } from "@/server/core/logger";
import { toHHMM } from "@/server/core/time";
import { appContext } from "@/server/services/app-context";

function databaseReachable(): boolean {
  try {
    appContext().db.get(sql`select 1`);
    return true;
  } catch (error) {
    log.error("health check: database unreachable", { error: error instanceof Error ? error.message : String(error) });
    return false;
  }
}

export const GET = handle(async () => {
  await connection();
  const db = databaseReachable();
  const now = getNow();
  return json({ status: db ? "ok" : "degraded", db, now: `${now.date}T${toHHMM(now.minutes)}` }, db ? 200 : 503);
});
