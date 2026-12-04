#!/usr/bin/env bash
# Backup SQLite DB + uploads directory.
# Safe to run on the Fly machine via:
#   fly ssh console -C "/app/scripts/backup.sh"
# Or locally against a mounted data dir.
#
# Env (optional):
#   DATABASE_URL   default file:/data/db/prod.db (or file:./prisma/dev.db locally)
#   UPLOAD_DIR     default /data/uploads (or ./uploads locally)
#   BACKUP_DIR     default ./backups

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

DB_URL="${DATABASE_URL:-file:./prisma/dev.db}"
UPLOAD_DIR="${UPLOAD_DIR:-./uploads}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT="${BACKUP_DIR}/nift-backup-${STAMP}"

mkdir -p "$OUT"

db_path() {
  echo "$DB_URL" | sed -e 's|^file:||'
}

DB_PATH="$(db_path)"
# Resolve relative DB paths from repo root
if [[ "$DB_PATH" != /* ]]; then
  DB_PATH="${ROOT}/${DB_PATH#./}"
fi

echo "Backing up DB: $DB_PATH"
if [[ ! -f "$DB_PATH" ]]; then
  echo "ERROR: database file not found at $DB_PATH" >&2
  exit 1
fi

if command -v sqlite3 >/dev/null 2>&1; then
  # Online-safe SQLite backup API (avoids copying a mid-write DB)
  sqlite3 "$DB_PATH" ".backup ${OUT}/prod.db"
else
  echo "WARN: sqlite3 CLI not found — copying DB file (stop writes for consistency)." >&2
  cp "$DB_PATH" "$OUT/prod.db"
  # Also copy WAL/SHM if present
  [[ -f "${DB_PATH}-wal" ]] && cp "${DB_PATH}-wal" "$OUT/prod.db-wal" || true
  [[ -f "${DB_PATH}-shm" ]] && cp "${DB_PATH}-shm" "$OUT/prod.db-shm" || true
fi

echo "Backing up uploads: $UPLOAD_DIR"
if [[ -d "$UPLOAD_DIR" ]]; then
  mkdir -p "$OUT/uploads"
  # Prefer tar for a single artifact; keep a plain copy tree too for easy restore
  cp -a "$UPLOAD_DIR/." "$OUT/uploads/"
  tar -C "$OUT" -czf "$OUT/uploads.tar.gz" uploads
else
  echo "WARN: UPLOAD_DIR missing ($UPLOAD_DIR) — skipping uploads." >&2
fi

# Manifest
{
  echo "created_at_utc=$STAMP"
  echo "database_url=$DB_URL"
  echo "upload_dir=$UPLOAD_DIR"
  echo "host=$(hostname 2>/dev/null || echo unknown)"
} > "$OUT/MANIFEST.txt"

echo "Backup written to: $OUT"
echo "Contents:"
ls -lah "$OUT"
