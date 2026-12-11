import path from "node:path";
import { loadEnvConfig, updateInitialEnv } from "@next/env";
import type { NextConfig } from "next";

// The kit keeps keys in the repo-root .env; Next.js on its own only reads env files in apps/web.
// Root values join the base environment so they survive Next's reloads of the app's env files.
const dev = process.env.NODE_ENV !== "production";
const quietLog = { info: () => undefined, error: console.error };
const rootEnv = loadEnvConfig(path.resolve(process.cwd(), "../.."), dev, quietLog, true);
updateInitialEnv(rootEnv.parsedEnv ?? {});
loadEnvConfig(process.cwd(), dev, quietLog, true);

const nextConfig: NextConfig = {
  devIndicators: false,
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
