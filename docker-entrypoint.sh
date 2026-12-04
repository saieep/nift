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

echo "[entrypoint] Running prisma migrate deploy..."
npx prisma migrate deploy

# Optional first-run seed when DB has no users (opt-in via env flag).
if [ "${SEED_ON_EMPTY:-}" = "true" ] || [ "${SEED_ON_EMPTY:-}" = "1" ]; then
  echo "[entrypoint] SEED_ON_EMPTY set — checking whether to seed..."
  npx tsx scripts/maybe-seed.ts
fi

echo "[entrypoint] Starting app on 0.0.0.0:${PORT:-3000}..."
exec npm start
