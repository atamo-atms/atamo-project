#!/usr/bin/env bash
set -euo pipefail

KEY_ID="${KEY_ID:-331109D8AFF8B090}"
VERSION="${VERSION:-v1.0.0}"
DATE="${DATE:-2026-03-14}"
RELEASE_DIR="${RELEASE_DIR:-releases}"

SOURCE_ARCHIVE="$RELEASE_DIR/atamo-${VERSION}-source.tar.gz"
CHECKSUM_FILE="$RELEASE_DIR/atamo-${VERSION}.sha256"

DEPLOYMENT_MANIFEST="$RELEASE_DIR/deployment-manifest.mainnet.json"
DEPLOYMENT_RECORDS="$RELEASE_DIR/deployment-records-full.mainnet.json"
DEPLOYMENT_STATEMENT="$RELEASE_DIR/ATAMO_DEPLOYMENT_STATEMENT_mainnet_${DATE}.txt"

require_file() {
  if [[ ! -f "$1" ]]; then
    echo "ERROR: Missing required file: $1"
    exit 1
  fi
}

require_command() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "ERROR: Missing required command: $1"
    exit 1
  fi
}

require_command git
require_command gpg
require_command sha256sum

mkdir -p "$RELEASE_DIR"

echo "[1/9] Verifying signed Git tag..."
git tag -v "$VERSION"

echo "[2/9] Creating source archive from signed tag..."
git archive --format=tar.gz --output "$SOURCE_ARCHIVE" "$VERSION"

echo "[3/9] Copying release documents..."
require_file "templates/deployment-manifest.json"
require_file "templates/deployment-records-full.json"
require_file "templates/ATAMO_DEPLOYMENT_STATEMENT.txt"

cp templates/deployment-manifest.json "$DEPLOYMENT_MANIFEST"
cp templates/deployment-records-full.json "$DEPLOYMENT_RECORDS"
cp templates/ATAMO_DEPLOYMENT_STATEMENT.txt "$DEPLOYMENT_STATEMENT"

if [[ -f SIGNED_RELEASE.md ]]; then
  cp SIGNED_RELEASE.md "$RELEASE_DIR/SIGNED_RELEASE.md"
fi

if [[ -f atamo-release-key-public.asc ]]; then
  cp atamo-release-key-public.asc "$RELEASE_DIR/atamo-release-key-public.asc"
fi

echo "[4/9] Generating checksums..."
FILES_TO_HASH=(
  "$SOURCE_ARCHIVE"
  "$DEPLOYMENT_MANIFEST"
  "$DEPLOYMENT_RECORDS"
  "$DEPLOYMENT_STATEMENT"
)

if [[ -f "$RELEASE_DIR/SIGNED_RELEASE.md" ]]; then
  FILES_TO_HASH+=("$RELEASE_DIR/SIGNED_RELEASE.md")
fi

if [[ -f "$RELEASE_DIR/atamo-release-key-public.asc" ]]; then
  FILES_TO_HASH+=("$RELEASE_DIR/atamo-release-key-public.asc")
fi

sha256sum "${FILES_TO_HASH[@]}" > "$CHECKSUM_FILE"

echo "[5/9] Signing source archive..."
gpg --armor --detach-sign --local-user "$KEY_ID" "$SOURCE_ARCHIVE"

echo "[6/9] Signing checksum file..."
gpg --armor --detach-sign --local-user "$KEY_ID" "$CHECKSUM_FILE"

echo "[7/9] Signing deployment manifest..."
gpg --armor --detach-sign --local-user "$KEY_ID" "$DEPLOYMENT_MANIFEST"

echo "[8/9] Signing full deployment record..."
gpg --armor --detach-sign --local-user "$KEY_ID" "$DEPLOYMENT_RECORDS"

echo "[9/9] Signing deployment statement..."
gpg --armor --detach-sign --local-user "$KEY_ID" "$DEPLOYMENT_STATEMENT"

if [[ -f "$RELEASE_DIR/SIGNED_RELEASE.md" ]]; then
  echo "[extra] Signing release note..."
  gpg --armor --detach-sign --local-user "$KEY_ID" "$RELEASE_DIR/SIGNED_RELEASE.md"
fi

echo
echo "Release files created in: $RELEASE_DIR"
ls -lh "$RELEASE_DIR"