#!/usr/bin/env bash
# Replays every migration on a throwaway Postgres database, then runs the
# security tests. Usage: PGHOST=/tmp/pg PGUSER=postgres scripts/test-rls.sh
# Needs a Postgres 15+ server you can create databases on. Never point it at
# a real Supabase project.
set -euo pipefail
cd "$(dirname "$0")/.."
DB="spis_rls_test_$$"
psql -q -v ON_ERROR_STOP=1 -d postgres -c "CREATE DATABASE $DB" >/dev/null
trap 'psql -q -d postgres -c "DROP DATABASE IF EXISTS $DB" >/dev/null' EXIT
run() { psql -q -X -v ON_ERROR_STOP=1 -d "$DB" "$@"; }
run -f supabase/tests/00_supabase_stub.sql >/dev/null
for f in supabase/migrations/*.sql; do run -f "$f" >/dev/null; done
OUT=$(run -At -f supabase/tests/10_security.test.sql)
echo "$OUT"
PASS=$(grep -c '^PASS' <<<"$OUT" || true)
FAIL=$(grep -c '^FAIL' <<<"$OUT" || true)
echo "---"
echo "$PASS réussis, $FAIL échoués"
[ "$FAIL" -eq 0 ]
