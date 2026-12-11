#!/usr/bin/env bash
# Scaffolds the chosen stack with the official CLIs and installs dependencies.
# Writes no application code: everything product-specific is built during the event.
#
#   bash .claude/scripts/scaffold.sh a   AI product: apps/web (Next.js) + apps/api (FastAPI + LangGraph)
#   bash .claude/scripts/scaffold.sh b   Non-AI product: apps/web (Next.js full-stack, Drizzle + SQLite)
#
# Package caches were warmed before the event, so this takes a minute or two.
set -euo pipefail

template="${1:-}"
if [[ "$template" != "a" && "$template" != "b" ]]; then
  echo "usage: scaffold.sh a|b" >&2
  exit 64
fi

root="$(git rev-parse --show-toplevel)"
cd "$root"
if [[ -e apps/web || -e apps/api ]]; then
  echo "apps/ already holds a scaffold; refusing to overwrite it" >&2
  exit 1
fi

export CI=1 NEXT_TELEMETRY_DISABLED=1 \
  npm_config_yes=true npm_config_prefer_offline=true npm_config_fund=false \
  npm_config_audit=false npm_config_update_notifier=false

log() { printf '%s %s\n' "$(date +%H:%M:%S)" "$*"; }

web_components=(
  button input textarea label field card badge dialog sheet dropdown-menu select
  tabs table tooltip separator skeleton spinner toast scroll-area progress alert
  empty item kbd switch checkbox popover command collapsible trace message bubble chart
)

scaffold_web() {
  log "create-next-app"
  npx create-next-app@latest apps/web --ts --tailwind --eslint --app --src-dir \
    --import-alias "@/*" --use-npm --disable-git --yes
  cd apps/web
  log "shadcn init"
  npx shadcn@latest init --defaults --yes
  log "shadcn components"
  npx shadcn@latest add --yes "${web_components[@]}" \
    || log "WARNING: some components failed to install; add them one at a time"
  # @types/node 24 matches the installed Node and satisfies vitest's peer range
  # (create-next-app pins ^20, which vitest 5 rejects).
  local deps=(motion zod) dev_deps=(vitest openapi-typescript @types/node@^24)
  if [[ "$template" == "b" ]]; then
    deps+=(drizzle-orm better-sqlite3)
    dev_deps+=(drizzle-kit @types/better-sqlite3)
  fi
  log "packages"
  npm install "${deps[@]}"
  npm install --save-dev "${dev_deps[@]}"
  log "web ready"
}

scaffold_api() {
  log "uv init"
  uv init apps/api --app --name api --python 3.12 --no-readme --vcs none
  cd apps/api
  rm -f main.py # uv's hello-world; the app package is written during the build
  log "dependencies"
  uv add fastapi "uvicorn[standard]" pydantic-settings sqlmodel httpx python-multipart \
    langgraph langchain langchain-anthropic langchain-openai langchain-google-genai \
    sse-starlette slowapi
  uv add --dev pytest pytest-asyncio ruff
  log "api ready"
}

write_root_package() {
  if [[ "$template" == "a" ]]; then
    cat > package.json <<'JSON'
{
  "name": "app",
  "private": true,
  "scripts": {
    "dev": "concurrently -n web,api -c cyan,magenta \"npm:dev:web\" \"npm:dev:api\"",
    "dev:web": "npm --prefix apps/web run dev",
    "dev:api": "cd apps/api && uv run uvicorn app.main:app --reload --port 8000",
    "setup": "npm install && npm --prefix apps/web install && cd apps/api && uv sync",
    "lint": "npm --prefix apps/web run lint && cd apps/api && uv run ruff check . && uv run ruff format --check .",
    "test": "npm run test:api && npm run test:web",
    "test:api": "cd apps/api && uv run pytest -q",
    "test:web": "npm --prefix apps/web exec -- vitest run --passWithNoTests",
    "typegen": "npx --prefix apps/web openapi-typescript http://localhost:8000/openapi.json -o apps/web/src/lib/api-types.ts"
  }
}
JSON
    npm install --save-dev concurrently
  else
    cat > package.json <<'JSON'
{
  "name": "app",
  "private": true,
  "scripts": {
    "dev": "npm --prefix apps/web run dev",
    "setup": "npm --prefix apps/web install",
    "lint": "npm --prefix apps/web run lint",
    "test": "npm --prefix apps/web exec -- vitest run --passWithNoTests"
  }
}
JSON
  fi
  log "root ready"
}

mkdir -p apps
(set -o pipefail; scaffold_web 2>&1 | sed -u 's/^/[web] /') &
web_pid=$!
api_pid=""
if [[ "$template" == "a" ]]; then
  (set -o pipefail; scaffold_api 2>&1 | sed -u 's/^/[api] /') &
  api_pid=$!
fi
(set -o pipefail; write_root_package 2>&1 | sed -u 's/^/[root] /')

status=0
wait "$web_pid" || { echo "[web] FAILED" >&2; status=1; }
if [[ -n "$api_pid" ]]; then
  wait "$api_pid" || { echo "[api] FAILED" >&2; status=1; }
fi
if [[ $status -eq 0 ]]; then log "scaffold $template complete"; fi
exit "$status"
