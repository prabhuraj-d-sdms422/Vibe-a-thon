#!/usr/bin/env bash
# UserPromptSubmit hook: appends every prompt typed into Claude Code to PROMPTS.md.
#
# - Logs only the prompt the user typed, never the transcript or system context;
#   app notifications that arrive as prompts (finished background tasks etc.) are skipped.
# - Redacts API keys, tokens and email addresses before anything reaches the disk.
# - The first /kickoff starts a fresh log, so the file holds the build's prompts only.
# - Writes nothing to stdout: UserPromptSubmit stdout would be added to the model's context.
# - Exits 0, or 1 on failure (a non-blocking error). Never 2, which would block the prompt.

log_file="${CLAUDE_PROJECT_DIR:-$PWD}/PROMPTS.md"

fail() {
  echo "log-prompt: $1" >&2
  exit 1
}

prompt="$(jq -r '
  (.prompt // "")
  | gsub("<(system-reminder|task-notification|side-sessions-event|ci-monitor-event)>[\\s\\S]*?</\\1>"; "")
  | gsub("sk-ant-[A-Za-z0-9_-]{8,}|sk-(proj-)?[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xox[abprs]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{30,}|AKIA[0-9A-Z]{16}"; "[REDACTED-SECRET]")
  | gsub("[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}"; "[REDACTED-EMAIL]")
  | sub("^\\s+"; "") | sub("\\s+$"; "")
' 2>/dev/null)" || fail "could not parse the hook input"

# Nothing but whitespace: nothing to log.
[[ -n "${prompt//[[:space:]]/}" ]] || exit 0

header='# Prompts

Every prompt typed into Claude Code while building this project, in order. Captured automatically by a `UserPromptSubmit` hook ([`.claude/hooks/log-prompt.sh`](.claude/hooks/log-prompt.sh)). Secrets and email addresses are redacted. Prompts the agent wrote for its own subagents are not included.
'

starts_build=false
[[ "$prompt" =~ ^[[:space:]]*/kickoff([[:space:]]|$) ]] && starts_build=true

if [[ ! -s "$log_file" ]] || { $starts_build && ! grep -q '^> */kickoff' "$log_file"; }; then
  printf '%s' "$header" > "$log_file" || fail "cannot write $log_file"
fi

count="$(grep -c '^## Prompt ' "$log_file")" || true
next=$(( ${count:-0} + 1 ))

{
  printf '\n## Prompt %d — %s\n\n' "$next" "$(date '+%Y-%m-%d %H:%M:%S %Z')"
  printf '%s\n' "$prompt" | sed 's/^/> /'
} >> "$log_file" || fail "cannot write $log_file"

exit 0
