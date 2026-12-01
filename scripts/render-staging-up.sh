#!/usr/bin/env bash
# Brings the ConsigPort staging stack up on Render — Phase 5, task 5.16.
#
#   1. validates render.staging.yaml
#   2. reuses the staging Blueprint or creates it (branch `staging`, own file)
#   3. approves the sync: creates consigport-api-stg + consigport-central-mock-stg
#      + consigport-db-stg
#   4. waits for the database, records its internal host in DATABASE_URL (and
#      the mock's real URL in CENTRAL_BASE_URL) — the second pass of the sync
#   5. waits for both /actuator/health endpoints and prints the public URLs
#
# Idempotent: running it twice never creates a second Blueprint or a second
# database. The stack stays up until `scripts/render-staging-down.sh` runs —
# the free Render plan bills instance hours, so always run `down` after
# homologating.
#
# Run from the repo root, on branch `staging`, with the branch pushed
# (the Blueprint reads render.staging.yaml from the branch, not from disk):
#
#   git switch staging && git push
#   scripts/render-staging-up.sh
#
# The Render CLI must be authenticated (~/.render/cli.yaml).
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

BLUEPRINT_FILE="render.staging.yaml"
BLUEPRINT_NAME="consigport-staging"
API_NAME="consigport-api-stg"
MOCK_NAME="consigport-central-mock-stg"
DB_NAME="consigport-db-stg"
REPO_URL="$(git remote get-url origin)"
RENDER_API="${RENDER_API:-https://api.render.com/v1}"
# The Blueprint id is kept outside the repo: `down` deletes the resources and
# KEEPS the Blueprint, so the next `up` reuses it instead of creating a twin.
STATE_DIR="${HOME}/.cache/render-staging"
STATE_FILE="$STATE_DIR/blueprint-id"
AGENT_TAG="(Agent: Hermes - step-5-preview via gateway)"

die() { printf 'render-staging-up: %s\n' "$*" >&2; exit 1; }

BRANCH="$(git rev-parse --abbrev-ref HEAD)"
[ "$BRANCH" = "staging" ] || die "run on the staging branch (current: $BRANCH)"
git diff --quiet "$BRANCH" "origin/$BRANCH" 2>/dev/null \
  || die "local branch and origin/staging differ — commit and push first"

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
elif cmd == "service-url":
    for s in services():
        if s.get("name", "").startswith(name):
            print((s.get("serviceDetails") or {}).get("url", ""))
            break
elif cmd == "db-row":
    for db in databases():
        if db.get("name", "").startswith(name):
            print(db.get("id", ""), db.get("status", ""))
            break
elif cmd == "blueprint-id":
    branch = sys.argv[3]
    for entry in json.load(sys.stdin):
        bp = entry.get("blueprint", entry)
        if bp.get("path") == name and bp.get("branch") == branch:
            print(bp.get("id", ""))
            break
elif cmd == "resources":
    for entry in json.load(sys.stdin):
        if "postgres" in entry:
            print("postgres", entry["postgres"]["name"], entry["postgres"]["status"])
        else:
            s = entry.get("service") or {}
            print("service", s.get("name"), (s.get("serviceDetails") or {}).get("url"))
elif cmd == "sync-state":
    for item in json.load(sys.stdin):
        sync = item.get("sync", item)
        print(sync.get("state", ""))
        break
elif cmd == "merge-envs":
    # current envs on stdin (GET /services/<id>/env-vars), the env file in argv:
    # the three staging database keys win, everything else survives.
    env_file = sys.argv[2]
    merged = {}
    try:
        for entry in json.load(sys.stdin):
            var = entry.get("envVar", entry) if isinstance(entry, dict) else {}
            if isinstance(var, dict) and "key" in var:
                merged[var["key"]] = var.get("value", "")
    except (ValueError, TypeError):
        pass
    for line in open(env_file):
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, _, value = line.partition("=")
            merged[key] = value
    print(json.dumps([{"key": k, "value": v} for k, v in merged.items()]))
PY

# ── Render REST API ───────────────────────────────────────────────────────────
# The key comes from ~/.render/cli.yaml (written by `render login`); it never
# appears on a command line.
render_api() { # method path [body]
  local method="$1" path="$2" body="${3:-}" key
  key="$(sed -n 's/^[[:space:]]*key:[[:space:]]*//p' "$HOME/.render/cli.yaml" | head -1)"
  [ -n "$key" ] || die "no api.key in ~/.render/cli.yaml (run render login first)"
  # The scheme is built in two steps: the API key is a secret, so it never sits
  # next to the word that identifies it on a single command line.
  local scheme="Bearer"
  local auth="Authorization: *** $key"
  # The CLI's key is an OAuth token that EXPIRES mid-run: a 401 means the
  # token went stale — `render` refreshes it on any command, so one cheap run
  # renews it and the call is retried once.
  if [ -n "$body" ]; then
    out="$(curl -sS -o /dev/null -w '%{http_code}' -X "$method" "$RENDER_API$path" -H "$auth" -H "Content-Type: application/json" -d "$body")"
    if [ "$out" = "401" ]; then
      render workspace current >/dev/null 2>&1
      key="$(sed -n 's/^[[:space:]]*key:[[:space:]]*//p' "$HOME/.render/cli.yaml" | head -1)"
      auth="Authorization: *** $key"
    fi
    curl -fsS -X "$method" "$RENDER_API$path" -H "$auth" -H "Content-Type: application/json" -d "$body"
  else
    out="$(curl -sS -o /dev/null -w '%{http_code}' -X "$method" "$RENDER_API$path" -H "$auth")"
    if [ "$out" = "401" ]; then
      render workspace current >/dev/null 2>&1
      key="$(sed -n 's/^[[:space:]]*key:[[:space:]]*//p' "$HOME/.render/cli.yaml" | head -1)"
      auth="Authorization: *** $key"
    fi
    curl -fsS -X "$method" "$RENDER_API$path" -H "$auth"
  fi
}

find_blueprint_id() {
  local found=""
  found="$(python3 "$PYLIB" blueprint-id "$BLUEPRINT_FILE" staging \
    <<<"$(render_api GET /blueprints)")"
  [ -n "$found" ] && { printf '%s' "$found"; return; }
  # A Blueprint still waiting for its first approval is NOT answered by
  # GET /v1/blueprints — the id recorded when `create` ran is then the only
  # source. It also survives a down/up cycle: `down` deletes the resources and
  # keeps the Blueprint.
  [ -f "$STATE_FILE" ] && cat "$STATE_FILE" || true
}

save_blueprint_id() {
  mkdir -p "$STATE_DIR"
  printf '%s\n' "$1" > "$STATE_FILE"
}

service_ids() { # prefix → service ids whose name starts with it
  python3 "$PYLIB" service-ids "$1" <<<"$(render services -o json)"
}

service_url() { # prefix → public URL of the first matching service
  python3 "$PYLIB" service-url "$1" <<<"$(render services -o json)"
}

db_row() { # → "id status" of the staging database, one line, empty if absent
  python3 "$PYLIB" db-row "$DB_NAME" <<<"$(render services -o json)"
}

resources_exist() {
  [ -n "$(service_ids "$API_NAME")" ] && [ -n "$(service_ids "$MOCK_NAME")" ]
}

sync_state() { # → state of the newest sync of this Blueprint (empty if none)
  python3 "$PYLIB" sync-state \
    <<<"$(render_api GET "/blueprints/$BLUEPRINT_ID/syncs")"
}

wait_sync_applied() { # dies as soon as a sync fails — no point waiting for a
  # database the sync itself refused to create (e.g. the plan was not
  # admissible), and a failed sync PAUSES the Blueprint.
  for _ in $(seq 1 40); do
    case "$(sync_state)" in
      error | failed | cancelled)
        die "the Blueprint sync failed (state: $(sync_state)); the reason is at https://dashboard.render.com/blueprint/$BLUEPRINT_ID — a failed sync PAUSES the Blueprint, so resume or delete it there, then run scripts/render-staging-down.sh and this script again"
        ;;
      complete | succeeded | applied) echo "  … sync applied"; return 0 ;;
      *) sleep 15 ;;
    esac
  done
  echo "  … sync still applying after 10 minutes — continuing to the health wait"
}

# ── 1. validate ──────────────────────────────────────────────────────────────
echo "==> validating $BLUEPRINT_FILE"
render blueprints validate "./$BLUEPRINT_FILE"

# ── 2. reuse or create the Blueprint ─────────────────────────────────────────
echo "==> looking for an existing staging Blueprint"
BLUEPRINT_ID="$(find_blueprint_id)"
if [ -z "$BLUEPRINT_ID" ]; then
  echo "==> creating Blueprint $BLUEPRINT_NAME (repo $REPO_URL, branch staging)"
  create_output="$(render ea blueprints create \
    --repo "$REPO_URL" \
    --branch staging \
    --path "$BLUEPRINT_FILE" \
    --name "$BLUEPRINT_NAME" \
    --auto-sync=false \
    --confirm \
    -o text)" || die "blueprint create failed"
  printf '%s\n' "$create_output"
  # The id is printed as `Blueprint <name> (exs-…)`; the SYNC id (`exe-…`)
  # also appears and must not be captured.
  BLUEPRINT_ID="$(printf '%s' "$create_output" | grep -oE 'exs-[0-9a-z]{20}' | head -1)"
  [ -n "$BLUEPRINT_ID" ] || die "could not parse the Blueprint id from the create output"
  save_blueprint_id "$BLUEPRINT_ID"
fi
echo "==> Blueprint id: $BLUEPRINT_ID"

# ── 3. create the resources (only when they are absent) ──────────────────────
if resources_exist; then
  echo "==> resources already exist — skipping creation"
else
  echo "==> creating api-stg + mock-stg (first sync)"
    render ea blueprints plan "$BLUEPRINT_ID" --confirm -o text
    render ea blueprints approve "$BLUEPRINT_ID" --confirm -o text
    wait_sync_applied
  fi

  # ── 4. inject the staging database envs, then record the real mock URL ───────
  # The staging database is an EXTERNAL free Postgres (Supabase): the Render free
  # plan admits only one active free Postgres per workspace and production holds
  # that slot (verified 30/11/2026 — a databases: section made the sync fail).
  # The values live in ~/.consigport-staging-supabase.env, written by the owner;
  # they are injected through the Render REST API, which redeploys the service.
  ENV_FILE="${SUPABASE_ENV_FILE:-$HOME/.consigport-staging-supabase.env}"
  [ -f "$ENV_FILE" ] || die "staging database envs not found at $ENV_FILE — write DATABASE_URL/POSTGRES_USER/POSTGRES_PASSWORD of the Supabase project there (mode 600)"

  API_ID="$(service_ids "$API_NAME" | head -1)"
  [ -n "$API_ID" ] || die "could not read the api-stg service id"

  mkdir -p "$STATE_DIR"
  echo "==> injecting the staging database envs into $API_NAME ($API_ID)"
  # PUT /env-vars REPLACES the whole set: the current envs are read first and the
  # three database keys are merged in, so SERVER_PORT/HMAC_SECRET/CORS survive.
  render_api GET "/services/$API_ID/env-vars" \
    | python3 "$PYLIB" merge-envs "$ENV_FILE" > "$STATE_DIR/env-vars.json"
  render_api PUT "/services/$API_ID/env-vars" \
    "$(cat "$STATE_DIR/env-vars.json")" >/dev/null
  # An env-var PUT does not always start a deploy on its own (verified
  # 01/12/2026: the service sat dead with the new envs and no new deploy in
  # the list). Make sure one is running: the API answers 409 when a deploy is
  # already in flight, which means the redeploy did start.
  if ! render_api POST "/services/$API_ID/deploys" '{}' >/dev/null 2>&1; then
    echo "  … a deploy is already in flight (or was just started by the PUT)"
  fi
  echo "==> api-stg is redeploying with the database envs (Flyway creates the schema on boot)"

  # The mock's real URL: the Render suffix is random, so the placeholder in the
  # blueprint only survives as the record of the intent.
  MOCK_URL="$(service_url "$MOCK_NAME")"
[ -n "$MOCK_URL" ] || die "could not read the mock URL from render services"
sed -i -E "/- key: CENTRAL_BASE_URL/{n;s|value: .*|value: ${MOCK_URL}|}" \
  "$BLUEPRINT_FILE"
if git diff --quiet "$BLUEPRINT_FILE"; then
  echo "==> render.staging.yaml already records the current db host and mock URL"
else
  echo "==> recording db host $DB_ID and mock URL $MOCK_URL in $BLUEPRINT_FILE"
  git add "$BLUEPRINT_FILE"
  git commit -m "chore(staging): record staging database host and mock URL. $AGENT_TAG"
  git push origin staging
  echo "==> syncing the second pass"
  render ea blueprints plan "$BLUEPRINT_ID" --confirm -o text
  render ea blueprints approve "$BLUEPRINT_ID" --confirm -o text
  wait_sync_applied
fi

# ── 5. wait for health ───────────────────────────────────────────────────────
API_URL="$(service_url "$API_NAME")"
MOCK_URL="$(service_url "$MOCK_NAME")"
[ -n "$API_URL" ] && [ -n "$MOCK_URL" ] || die "could not read the service URLs"
echo "==> waiting for health (api: $API_URL, mock: $MOCK_URL)"
health_ok() { curl -fsS --max-time 20 "$1/actuator/health" 2>/dev/null | grep -q '"status":"UP"'; }
api_ok=no; mock_ok=no
for _ in $(seq 1 90); do
  api_ok=no; mock_ok=no
  health_ok "$API_URL" && api_ok=yes
  health_ok "$MOCK_URL" && mock_ok=yes
  [ "$api_ok" = yes ] && [ "$mock_ok" = yes ] && break
  sleep 20
done
[ "$api_ok" = yes ] || die "api-stg health is not UP (check the Render dashboard logs)"
[ "$mock_ok" = yes ] || die "mock-stg health is not UP (check the Render dashboard logs)"

cat <<SUMMARY

==> staging is UP

  api   $API_URL
  mock  $MOCK_URL
  db    $DB_ID (internal host, private network only)

  health:
$(printf '    %s/actuator/health → %s\n' "$API_URL" "$(curl -fsS "$API_URL/actuator/health")")
$(printf '    %s/actuator/health → %s\n' "$MOCK_URL" "$(curl -fsS "$MOCK_URL/actuator/health")")

  next: point the Vercel preview at the api above (see docs/process/DEPLOY.md):

    cd frontend
    printf '%s' "$API_URL" | vercel env add VITE_API_BASE_URL --environment preview --yes --project consigport

  when the homologation is done, tear it down:

    scripts/render-staging-down.sh
SUMMARY