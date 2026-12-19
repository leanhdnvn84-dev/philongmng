#!/usr/bin/env bash
# Chạy mọi bộ kiểm thử, mỗi bộ trên một D1/R2 cục bộ SẠCH (các bộ có ghi dữ liệu, không phụ thuộc thứ tự).
# Dùng: bash scripts/test-all.sh   (cần Playwright + Chromium cho e2e/forms-ui/photo-ui)
set -u
cd "$(dirname "$0")/.."
export WRANGLER_SEND_METRICS=false
PORT=8790; TOKEN=$(grep ADMIN_TOKEN .dev.vars | cut -d= -f2); TMP=$(mktemp -d); FAIL=0
[ -n "$TOKEN" ] || { echo "Thiếu ADMIN_TOKEN trong .dev.vars"; exit 2; }
npm run build --silent
for suite in ${SUITES:-e2e hr photo-ui forms forms-ui leave-recruit system system-ui catalog contracts attendance payroll login backup}; do
  rm -rf "$TMP/db"; mkdir -p "$TMP/db"
  npx wrangler d1 migrations apply phi-long-hr-local --local --persist-to "$TMP/db" > /dev/null 2>&1
  npx wrangler dev --local --port $PORT --test-scheduled --persist-to "$TMP/db" > "$TMP/dev.log" 2>&1 &
  DEV=$!
  for i in $(seq 1 60); do curl -s -o /dev/null http://127.0.0.1:$PORT/ && break; sleep 1; done
  node test/seed.mjs http://127.0.0.1:$PORT "$TOKEN" > /dev/null
  OUT=$(NODE_PATH=$(npm root -g) timeout 900 node test/$suite.mjs http://127.0.0.1:$PORT "$TOKEN" 2>&1)
  CODE=$?
  echo "== $suite: $(echo "$OUT" | grep -E 'Kết quả' || echo 'KHÔNG CHẠY XONG')"
  echo "$OUT" | grep '✗' || true
  [ $CODE -eq 0 ] || FAIL=1
  kill $DEV 2>/dev/null; pkill -f "wrangler dev --local --port $PORT" 2>/dev/null; pkill -f "workerd.*$PORT" 2>/dev/null
  for i in $(seq 1 30); do curl -s -o /dev/null http://127.0.0.1:$PORT/ || break; sleep 1; done
done
rm -rf "$TMP"
exit $FAIL
