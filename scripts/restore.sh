#!/usr/bin/env bash
# Restore a Sitewell backup made by .github/workflows/backup.yml.
# Usage: BACKUP_PASSPHRASE=... ./scripts/restore.sh sitewell-2026-11-30T0617Z.dump.gpg "postgresql://...:5432/postgres"
# Tip: restore into a fresh Supabase project (or a branch) first, check it, then point the app at it.
set -euo pipefail
FILE="${1:?backup file (.dump.gpg)}"
TARGET="${2:?target DATABASE_URL (direct connection, port 5432)}"
: "${BACKUP_PASSPHRASE:?set BACKUP_PASSPHRASE}"

TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
gpg --batch --yes --pinentry-mode loopback --passphrase "$BACKUP_PASSPHRASE" --decrypt --output "$TMP/sitewell.dump" "$FILE"
echo "Decrypted. Contents:"; pg_restore --list "$TMP/sitewell.dump" | head -20

read -r -p "Restore into $TARGET? Existing public tables will be replaced. Type RESTORE: " ok
[ "$ok" = "RESTORE" ] || { echo "Cancelled."; exit 1; }
# public schema: drop and recreate objects. auth schema: data only (Supabase owns its structure).
pg_restore --dbname "$TARGET" --schema=public --clean --if-exists --no-owner --no-privileges "$TMP/sitewell.dump"
pg_restore --dbname "$TARGET" --schema=auth --data-only --table=users --no-owner --disable-triggers "$TMP/sitewell.dump" || \
  echo "Note: auth.users rows may already exist; that's fine when restoring into the same project."
echo "Restore complete. Run: psql \"$TARGET\" -c 'select count(*) from public.leads;' to check."
