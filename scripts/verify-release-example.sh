#!/usr/bin/env bash
set -euo pipefail

# ATAMO release verification script
# Verifies the signed Git tag, signed release artifacts, and checksums.

VERSION="${VERSION:-v1.0.0}"
DATE="${DATE:-2026-03-14}"
RELEASE_DIR="${RELEASE_DIR:-releases}"

echo "[1/7] Verifying signed Git tag..."
git tag -v "$VERSION"

echo "[2/7] Verifying source archive signature..."
gpg --verify "$RELEASE_DIR/atamo-${VERSION}-source.tar.gz.asc" "$RELEASE_DIR/atamo-${VERSION}-source.tar.gz"

echo "[3/7] Verifying checksum file signature..."
gpg --verify "$RELEASE_DIR/atamo-${VERSION}.sha256.asc" "$RELEASE_DIR/atamo-${VERSION}.sha256"

echo "[4/7] Verifying deployment manifest signature..."
gpg --verify "$RELEASE_DIR/deployment-manifest.mainnet.json.asc" "$RELEASE_DIR/deployment-manifest.mainnet.json"

echo "[5/7] Verifying full deployment record signature..."
gpg --verify "$RELEASE_DIR/deployment-records-full.mainnet.json.asc" "$RELEASE_DIR/deployment-records-full.mainnet.json"

echo "[6/7] Verifying deployment statement signature..."
gpg --verify "$RELEASE_DIR/ATAMO_DEPLOYMENT_STATEMENT_mainnet_${DATE}.txt.asc" "$RELEASE_DIR/ATAMO_DEPLOYMENT_STATEMENT_mainnet_${DATE}.txt"

if [[ -f "$RELEASE_DIR/SIGNED_RELEASE.md.asc" && -f "$RELEASE_DIR/SIGNED_RELEASE.md" ]]; then
  echo "[extra] Verifying signed release note..."
  gpg --verify "$RELEASE_DIR/SIGNED_RELEASE.md.asc" "$RELEASE_DIR/SIGNED_RELEASE.md"
fi

echo "[7/7] Verifying checksums..."
sha256sum -c "$RELEASE_DIR/atamo-${VERSION}.sha256"

echo
echo "ATAMO release verification completed successfully."
