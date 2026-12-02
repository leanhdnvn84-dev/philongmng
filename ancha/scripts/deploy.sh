#!/bin/bash
# Usage: scripts/deploy.sh staging|production
# Builds the Worker, runs every API test, refuses unsafe production settings, then uploads.
# Needs CLOUDFLARE_API_TOKEN (Workers Scripts:Edit) unless a proxy adds credentials. Never commit the token.
set -euo pipefail
cd "$(dirname "$0")/.."
TARGET="${1:-}"; ACC=663a898141695ef68d7c25780e140c4d
case "$TARGET" in
  staging) SCRIPT=camnow-staging; META=deploy/staging.json; SITEKEY=1x00000000000000000000AA ;;
  production) SCRIPT=camnow; META=deploy/production.json; SITEKEY=0x4AAAAAAGZPRuvnhmMYmbX7 ;;
  *) echo "usage: $0 staging|production"; exit 2 ;;
esac
# 1. production must never carry the staging test switches (they let anyone sign staff tokens)
if [ "$TARGET" = production ] && grep -Eq 'ACCESS_TEST_JWKS|"ENVIRONMENT"' "$META"; then echo "REFUSED: staging-only variables in $META"; exit 1; fi
# 2. the site key in config.js must match the target
grep -q "TURNSTILE_SITEKEY = '0x4AAAAAAGZPRuvnhmMYmbX7'" app/js/config.js || { echo "REFUSED: app/js/config.js must hold the production site key"; exit 1; }
# 3. tests
worker/tests/run.sh
# 4. build (the staging copy swaps in the test site key)
TMP=$(mktemp -d); cp -r app worker "$TMP"/
sed -i "s/0x4AAAAAAGZPRuvnhmMYmbX7/$SITEKEY/" "$TMP/app/js/config.js"
python3 "$TMP/worker/build.py"
AUTH=(); [ -n "${CLOUDFLARE_API_TOKEN:-}" ] && AUTH=(-H "Authorization: Bearer $CLOUDFLARE_API_TOKEN")
curl -sS -X PUT "https://api.cloudflare.com/client/v4/accounts/$ACC/workers/scripts/$SCRIPT" "${AUTH[@]}" \
  -F "metadata=<$META;type=application/json" \
  -F "worker.mjs=@$TMP/worker/dist/worker.mjs;type=application/javascript+module" \
  -F "api.js=@$TMP/worker/dist/api.js;type=application/javascript+module" | python3 -c "import json,sys;r=json.load(sys.stdin);print('deployed' if r['success'] else r['errors']);sys.exit(0 if r['success'] else 1)"
rm -rf "$TMP"
