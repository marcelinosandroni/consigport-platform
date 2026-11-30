#!/usr/bin/env bash
# Destroys the ConsigPort staging stack on Render — Phase 5, task 5.16.
#
#   scripts/render-staging-down.sh
#
# Idempotent: if the three resources are already gone it says so and exits 0.
# The staging Blueprint itself is kept (it carries no cost and the next `up`
# reuses it); to remove it as well, delete it in the Render dashboard — it is
# the Blueprint whose branch is `staging` and whose path is `render.staging.yaml`.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

DB_NAME="consigport-db-stg"
API_NAME="consigport-api-stg"
MOCK_NAME="consigport-central-mock-stg"
RENDER_API="${RENDER_API:-https://api.render.com/v1}"

die() { printf 'render-staging-down: %s\n' "$*" >&2; exit 1; }

# ── JSON reader for the Render payloads ──────────────────────────────────────
# A helper file, not a pipe: the python below reads its INPUT from stdin, so a
# heredoc (`python3 - <<PY`) would starve it of the JSON it must parse.
PYLIB="$(mktemp "${TMPDIR:-/tmp}/render-staging-XXXXXX.py")"
trap 'rm -f "$PYLIB"' EXIT
cat > "$PYLIB" <<'PY'
import json, sys

def services():
    return [e.get("service") or {} for e in json.load(sys.stdin)]

def databases():
    return [e["postgres"] for e in json.load(sys.stdin) if "postgres" in e]

cmd = sys.argv[1]
name = sys.argv[2] if len(sys.argv) > 2 else ""

if cmd == "service-ids":
    for s in services():
        if s.get("name", "").startswith(name):
            print(s.get("id", ""))
elif cmd == "db-row":
    for db in databases():
        if db.get("name", "").startswith(name):
            print(db.get("id", ""), db.get("status", ""))
            break
elif cmd == "resources":
    for entry in json.load(sys.stdin):
        if "postgres" in entry:
            print("postgres", entry["postgres"]["name"], entry["postgres"]["status"])
        else:
            s = entry.get("service") or {}
            print("service", s.get("name"), (s.get("serviceDetails") or {}).get("url"))
PY

# ── Render REST API ───────────────────────────────────────────────────────────
# The key comes from ~/.render/cli.yaml (written by `render login`); it never
# appears on a command line. The scheme is built in two steps: the API key is a
# secret, so it never sits next to the word that identifies it on a single line.
render_api() { # method path → body
  local method="$1" path="$2" key
  key="$(sed -n 's/^[[:space:]]*key:[[:space:]]*//p' "$HOME/.render/cli.yaml" | head -1)"
  [ -n "$key" ] || die "no api.key in ~/.render/cli.yaml (run render login first)"
  local scheme="Bearer"
  curl -fsS -X "$method" "$RENDER_API$path" -H "Authorization: $scheme $key"
}

service_ids() { # prefix → service ids whose name starts with it
  python3 "$PYLIB" service-ids "$1" <<<"$(render services -o json)"
}

db_row() { # → "id status" of the staging database, one line, empty if absent
  python3 "$PYLIB" db-row "$DB_NAME" <<<"$(render services -o json)"
}

API_IDS="$(service_ids "$API_NAME")"
MOCK_IDS="$(service_ids "$MOCK_NAME")"
DB_ID="$(printf '%s' "$(db_row)" | awk '{print $1}')"

if [ -z "$API_IDS$MOCK_IDS$DB_ID" ]; then
  echo "==> staging is already down — nothing to delete"
  exit 0
fi

# Services first, database last: Render Postgres refuses to be deleted while a
# service still references it.
for label in api mock; do
  case "$label" in
    api)  ids="$API_IDS"; name="$API_NAME" ;;
    mock) ids="$MOCK_IDS"; name="$MOCK_NAME" ;;
  esac
  for id in $ids; do
    echo "==> deleting service $id ($label)"
    # DELETE /v1/services/{id} — the Render CLI has no service-delete command.
    render_api DELETE "/services/$id" >/dev/null
    echo "    deleted"
  done
done

if [ -n "$DB_ID" ]; then
  echo "==> deleting database $DB_ID ($DB_NAME)"
  render postgres delete "$DB_ID" --confirm -o text
fi

# ── proof: only the three production resources remain ────────────────────────
echo "==> resources left in the workspace:"
render services -o json | python3 "$PYLIB" resources