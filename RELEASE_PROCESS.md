# RELEASE_PROCESS.md

# ATAMO Release Process

This document describes the official process for preparing, signing,
verifying, and publishing ATAMO releases.

------------------------------------------------------------------------

## Release Principles

Every public ATAMO release must be:

-   reproducible
-   cryptographically signed
-   independently verifiable
-   tied to a signed Git tag
-   published with a signed checksum manifest

The signed checksum manifest is the cryptographic definition of the
release.

------------------------------------------------------------------------

## Release Directory Layout

Each release is stored under:

releases/vX.Y.Z/

Example:

releases/v1.0.0/ ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-03-14.txt
atamo-v1.0.0-release-notes.txt atamo-v1.0.0-source.tar.gz
deployment-manifest.mainnet.json manifest-2026-03-14.txt
manifest-2026-03-14.txt.asc manifest-2026-03-14.txt.sha256

------------------------------------------------------------------------

## Required Release Artifacts

Each release must include:

-   versioned source archive
-   release notes
-   finalized deployment manifest
-   finalized deployment statement
-   signed checksum manifest
-   checksum of the manifest itself

Required files:

-   atamo-vX.Y.Z-source.tar.gz
-   atamo-vX.Y.Z-release-notes.txt
-   deployment-manifest.mainnet.json
-   ATAMO_DEPLOYMENT_STATEMENT_mainnet_YYYY-MM-DD.txt
-   manifest-YYYY-MM-DD.txt
-   manifest-YYYY-MM-DD.txt.asc
-   manifest-YYYY-MM-DD.txt.sha256

------------------------------------------------------------------------

## Release Signing Identity

Official ATAMO releases are signed using the ATAMO Release Key.

Expected fingerprint:

05E539A205D133DE44460BD6331109D8AFF8B090

The trusted public key is published in:

-   KEYS
-   atamo-release-key-public.asc

------------------------------------------------------------------------

## Maintainer Release Procedure

### 1. Prepare release contents

Finalize:

-   repository source tree
-   documentation updates
-   deployment manifest
-   deployment statement
-   release notes

Confirm the release folder exists:

mkdir -p releases/vX.Y.Z

------------------------------------------------------------------------

### 2. Build the source archive

From the repository root:

tar\
--sort=name\
--mtime='UTC YYYY-MM-DD'\
--owner=0 --group=0 --numeric-owner\
--pax-option=exthdr.name=%d/PaxHeaders/%f,delete=atime,delete=ctime\
--exclude='./.git'\
--exclude='./node_modules'\
--exclude='./releases'\
--exclude='./artifacts'\
--exclude='./cache'\
-czf releases/vX.Y.Z/atamo-vX.Y.Z-source.tar.gz .

------------------------------------------------------------------------

### 3. Generate the signed manifest

cd releases/vX.Y.Z

sha256sum\
atamo-vX.Y.Z-source.tar.gz\
atamo-vX.Y.Z-release-notes.txt\
deployment-manifest.mainnet.json\
ATAMO_DEPLOYMENT_STATEMENT_mainnet_YYYY-MM-DD.txt\
\> manifest-YYYY-MM-DD.txt

gpg --armor --detach-sign manifest-YYYY-MM-DD.txt

sha256sum manifest-YYYY-MM-DD.txt \> manifest-YYYY-MM-DD.txt.sha256

------------------------------------------------------------------------

### 4. Verify locally

gpg --verify manifest-YYYY-MM-DD.txt.asc manifest-YYYY-MM-DD.txt
sha256sum -c manifest-YYYY-MM-DD.txt

------------------------------------------------------------------------

### 5. Commit release artifacts

git add releases/vX.Y.Z git commit -m "Add ATAMO vX.Y.Z signed release
artifacts" git push

------------------------------------------------------------------------

### 6. Create signed Git tag

git tag -s vX.Y.Z -m "ATAMO vX.Y.Z release" git push origin vX.Y.Z

------------------------------------------------------------------------

### 7. Create GitHub Release

Upload only files from releases/vX.Y.Z/.

------------------------------------------------------------------------

### 8. Verify release from clean environment

git clone `<repo>`{=html} cd `<repo>`{=html}/releases/vX.Y.Z

gpg --verify manifest-YYYY-MM-DD.txt.asc manifest-YYYY-MM-DD.txt
sha256sum -c manifest-YYYY-MM-DD.txt
