#!/usr/bin/env bash
# Panellerin uçtan uca testleri (yerel Supabase çalışırken). CI'de ve yerelde aynı betik:
#   bash scripts/e2e-panels.sh            # panelleri derleyip başlatır, 4 akışı koşar
#   E2E_SKIP_BUILD=1 bash scripts/e2e-panels.sh   # 3001/3002'de zaten çalışan panellere karşı
# Ön koşul: `supabase start` (edge-runtime dahil), Playwright + Chromium, psql.
# Yalnızca YEREL veritabanı içindir: test verisi ekler ve siler.
set -euo pipefail
cd "$(dirname "$0")/.."

DB_URL=${DB_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}
case "$DB_URL" in *127.0.0.1*|*localhost*) ;; *) echo "Yalnızca yerel veritabanı!" >&2; exit 1 ;; esac
eval "$(npx supabase status -o env | grep -E '^(API_URL|PUBLISHABLE_KEY)=')"
export SHOTS_DIR=${SHOTS_DIR:-e2e-shots}
PASS=Panel12345

# Panel ortam dosyaları (yalnızca publishable anahtar)
for app in admin business; do
  printf 'NEXT_PUBLIC_SUPABASE_URL=%s\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=%s\n' "$API_URL" "$PUBLISHABLE_KEY" > "apps/$app/.env.local"
done

# Personel hesapları (varsa dokunulmaz)
for email in admin@ankaraburada.local moderator@ankaraburada.local; do
  curl -s -o /dev/null -X POST "$API_URL/auth/v1/signup" -H "apikey: $PUBLISHABLE_KEY" \
    -H 'Content-Type: application/json' -d "{\"email\":\"$email\",\"password\":\"$PASS\"}" || true
done
psql -q "$DB_URL" -v email=admin@ankaraburada.local -f supabase/scripts/grant-admin.sql >/dev/null
psql -q "$DB_URL" -c "insert into public.user_roles (user_id, role_key) select id, 'moderator' from auth.users
  where email = 'moderator@ankaraburada.local' on conflict do nothing" >/dev/null

pids=()
cleanup() { for p in "${pids[@]:-}"; do kill "$p" 2>/dev/null || true; done; }
trap cleanup EXIT
if [ -z "${E2E_SKIP_BUILD:-}" ]; then
  pnpm --filter @ab/admin --filter @ab/business build
  (cd apps/admin && pnpm start >/tmp/ab-admin.log 2>&1) & pids+=($!)
  (cd apps/business && pnpm start >/tmp/ab-business.log 2>&1) & pids+=($!)
fi
for port in 3001 3002; do
  for _ in $(seq 1 60); do curl -sf -o /dev/null "http://localhost:$port/login" && break; sleep 2; done
done

run() { echo "=== $1"; psql -q "$DB_URL" -f "$2"; node "$3"; }
psql -q "$DB_URL" -f supabase/scripts/e2e-cleanup.sql
run "Yönetim paneli" apps/admin/e2e/fixtures.sql apps/admin/e2e/admin-flow.cjs
run "İşletme paneli" apps/business/e2e/fixtures.sql apps/business/e2e/business-flow.cjs
run "Reklam" apps/admin/e2e/ads-fixtures.sql apps/admin/e2e/ads-flow.cjs
run "Faturalama" apps/business/e2e/billing-fixtures.sql apps/business/e2e/billing-flow.cjs
psql -q "$DB_URL" -f supabase/scripts/e2e-cleanup.sql
echo "Tüm panel uçtan uca akışları geçti."
