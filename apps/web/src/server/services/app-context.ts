import { count } from "drizzle-orm";
import { getNow } from "../core/clock";
import { getConfig } from "../core/config";
import { getDb } from "../db/client";
import { diningTables } from "../db/schema";
import type { Ctx } from "./context";
import { seedDemoData } from "./seed";

const globalForSeed = globalThis as unknown as { floorbookSeedChecked?: boolean };

/** Seeds synthetic demo data when the database has no tables yet. */
export function seedIfEmpty(ctx: Ctx): boolean {
  const row = ctx.db.select({ n: count() }).from(diningTables).get();
  if ((row?.n ?? 0) > 0) return false;
  seedDemoData(ctx);
  return true;
}

/** The live context for a request: the shared database, the real clock and the configuration. */
export function appContext(): Ctx {
  const ctx: Ctx = { db: getDb(), now: getNow(), config: getConfig() };
  if (!globalForSeed.floorbookSeedChecked) {
    seedIfEmpty(ctx);
    globalForSeed.floorbookSeedChecked = true;
  }
  return ctx;
}
