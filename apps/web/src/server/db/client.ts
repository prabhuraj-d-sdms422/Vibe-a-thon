import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { getConfig } from "../core/config";
import * as schema from "./schema";

export type Db = BetterSQLite3Database<typeof schema>;

export function defaultMigrationsDir(): string {
  return path.join(/* turbopackIgnore: true */ process.cwd(), "drizzle");
}

/** Opens (and migrates) a SQLite database; ":memory:" gives a throwaway one for tests. */
export function openDb(file: string, migrationsFolder: string = defaultMigrationsDir()): Db {
  if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  const db = drizzle({ client: sqlite, schema });
  migrate(db, { migrationsFolder });
  return db;
}

const globalForDb = globalThis as unknown as { floorbookDb?: Db };

/** One connection per server process; kept on globalThis so dev hot reloads reuse it. */
export function getDb(): Db {
  if (!globalForDb.floorbookDb) {
    globalForDb.floorbookDb = openDb(path.resolve(/* turbopackIgnore: true */ process.cwd(), getConfig().DATABASE_PATH));
  }
  return globalForDb.floorbookDb;
}
