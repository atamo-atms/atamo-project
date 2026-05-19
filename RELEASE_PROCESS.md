# RELEASE_PROCESS.md

# ATAMO Release Process

This document describes the official process for preparing, signing,
verifying, and publishing ATAMO releases.

------------------------------------------------------------------------

## Release Principles

Every public ATAMO release must be:

- reproducible
- cryptographically signed
- independently verifiable
- tied to a signed Git tag
- published with a signed checksum manifest

The signed checksum manifest is the cryptographic definition of the
release.

------------------------------------------------------------------------

## Release Directory Layout

Each release is stored under:

```text
releases/vX.Y.Z/
```

Example:

```text
releases/v1.0.0/
  deployment-manifest.mainnet.json
  deployment-records-full.mainnet.json
  ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt

  SHA256SUMS
  SHA256SUMS.asc

  ATAMO_RELEASE_PGP_PUBLIC_KEY.asc
```

Release artifact descriptions:

```text
deployment-manifest.mainnet.json
  Canonical deployment manifest and governance topology.

deployment-records-full.mainnet.json
  Extended deployment, verification, ownership, and security metadata.

ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt
  Human-readable deployment and release integrity statement.

SHA256SUMS
  SHA256 hashes of release artifacts.

SHA256SUMS.asc
  ASCII-armored detached GPG signature for SHA256SUMS.

ATAMO_RELEASE_PGP_PUBLIC_KEY.asc
  ASCII-armored public key used to verify release signatures.
```

------------------------------------------------------------------------

## Required Release Artifacts

Each release must include:

- versioned source archive
- release notes
- finalized deployment manifest
- finalized deployment statement
- signed checksum manifest
- checksum of the manifest itself

Required files:

- `atamo-vX.Y.Z-source.tar.gz`
- `atamo-vX.Y.Z-release-notes.txt`
- `deployment-manifest.mainnet.json`
- `ATAMO_DEPLOYMENT_STATEMENT_mainnet_YYYY-MM-DD.txt`
- `manifest-YYYY-MM-DD.txt`
- `manifest-YYYY-MM-DD.txt.sha256`
- `manifest-YYYY-MM-DD.txt.sha256.asc`

------------------------------------------------------------------------

## Release Signing Identity

Official ATAMO releases are signed using the ATAMO Release Key.

### Signing Identity

| Field | Value |
|---|---|
| Name | `ATAMO Security` |
| Email | `security@atamo-atms.org` |
| Comment | `Main Release Signing Authority` |

### Expected Fingerprint

```text
7FF6 8D4A 2A54 F8CC 8641 E880 A4C7 575F 79C4 E1AC
```

The trusted public key is published in:

- `KEYS`
- `atamo-release-key-public.asc`

------------------------------------------------------------------------

## Maintainer Release Procedure

### 1. Prepare release contents

Finalize:

- repository source tree
- documentation updates
- deployment manifest
- deployment statement
- release notes

Confirm the release folder exists:

```bash
mkdir -p releases/vX.Y.Z
```

------------------------------------------------------------------------

### 2. Build the source archive

From the repository root:

```bash
tar \
--sort=name \
--mtime='UTC YYYY-MM-DD' \
--owner=0 --group=0 --numeric-owner \
--pax-option=exthdr.name=%d/PaxHeaders/%f,delete=atime,delete=ctime \
--exclude='./.git' \
--exclude='./node_modules' \
--exclude='./releases' \
--exclude='./artifacts' \
--exclude='./cache' \
-czf releases/vX.Y.Z/atamo-vX.Y.Z-source.tar.gz .
```

------------------------------------------------------------------------

### 3. Generate the signed manifest

```bash
cd releases/vX.Y.Z

sha256sum \
atamo-vX.Y.Z-source.tar.gz \
atamo-vX.Y.Z-release-notes.txt \
deployment-manifest.mainnet.json \
ATAMO_DEPLOYMENT_STATEMENT_mainnet_YYYY-MM-DD.txt \
> manifest-YYYY-MM-DD.txt

sha256sum manifest-YYYY-MM-DD.txt > manifest-YYYY-MM-DD.txt.sha256

gpg --armor --detach-sign manifest-YYYY-MM-DD.txt.sha256
```

------------------------------------------------------------------------

### 4. Verify locally

```bash
gpg --verify manifest-YYYY-MM-DD.txt.sha256.asc manifest-YYYY-MM-DD.txt.sha256

sha256sum -c manifest-YYYY-MM-DD.txt.sha256
```

------------------------------------------------------------------------

### 5. Commit release artifacts

```bash
git add releases/vX.Y.Z

git commit -S -m "Add ATAMO vX.Y.Z signed release artifacts"

git push
```

------------------------------------------------------------------------

### 6. Create signed Git tag

```bash
git tag -s vX.Y.Z -m "ATAMO vX.Y.Z release"

git push origin vX.Y.Z
```

------------------------------------------------------------------------

### 7. Create GitHub Release

Upload only files from `releases/vX.Y.Z/`.

------------------------------------------------------------------------

### 8. Verify release from clean environment

```bash
git clone <repo>

cd <repo>/releases/vX.Y.Z

gpg --verify manifest-YYYY-MM-DD.txt.sha256.asc manifest-YYYY-MM-DD.txt.sha256

sha256sum -c manifest-YYYY-MM-DD.txt.sha256
```
