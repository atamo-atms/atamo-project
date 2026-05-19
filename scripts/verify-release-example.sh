#!/usr/bin/env bash
set -euo pipefail

# ============================================================
# ATAMO Release Verification Script
# ============================================================
# Verifies:
# - signed Git tag
# - signed release archives
# - signed deployment manifests
# - SHA256 checksums
# - optional signed release notes
# ============================================================

VERSION="${VERSION:-v1.0.0}"
DATE="${DATE:-2026-03-14}"
RELEASE_DIR="${RELEASE_DIR:-releases}"

SOURCE_ARCHIVE="$RELEASE_DIR/atamo-${VERSION}-source.tar.gz"
SOURCE_SIG="$SOURCE_ARCHIVE.asc"

CHECKSUM_FILE="$RELEASE_DIR/atamo-${VERSION}.sha256"
CHECKSUM_SIG="$CHECKSUM_FILE.asc"

DEPLOYMENT_MANIFEST="$RELEASE_DIR/deployment-manifest.mainnet.json"
DEPLOYMENT_MANIFEST_SIG="$DEPLOYMENT_MANIFEST.asc"

DEPLOYMENT_RECORDS="$RELEASE_DIR/deployment-records-full.mainnet.json"
DEPLOYMENT_RECORDS_SIG="$DEPLOYMENT_RECORDS.asc"

DEPLOYMENT_STATEMENT="$RELEASE_DIR/ATAMO_DEPLOYMENT_STATEMENT_mainnet_${DATE}.txt"
DEPLOYMENT_STATEMENT_SIG="$DEPLOYMENT_STATEMENT.asc"

SIGNED_RELEASE_MD="$RELEASE_DIR/SIGNED_RELEASE.md"
SIGNED_RELEASE_MD_SIG="$SIGNED_RELEASE_MD.asc"

# ============================================================
# HELPERS
# ============================================================

require_file() {
  local file="$1"

  if [[ ! -f "$file" ]]; then
    echo
    echo "ERROR: Missing required file:"
    echo "$file"
    exit 1
  fi
}

require_command() {
  local cmd="$1"

  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo
    echo "ERROR: Required command not found:"
    echo "$cmd"
    exit 1
  fi
}

verify_signature() {
  local sig="$1"
  local file="$2"

  require_file "$sig"
  require_file "$file"

  echo
  echo "Verifying signature:"
  echo "  Signature: $sig"
  echo "  File:      $file"

  gpg --verify "$sig" "$file"
}

# ============================================================
# PRECHECKS
# ============================================================

echo
echo "============================================================"
echo "ATAMO Release Verification"
echo "============================================================"
echo "Version:      $VERSION"
echo "Release dir:  $RELEASE_DIR"
echo "Date:         $DATE"
echo "============================================================"

require_command git
require_command gpg
require_command sha256sum

# ============================================================
# STEP 1 — GIT TAG
# ============================================================

echo
echo "[1/7] Verifying signed Git tag..."
git tag -v "$VERSION"

# ============================================================
# STEP 2 — SOURCE ARCHIVE
# ============================================================

echo
echo "[2/7] Verifying source archive signature..."
verify_signature "$SOURCE_SIG" "$SOURCE_ARCHIVE"

# ============================================================
# STEP 3 — CHECKSUM FILE
# ============================================================

echo
echo "[3/7] Verifying checksum file signature..."
verify_signature "$CHECKSUM_SIG" "$CHECKSUM_FILE"

# ============================================================
# STEP 4 — DEPLOYMENT MANIFEST
# ============================================================

echo
echo "[4/7] Verifying deployment manifest signature..."
verify_signature "$DEPLOYMENT_MANIFEST_SIG" "$DEPLOYMENT_MANIFEST"

# ============================================================
# STEP 5 — DEPLOYMENT RECORDS
# ============================================================

echo
echo "[5/7] Verifying deployment records signature..."
verify_signature "$DEPLOYMENT_RECORDS_SIG" "$DEPLOYMENT_RECORDS"

# ============================================================
# STEP 6 — DEPLOYMENT STATEMENT
# ============================================================

echo
echo "[6/7] Verifying deployment statement signature..."
verify_signature "$DEPLOYMENT_STATEMENT_SIG" "$DEPLOYMENT_STATEMENT"

# ============================================================
# OPTIONAL — SIGNED RELEASE NOTES
# ============================================================

if [[ -f "$SIGNED_RELEASE_MD" && -f "$SIGNED_RELEASE_MD_SIG" ]]; then
  echo
  echo "[extra] Verifying signed release notes..."
  verify_signature "$SIGNED_RELEASE_MD_SIG" "$SIGNED_RELEASE_MD"
fi

# ============================================================
# STEP 7 — CHECKSUM VALIDATION
# ============================================================

echo
echo "[7/7] Verifying SHA256 checksums..."

require_file "$CHECKSUM_FILE"

sha256sum --check --strict "$CHECKSUM_FILE"

# ============================================================
# COMPLETE
# ============================================================

echo
echo "============================================================"
echo "ATAMO release verification completed successfully."
echo "============================================================"