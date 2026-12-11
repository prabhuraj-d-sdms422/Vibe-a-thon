import type { RunResult } from "better-sqlite3";
import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import type { Now } from "../core/clock";
import type { Config } from "../core/config";
import type { Db } from "../db/client";
import type * as schema from "../db/schema";

/** A database handle or an open transaction on it. */
export type Executor = BaseSQLiteDatabase<"sync", RunResult, typeof schema>;

/** Everything a service needs: the database, "now" in the restaurant time zone and the configuration. */
export type Ctx = { db: Db; now: Now; config: Config };
