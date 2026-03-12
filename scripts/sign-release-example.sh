#!/usr/bin/env bash
set -euo pipefail

# ATAMO release signing script
# Default values are pre-filled for the current ATAMO release setup.

KEY_ID="${KEY_ID:-331109D8AFF8B090}"
VERSION="${VERSION:-v1.0.0}"
DATE="${DATE:-2026-03-09}"
RELEASE_DIR="${RELEASE_DIR:-releases}"

mkdir -p "$RELEASE_DIR"

echo "[1/9] Verifying signed Git tag..."
git tag -v "$VERSION"

echo "[2/9] Creating source archive from signed tag..."
git archive --format=tar.gz --output "$RELEASE_DIR/atamo-${VERSION}-source.tar.gz" "$VERSION"

echo "[3/9] Copying release documents..."
cp templates/deployment-manifest.json "$RELEASE_DIR/deployment-manifest.mainnet.json"
cp templates/deployment-records-full.json "$RELEASE_DIR/deployment-records-full.mainnet.json"
cp templates/ATAMO_DEPLOYMENT_STATEMENT.txt "$RELEASE_DIR/ATAMO_DEPLOYMENT_STATEMENT_mainnet_${DATE}.txt"

# Optional professional release note
if [[ -f SIGNED_RELEASE.md ]]; then
  cp SIGNED_RELEASE.md "$RELEASE_DIR/SIGNED_RELEASE.md"
fi

# Optional public key export
if [[ -f atamo-release-key-public.asc ]]; then
  cp atamo-release-key-public.asc "$RELEASE_DIR/atamo-release-key-public.asc"
fi

echo "[4/9] Generating checksums..."
if [[ -f "$RELEASE_DIR/SIGNED_RELEASE.md" ]]; then
  sha256sum     "$RELEASE_DIR/atamo-${VERSION}-source.tar.gz"     "$RELEASE_DIR/deployment-manifest.mainnet.json"     "$RELEASE_DIR/deployment-records-full.mainnet.json"     "$RELEASE_DIR/ATAMO_DEPLOYMENT_STATEMENT_mainnet_${DATE}.txt"     "$RELEASE_DIR/SIGNED_RELEASE.md"     > "$RELEASE_DIR/atamo-${VERSION}.sha256"
else
  sha256sum     "$RELEASE_DIR/atamo-${VERSION}-source.tar.gz"     "$RELEASE_DIR/deployment-manifest.mainnet.json"     "$RELEASE_DIR/deployment-records-full.mainnet.json"     "$RELEASE_DIR/ATAMO_DEPLOYMENT_STATEMENT_mainnet_${DATE}.txt"     > "$RELEASE_DIR/atamo-${VERSION}.sha256"
fi

echo "[5/9] Signing source archive..."
gpg --armor --detach-sign --local-user "$KEY_ID" "$RELEASE_DIR/atamo-${VERSION}-source.tar.gz"

echo "[6/9] Signing checksum file..."
gpg --armor --detach-sign --local-user "$KEY_ID" "$RELEASE_DIR/atamo-${VERSION}.sha256"

echo "[7/9] Signing deployment manifest..."
gpg --armor --detach-sign --local-user "$KEY_ID" "$RELEASE_DIR/deployment-manifest.mainnet.json"

echo "[8/9] Signing full deployment record..."
gpg --armor --detach-sign --local-user "$KEY_ID" "$RELEASE_DIR/deployment-records-full.mainnet.json"

echo "[9/9] Signing deployment statement..."
gpg --armor --detach-sign --local-user "$KEY_ID" "$RELEASE_DIR/ATAMO_DEPLOYMENT_STATEMENT_mainnet_${DATE}.txt"

if [[ -f "$RELEASE_DIR/SIGNED_RELEASE.md" ]]; then
  echo "[extra] Signing release note..."
  gpg --armor --detach-sign --local-user "$KEY_ID" "$RELEASE_DIR/SIGNED_RELEASE.md"
fi

echo
echo "Release files created in: $RELEASE_DIR"
ls -lh "$RELEASE_DIR"
