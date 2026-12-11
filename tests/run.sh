#!/bin/bash
# API tests (in-memory SQLite + fake R2) and a syntax check of the browser code. Needs Node 22+.
set -e -o pipefail
cd "$(dirname "$0")/.."
fail=0
for f in public/js/*.js; do cp "$f" /tmp/pl_check.mjs; node --check /tmp/pl_check.mjs || { echo "SYNTAX ERROR in $f"; fail=1; }; done
rm -f /tmp/pl_check.mjs
node --experimental-sqlite --no-warnings tests/api_test.mjs || fail=1
exit $fail
