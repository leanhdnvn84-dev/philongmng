#!/usr/bin/env bash
# Build static site, bundle into a Worker, upload it and enable the workers.dev URL.
# Requires CLOUDFLARE_ACCOUNT_ID; CLOUDFLARE_API_TOKEN unless a proxy injects it.
set -euo pipefail
cd "$(dirname "$0")/.."
NAME="${WORKER_NAME:-an-cha}"
API="https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/workers/scripts/${NAME}"
AUTH=(); [ -n "${CLOUDFLARE_API_TOKEN:-}" ] && AUTH=(-H "Authorization: Bearer ${CLOUDFLARE_API_TOKEN}")

npm run build >/dev/null
python3 scripts/build_worker.py
echo '{"main_module":"worker.js","compatibility_date":"2024-09-23"}' > dist-worker/metadata.json

curl -sS -X PUT "$API" "${AUTH[@]}" \
  -F "metadata=@dist-worker/metadata.json;type=application/json" \
  -F "worker.js=@dist-worker/worker.js;type=application/javascript+module" \
  | python3 -c "import sys,json;d=json.load(sys.stdin);print('upload ok' if d['success'] else d['errors']);sys.exit(0 if d['success'] else 1)"

curl -sS -X POST "$API/subdomain" "${AUTH[@]}" -H 'Content-Type: application/json' \
  -d '{"enabled":true,"previews_enabled":false}' \
  | python3 -c "import sys,json;d=json.load(sys.stdin);print('workers.dev enabled' if d['success'] else d['errors'])"
