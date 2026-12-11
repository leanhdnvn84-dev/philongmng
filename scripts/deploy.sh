#!/bin/bash
# One-command deploy to Cloudflare. Safe to run again: creates the database, photo bucket and SETUP_KEY only if missing.
# Needs a Cloudflare API token (Workers Scripts, D1, R2, Account Settings: read) in CLOUDFLARE_API_TOKEN, or a proxy
# that adds it. With several accounts on the token, set CLOUDFLARE_ACCOUNT_ID. Never commit the token.
set -euo pipefail
cd "$(dirname "$0")/.."
export WRANGLER_SEND_METRICS=false
export CLOUDFLARE_API_TOKEN="${CLOUDFLARE_API_TOKEN:-injected-by-proxy}"
W="npx --no-install wrangler"

echo "== tests"
bash tests/run.sh

echo "== D1 database"
db_id() { $W d1 list --json 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const l=JSON.parse(s);const d=l.find(x=>x.name==="philong");process.stdout.write(d?d.uuid:"")})'; }
ID=$(db_id)
if [ -z "$ID" ]; then $W d1 create philong >/dev/null; ID=$(db_id); fi
[ -n "$ID" ] || { echo "could not create or find D1 database 'philong'"; exit 1; }
if grep -q 'REPLACE_WITH_D1_ID' wrangler.toml; then
  sed -i "s/REPLACE_WITH_D1_ID/$ID/" wrangler.toml
  echo "database_id written to wrangler.toml: commit it"
fi

echo "== R2 bucket"
$W r2 bucket list 2>/dev/null | grep -q 'philong-photos' || $W r2 bucket create philong-photos

echo "== migrations"
$W d1 migrations apply philong --remote

echo "== deploy"
$W deploy

echo "== SETUP_KEY"
if ! $W secret list 2>/dev/null | grep -q '"SETUP_KEY"'; then
  KEY=$(node -e 'console.log(require("crypto").randomBytes(12).toString("hex"))')
  printf '%s' "$KEY" | $W secret put SETUP_KEY >/dev/null
  echo "SETUP_KEY (shown once, use it on /khoi-tao to create the owner account): $KEY"
else
  echo "SETUP_KEY already set"
fi
