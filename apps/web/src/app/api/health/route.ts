import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { getNow } from "@/server/core/clock";
import { getConfig } from "@/server/core/config";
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
  const ai_configured = Boolean(getConfig().OPENROUTER_API_KEY);
  return json(
    { status: db ? "ok" : "degraded", db, ai_configured, now: `${now.date}T${toHHMM(now.minutes)}` },
    db ? 200 : 503,
  );
});
