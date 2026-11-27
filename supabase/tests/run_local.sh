#!/usr/bin/env bash
# Valida a migration num PostgreSQL 16 local (sem Docker/Supabase CLI).
# Uso: PGHOST=/tmp PGPORT=5432 PGUSER=postgres ./supabase/tests/run_local.sh
# Pré-requisito: roles anon, authenticated e service_role (bypassrls) criadas no cluster.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
db="romper_test_$$"
psql -v ON_ERROR_STOP=1 -q -c "create database $db"
trap 'psql -q -c "drop database if exists $db"' EXIT
psql -v ON_ERROR_STOP=1 -q -d "$db" -f "$here/supabase_stubs.sql"
for f in "$here"/../migrations/*.sql; do psql -v ON_ERROR_STOP=1 -q -d "$db" -f "$f"; done
out="$(psql -q -d "$db" -f "$here/scenarios.sql" 2>&1 | sed 's/^psql:[^ ]* NOTICE:  //' | grep '^T[0-9]')"
echo "$out"
if echo "$out" | grep -Eq ': (false|f)$|should not reach|ERROR'; then echo "FALHOU"; exit 1; fi
echo "OK: todos os cenários passaram"
