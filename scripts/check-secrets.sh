#!/usr/bin/env bash
# Bloqueia commit com token ou chave real no diff (padrões do Supabase e JWTs).
# Valores de teste são permitidos só se contiverem "exemplo", "placeholder", "ci_" ou a
# sequência 0123456789 (fixtures obviamente falsas).
# Uso: ./scripts/check-secrets.sh            (diff em stage)
#      ./scripts/check-secrets.sh <commit>   (um commit já feito)
set -euo pipefail
if [ $# -gt 0 ]; then diff="$(git show "$1")"; else diff="$(git diff --cached)"; fi
pattern='sbp_[0-9a-f]{20,}|sb_secret_[A-Za-z0-9_-]{8,}|sb_publishable_[A-Za-z0-9_-]{10,}|eyJhbGciOi[A-Za-z0-9_-]{10,}'
hits="$(printf '%s\n' "$diff" | grep -E '^\+' | grep -E "$pattern" | grep -vE 'exemplo|placeholder|ci_|0123456789' || true)"
if [ -n "$hits" ]; then
  echo "BLOQUEADO: possível segredo no diff:"; printf '%s\n' "$hits" | cut -c1-80; exit 1
fi
echo "check-secrets: nenhum segredo encontrado"
