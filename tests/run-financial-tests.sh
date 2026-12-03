#!/usr/bin/env bash
set -euo pipefail
# This runner never reads PGHOST/PGUSER credentials or connects to the hosted database.
ROOT=$(pwd)
DATA=$(mktemp -d /tmp/shoptracker-financial-tests.XXXXXX)
PORT=55439
if [[ $(id -u) == 0 ]]; then
  chown -R 1000:1000 "$DATA"
  RUN=(setpriv --reuid=1000 --regid=1000 --clear-groups)
else
  RUN=()
fi
cleanup() {
  "${RUN[@]}" pg_ctl -D "$DATA/db" -m fast stop >/dev/null 2>&1 || true
}
trap cleanup EXIT
"${RUN[@]}" initdb -D "$DATA/db" -U test_owner -A trust --encoding=UTF8 > "$DATA/init.log"
"${RUN[@]}" pg_ctl -D "$DATA/db" -l "$DATA/server.log" -o "-p $PORT -h 127.0.0.1 -k $DATA" start
PGSSLMODE=disable psql -X -h 127.0.0.1 -p "$PORT" -U test_owner -d postgres -v ON_ERROR_STOP=1 -f "$ROOT/tests/fixtures/financial_schema.sql" > "$DATA/replay.log"
for file in "$ROOT"/drizzle/migrations/*_phase1_*.sql; do
  PGSSLMODE=disable psql -X -h 127.0.0.1 -p "$PORT" -U test_owner -d postgres -v ON_ERROR_STOP=1 -f "$file" >> "$DATA/replay.log"
done
bun run test
bun run test:financial