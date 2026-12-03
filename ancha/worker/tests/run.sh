#!/bin/bash
# Runs every API test against the current worker/api.js on an in-memory SQLite copy of D1. Needs Node 22+.
set -e -o pipefail
cd "$(dirname "$0")"
cp ../api.js api.mjs
D=../../d1
export SCHEMA=$D/schema.sql SEED=$D/seed.sql MIG=$D/migrations/002_admin.sql,$D/migrations/003_delivery.sql,$D/migrations/004_operations.sql,$D/migrations/005_telegram.sql,$D/migrations/006_staff_login.sql,$D/migrations/007_brands.sql
fail=0
# browser code is ES modules: check each file as a module (plain `node --check file.js` does not)
T=$(mktemp -d); for f in ../../app/js/*.js; do cp "$f" "$T/$(basename "$f" .js).mjs"; node --check "$T/$(basename "$f" .js).mjs" || { echo "SYNTAX ERROR in $f"; fail=1; }; done; rm -rf "$T"
[ $fail = 0 ] && echo "app js: syntax ok"
for f in test.mjs admin_test.mjs delivery_test.mjs ops_test.mjs telegram_test.mjs staff_login_test.mjs brands_test.mjs; do node --experimental-sqlite --no-warnings $f | tail -1 || fail=1; done
for f in geo_test.mjs ratelimit_test.mjs; do node --no-warnings $f | tail -1 || fail=1; done
rm -f api.mjs
exit $fail
