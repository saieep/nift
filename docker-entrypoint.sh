#!/bin/sh
set -eu

# Ensure persistent dirs exist (Fly volume at /data, or local Docker mount).
DB_URL="${DATABASE_URL:-file:/data/db/prod.db}"
UPLOAD_DIR="${UPLOAD_DIR:-/data/uploads}"

# Derive SQLite file path from file: URL (absolute or relative).
db_file() {
  echo "$DB_URL" | sed -e 's|^file:||'
}

DB_PATH="$(db_file)"
DB_DIR="$(dirname "$DB_PATH")"

mkdir -p "$DB_DIR" "$UPLOAD_DIR"

echo "[entrypoint] DATABASE_URL=$DB_URL"
echo "[entrypoint] UPLOAD_DIR=$UPLOAD_DIR"
echo "[entrypoint] SEED_ON_EMPTY=${SEED_ON_EMPTY:-<unset>} SEED_FORCE=${SEED_FORCE:-<unset>}"
echo "[entrypoint] Running prisma migrate deploy..."
npx prisma migrate deploy

# Opt-in seed: User-table emptiness (not merely DB file existence). See scripts/maybe-seed.ts.
# Compare flags case-insensitively via the TS helper; shell only decides whether to invoke it.
seed_wanted=0
case "$(printf '%s' "${SEED_ON_EMPTY:-}" | tr '[:upper:]' '[:lower:]')" in
  true|1|yes) seed_wanted=1 ;;
esac
case "$(printf '%s' "${SEED_FORCE:-}" | tr '[:upper:]' '[:lower:]')" in
  true|1|yes) seed_wanted=1 ;;
esac

if [ "$seed_wanted" -eq 1 ]; then
  echo "[entrypoint] Seed flag set — running scripts/maybe-seed.ts (fails boot on seed error)..."
  npx tsx scripts/maybe-seed.ts
else
  echo "[entrypoint] Seed skipped — set SEED_ON_EMPTY=true (empty User table) or SEED_FORCE=true (demo-only reseed)."
fi

echo "[entrypoint] Starting app on 0.0.0.0:${PORT:-3000}..."
exec npm start
