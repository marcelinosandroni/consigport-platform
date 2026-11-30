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
AGENT_TAG="(Agent: Hermes - step-5-preview via gateway)"

die() { printf 'render-staging-up: %s\n' "$*" >&2; exit 1; }

BRANCH="$(git rev-parse --abbrev-ref HEAD)"
[ "$BRANCH" = "staging" ] || die "run on the staging branch (current: $BRANCH)"
git diff --quiet "$BRANCH" "origin/$BRANCH" 2>/dev/null \
  || die "local branch and origin/staging differ — commit and push first"

# ── Render REST API ───────────────────────────────────────────────────────────
# The key comes from ~/.render/cli.yaml (written by `render login`); it never
# appears on a command line.
render_api() { # method path → body
  local method="$1" path="$2" key
  key="$(sed -n 's/^[[:space:]]*key:[[:space:]]*//p' "$HOME/.render/cli.yaml" | head -1)"
  [ -n "$key" ] || die "no api.key in ~/.render/cli.yaml (run render login first)"
  curl -fsS -X "$method" "$RENDER_API$path" -H "Authorization: Bearer $key"
}

find_blueprint_id() {
  render_api GET /blueprints | python3 - <<'PY'
import json, sys
wanted_path, wanted_branch = "render.staging.yaml", "staging"
for entry in json.load(sys.stdin):
    bp = entry.get("blueprint", entry)
    if bp.get("path") == wanted_path and bp.get("branch") == wanted_branch:
        print(bp.get("id", ""))
        break
PY
}

db_row() { # → "id status" of the staging database, one line, empty if absent
  render services -o json | python3 - "$DB_NAME" <<'PY'
import json, sys
name = sys.argv[1]
for entry in json.load(sys.stdin):
    db = entry.get("postgres") or {}
    if db.get("name") == name:
        print(db.get("id", ""), db.get("status", ""))
        break
PY
}

service_ids() { # prefix → service ids whose name starts with it
  render services -o json | python3 - "$1" <<'PY'
import json, sys
prefix = sys.argv[1]
for entry in json.load(sys.stdin):
    svc = entry.get("service") or {}
    if svc.get("name", "").startswith(prefix):
        print(svc.get("id", ""))
PY
}

service_url() { # prefix → public URL of the first matching service
  render services -o json | python3 - "$1" <<'PY'
import json, sys
prefix = sys.argv[1]
for entry in json.load(sys.stdin):
    svc = entry.get("service") or {}
    if svc.get("name", "").startswith(prefix):
        print((svc.get("serviceDetails") or {}).get("url", ""))
        break
PY
}

resources_exist() {
  [ -n "$(service_ids "$API_NAME")" ] && [ -n "$(service_ids "$MOCK_NAME")" ]
}

# ── 1. validate ──────────────────────────────────────────────────────────────
echo "==> validating $BLUEPRINT_FILE"
render blueprints validate "./$BLUEPRINT_FILE"

# ── 2. reuse or create the Blueprint ─────────────────────────────────────────
echo "==> looking for an existing staging Blueprint"
BLUEPRINT_ID="$(find_blueprint_id)"
if [ -z "$BLUEPRINT_ID" ]; then
  echo "==> creating Blueprint $BLUEPRINT_NAME (repo $REPO_URL, branch staging)"
  render ea blueprints create \
    --repo "$REPO_URL" \
    --branch staging \
    --path "$BLUEPRINT_FILE" \
    --name "$BLUEPRINT_NAME" \
    --auto-sync=false \
    --confirm \
    -o text
  for _ in $(seq 1 12); do
    BLUEPRINT_ID="$(find_blueprint_id)"
    [ -n "$BLUEPRINT_ID" ] && break
    sleep 5
  done
  [ -n "$BLUEPRINT_ID" ] || die "Blueprint created but not found via GET /v1/blueprints"
fi
echo "==> Blueprint id: $BLUEPRINT_ID"

# ── 3. create the resources (only when they are absent) ──────────────────────
if resources_exist; then
  echo "==> resources already exist — skipping creation"
else
  echo "==> creating api-stg + mock-stg + db-stg (first sync)"
  render ea blueprints plan "$BLUEPRINT_ID" --confirm -o text
  render ea blueprints approve "$BLUEPRINT_ID" --confirm -o text

  echo "==> waiting for the staging database to be available"
  for _ in $(seq 1 40); do
    db_status="$(db_row)"
    [ "$(printf '%s' "$db_status" | awk '{print $2}')" = "available" ] && break
    echo "  … database status: ${db_status:-not created yet}"
    sleep 15
  done
  [ "$(printf '%s' "$(db_row)" | awk '{print $2}')" = "available" ] \
    || die "timed out waiting for $DB_NAME"
fi
DB_ID="$(printf '%s' "$(db_row)" | awk '{print $1}')"
[ -n "$DB_ID" ] || die "could not read the staging database id"
echo "==> staging database id: $DB_ID"

# ── 4. second pass: record the real host and the real mock URL ────────────────
sed -i -E "/- key: DATABASE_URL/{n;s|(value: jdbc:postgresql://)[^/]*|\1$DB_ID|}" \
  "$BLUEPRINT_FILE"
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