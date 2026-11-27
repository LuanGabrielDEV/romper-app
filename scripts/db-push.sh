#!/usr/bin/env bash
# Aplica no Supabase as migrations de supabase/migrations que ainda não estão em
# supabase_migrations.schema_migrations (o mesmo histórico do Supabase CLI).
# Cada migration roda numa transação: se falhar, nada fica pela metade.
# Token: SUPABASE_ACCESS_TOKEN, ou o Network secret de api.supabase.com do ambiente cloud.
# Uso: ./scripts/db-push.sh [--dry-run]
set -euo pipefail
ref="${SUPABASE_PROJECT_REF:-sxktmakrfooipiccdadi}"
api="https://api.supabase.com/v1/projects/${ref}/database/query"
auth="Authorization: Bearer ${SUPABASE_ACCESS_TOKEN:-via-network-secret}"
dry_run="${1:-}"

query() { # $1 = SQL; imprime o JSON de resposta
  node -e "process.stdout.write(JSON.stringify({query: process.argv[1]}))" "$1" |
    curl -sSf -X POST "$api" -H "$auth" -H 'Content-Type: application/json' --data-binary @-
}

query "create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (version text not null primary key, statements text[], name text);" >/dev/null
applied="$(query "select coalesce(json_agg(version), '[]') as v from supabase_migrations.schema_migrations;" |
  node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s)[0].v.join(' ')))")"

pending=0
for file in supabase/migrations/*.sql; do
  base="$(basename "$file" .sql)"; version="${base%%_*}"; name="${base#*_}"
  if [[ " $applied " == *" $version "* ]]; then continue; fi
  pending=$((pending + 1))
  if [ "$dry_run" = "--dry-run" ]; then echo "pendente: $base"; continue; fi
  sql="begin;
$(cat "$file")
insert into supabase_migrations.schema_migrations (version, name) values ('$version', '$name');
commit;"
  query "$sql" >/dev/null
  echo "aplicada: $base"
done
[ "$pending" -eq 0 ] && echo "nada pendente: banco em dia com supabase/migrations"
exit 0
