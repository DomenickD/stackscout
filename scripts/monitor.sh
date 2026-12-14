#!/usr/bin/env bash
# Checks StackScout's public /health endpoint with retry/backoff, and
# optionally installs a recurring check every 4 hours. No admin rights
# needed. On Windows (Git Bash) this uses schtasks.exe (Windows Task
# Scheduler); elsewhere it prints a crontab line to add yourself.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
TEST_JS="$ROOT_DIR/test/test.js"
LOG_FILE="$ROOT_DIR/health.log"
OLD_LOG_FILE="$ROOT_DIR/health.log.old"
MAX_LOG_BYTES=2097152
TASK_NAME="StackScout Health"

usage() {
 cat <<EOF
Usage: ./scripts/monitor.sh [--site-url URL] [--install] [--uninstall] [--no-install]

  --site-url URL   Public https://...up.railway.app URL to check.
                   Falls back to \$STACKSCOUT_SITE_URL, then an
                   interactive prompt.
  --install        After a passing check, install the 4-hour schedule.
  --uninstall      Remove the installed schedule and exit.
  --no-install     Run one check only; never touch the schedule
                   (this is what the scheduled run itself uses).

Examples:
  ./scripts/monitor.sh --site-url https://your-service.up.railway.app --install
  ./scripts/monitor.sh --uninstall
EOF
}

SITE_URL="${STACKSCOUT_SITE_URL:-}"
DO_INSTALL=0
DO_UNINSTALL=0
NO_INSTALL=0

while [ $# -gt 0 ]; do
 case "$1" in
  --site-url) SITE_URL="$2"; shift 2 ;;
  --install) DO_INSTALL=1; shift ;;
  --uninstall) DO_UNINSTALL=1; shift ;;
  --no-install) NO_INSTALL=1; shift ;;
  -h|--help) usage; exit 0 ;;
  *) echo "Unknown argument: $1" >&2; usage; exit 1 ;;
 esac
done

log_ts() { date -u +"%Y-%m-%dT%H:%M:%SZ"; }

rotate_log() {
 if [ -f "$LOG_FILE" ]; then
  local size
  size=$(wc -c < "$LOG_FILE" | tr -d ' ')
  if [ "$size" -gt "$MAX_LOG_BYTES" ]; then
   rm -f "$OLD_LOG_FILE"
   mv "$LOG_FILE" "$OLD_LOG_FILE"
  fi
 fi
}

have_schtasks() { command -v schtasks.exe >/dev/null 2>&1; }

to_win_path() {
 if command -v cygpath >/dev/null 2>&1; then cygpath -w "$1"; else printf '%s' "$1"; fi
}

uninstall_schedule() {
 if have_schtasks; then
  if schtasks.exe /query /tn "$TASK_NAME" >/dev/null 2>&1; then
   schtasks.exe /delete /tn "$TASK_NAME" /f >/dev/null
   echo "Removed scheduled task '$TASK_NAME'."
  else
   echo "No scheduled task named '$TASK_NAME' was found."
  fi
 else
  echo "schtasks.exe not found. If you added a crontab line manually, remove it with: crontab -e"
 fi
}

if [ "$DO_UNINSTALL" = "1" ]; then
 uninstall_schedule
 exit 0
fi

if [ -z "$SITE_URL" ]; then
 read -r -p "Paste your public https://...up.railway.app URL: " SITE_URL
fi
SITE_URL="${SITE_URL%/}"
if ! [[ "$SITE_URL" =~ ^https://[a-z0-9-]+\.up\.railway\.app$ ]]; then
 echo "Expected a generated Railway domain, e.g. https://your-service.up.railway.app" >&2
 exit 1
fi

NODE_BIN="$(command -v node)" || { echo "node not found on PATH" >&2; exit 1; }

run_check() {
 rotate_log
 local delays=(30 90)
 local max_attempts=$((${#delays[@]} + 1))
 local attempt=1
 while [ "$attempt" -le "$max_attempts" ]; do
  if "$NODE_BIN" "$TEST_JS" "$SITE_URL" --log; then
   echo "[$(log_ts)] StackScout check passed: $SITE_URL"
   return 0
  fi
  if [ "$attempt" -lt "$max_attempts" ]; then
   local delay="${delays[$((attempt - 1))]}"
   echo "[$(log_ts)] Check failed (attempt $attempt of $max_attempts). Retrying in ${delay}s..." >&2
   sleep "$delay"
  fi
  attempt=$((attempt + 1))
 done
 echo "[$(log_ts)] StackScout check failed after $max_attempts attempts: $SITE_URL. See $LOG_FILE." >&2
 return 1
}

if ! run_check; then
 exit 1
fi

if [ "$NO_INSTALL" = "1" ]; then
 exit 0
fi

if [ "$DO_INSTALL" != "1" ]; then
 echo "Check passed. Rerun with --install to schedule it every 4 hours (no admin rights needed)."
 exit 0
fi

if have_schtasks; then
 if schtasks.exe /query /tn "$TASK_NAME" >/dev/null 2>&1; then
  echo "Scheduled task '$TASK_NAME' already exists -- leaving it as is."
  echo "To change the URL: ./scripts/monitor.sh --uninstall, then rerun with --install."
  exit 0
 fi
 BASH_WIN="$(to_win_path "$(command -v bash)")"
 SCRIPT_WIN="$(to_win_path "$SCRIPT_DIR/monitor.sh")"
 START_TIME="$(date -d '+5 minutes' +%H:%M 2>/dev/null || date -v+5M +%H:%M)"
 schtasks.exe /create /tn "$TASK_NAME" /sc hourly /mo 4 /st "$START_TIME" \
  /tr "\"$BASH_WIN\" \"$SCRIPT_WIN\" --site-url \"$SITE_URL\" --no-install" /f >/dev/null
 echo "Installed scheduled task '$TASK_NAME' (runs every 4 hours while signed in)."
 echo "Logs: $LOG_FILE"
 echo "To remove it: ./scripts/monitor.sh --uninstall"
else
 echo "schtasks.exe not found (not Windows). Add this line with 'crontab -e' instead:"
 echo "0 */4 * * * STACKSCOUT_SITE_URL=$SITE_URL $NODE_BIN $TEST_JS --log"
fi
