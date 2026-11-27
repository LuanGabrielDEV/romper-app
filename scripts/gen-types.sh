#!/usr/bin/env bash
# Gera src/domain/database.types.ts a partir do projeto Supabase (Management API).
# Token: SUPABASE_ACCESS_TOKEN, ou o Network secret de api.supabase.com do ambiente cloud
# (nesse caso qualquer valor serve: o proxy substitui pelo token salvo).
set -euo pipefail
ref="${SUPABASE_PROJECT_REF:-sxktmakrfooipiccdadi}"
out="src/domain/database.types.ts"
mkdir -p "$(dirname "$out")"
tmp="$(mktemp)"
curl -sSf "https://api.supabase.com/v1/projects/${ref}/types/typescript?included_schemas=public" \
  -H "Authorization: Bearer ${SUPABASE_ACCESS_TOKEN:-via-network-secret}" -o "$tmp"
node -e "const j=JSON.parse(require('fs').readFileSync(process.argv[1],'utf8')); if(!j.types) throw new Error('resposta sem types'); require('fs').writeFileSync(process.argv[2], '// Gerado por scripts/gen-types.sh — não edite à mão.\n' + j.types)" "$tmp" "$out"
rm -f "$tmp"
echo "tipos gerados em $out"
