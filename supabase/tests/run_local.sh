#!/usr/bin/env bash
# Valida as migrations num PostgreSQL local (16 ou 17) (sem Docker/Supabase CLI).
# Uso: PGHOST=/tmp PGPORT=5432 PGUSER=postgres ./supabase/tests/run_local.sh
# Pré-requisito: roles anon, authenticated e service_role (bypassrls) criadas no cluster.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
db="romper_test_$$"
psql -v ON_ERROR_STOP=1 -q -c "create database $db"
sdb="${db}_seed"
trap 'psql -q -c "drop database if exists $db"; psql -q -c "drop database if exists $sdb"' EXIT
psql -v ON_ERROR_STOP=1 -q -d "$db" -f "$here/supabase_stubs.sql"
for f in "$here"/../migrations/*.sql; do psql -v ON_ERROR_STOP=1 -q -d "$db" -f "$f"; done
status=0
raw="$(psql -q -d "$db" -f "$here/scenarios.sql" 2>&1)" || status=$?
out="$(printf '%s\n' "$raw" | sed 's/^psql:[^ ]* NOTICE:  //' | grep '^T[0-9]' || true)"
echo "$out"
# Erro de SQL interrompe os cenários: mostra o erro em vez de falhar em silêncio
if [ "$status" -ne 0 ] || printf '%s\n' "$raw" | grep -q 'ERROR:'; then
  echo "FALHOU: erro de SQL nos cenários"
  printf '%s\n' "$raw" | grep -E 'ERROR:|DETAIL:|CONTEXT:' | head -6
  exit 1
fi
# Um teste cujo resultado é NULL some da saída: compara o total esperado com o obtido.
expected="$(grep -oE "'T[0-9]+[a-z]? " "$here/scenarios.sql" | sort -u | wc -l)"
got="$(echo "$out" | grep -oE '^T[0-9]+[a-z]? ' | sort -u | wc -l)"
if [ "$expected" -ne "$got" ]; then echo "FALHOU: esperados $expected cenários, obtidos $got"; exit 1; fi
if echo "$out" | grep -Eq ': (false|f)$|should not reach|ERROR'; then echo "FALHOU"; exit 1; fi
echo "OK: todos os cenários passaram"

# ----------------------------------------------------------------------------- seed (S1-06)
# Banco limpo + seed aplicado DUAS vezes (idempotência) + checagens + jornada com os dados.
psql -v ON_ERROR_STOP=1 -q -c "create database $sdb"
psql -v ON_ERROR_STOP=1 -q -d "$sdb" -f "$here/supabase_stubs.sql"
for f in "$here"/../migrations/*.sql; do psql -v ON_ERROR_STOP=1 -q -d "$sdb" -f "$f"; done
psql -v ON_ERROR_STOP=1 -q -d "$sdb" -f "$here/../seed.sql"
psql -v ON_ERROR_STOP=1 -q -d "$sdb" -f "$here/../seed.sql"
sstatus=0
sraw="$(psql -q -d "$sdb" -f "$here/seed_check.sql" 2>&1)" || sstatus=$?
sout="$(printf '%s\n' "$sraw" | sed 's/^psql:[^ ]* NOTICE:  //' | grep '^S[0-9]' || true)"
echo "$sout"
if [ "$sstatus" -ne 0 ] || printf '%s\n' "$sraw" | grep -q 'ERROR:'; then
  echo "FALHOU: erro de SQL nas checagens do seed"
  printf '%s\n' "$sraw" | grep -E 'ERROR:|DETAIL:' | head -4
  exit 1
fi
sexpected="$(grep -oE "'S[0-9]+ " "$here/seed_check.sql" | sort -u | wc -l)"
sgot="$(printf '%s\n' "$sout" | grep -oE '^S[0-9]+ ' | sort -u | wc -l)"
if [ "$sexpected" -ne "$sgot" ] || printf '%s\n' "$sout" | grep -Eq ': (false|f)$'; then
  echo "FALHOU: checagens do seed ($sgot de $sexpected)"; exit 1
fi
# Trava: o seed se recusa a rodar num banco com pagamentos (proteção contra produção)
psql -q -d "$sdb" -c "insert into public.payments (provider_payment_id, value_cents, due_date) values ('pay_real', 4990, current_date)"
if psql -v ON_ERROR_STOP=1 -q -d "$sdb" -f "$here/../seed.sql" >/dev/null 2>&1; then
  echo "FALHOU: o seed rodou num banco com pagamentos reais"; exit 1
fi
echo "S09 seed recusado em banco com pagamentos reais: true"
echo "OK: seed verificado"
