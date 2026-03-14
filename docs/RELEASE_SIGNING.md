# ATAMO Release Signing Workflow

Official ATAMO release signing key fingerprint:

05E5 39A2 05D1 33DE 4446 0BD6 3311 09D8 AFF8 B090

Users should verify that any imported public key matches this
fingerprint before trusting signed releases.

---

## Release goals

For each release, publish enough material so a third party can verify:

1. the source came from your signing identity
2. the release tag is authentic
3. the release archive was not modified
4. the contract-address statement is authentic
5. the machine-readable deployment manifest is authentic

---

## Minimal release bundle

For version `v1.0.0`, publish:

```text
releases/
  atamo-v1.0.0-source.tar.gz
  atamo-v1.0.0-source.tar.gz.asc
  atamo-v1.0.0.sha256
  atamo-v1.0.0.sha256.asc
  ATAMO_DEPLOYMENT_STATEMENT_mainnet_YYYY-MM-DD.txt
  ATAMO_DEPLOYMENT_STATEMENT_mainnet_YYYY-MM-DD.txt.asc
  deployment-manifest.mainnet.json
  deployment-manifest.mainnet.json.asc
  atamo-release-key-public.asc
```

---

## A. Tag the release commit

```bash
git checkout main
git pull --ff-only
git tag -s v1.0.0 -m "ATAMO v1.0.0"
git tag -v v1.0.0
git push origin main
git push origin v1.0.0
```

---

## B. Create a source archive from the signed tag

```bash
git archive --format=tar.gz --output releases/atamo-v1.0.0-source.tar.gz v1.0.0
```

This is preferable to zipping random working-directory files because the archive now maps directly to the signed Git tag.

---

## C. Create checksums

```bash
sha256sum releases/atamo-v1.0.0-source.tar.gz > releases/atamo-v1.0.0.sha256
```

If you have more release artifacts, append them:

```bash
sha256sum releases/deployment-manifest.mainnet.json >> releases/atamo-v1.0.0.sha256
sha256sum releases/ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-03-09.txt >> releases/atamo-v1.0.0.sha256
```

---

## D. Sign the release archive and checksum file

```bash
gpg --armor --detach-sign releases/atamo-v1.0.0-source.tar.gz
gpg --armor --detach-sign releases/atamo-v1.0.0.sha256
```

---

## E. Sign the deployment documents

```bash
gpg --armor --detach-sign releases/deployment-manifest.mainnet.json
gpg --armor --detach-sign releases/ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-03-09.txt
```

---

## F. Verify everything before publishing

```bash
git tag -v v1.0.0
gpg --verify releases/atamo-v1.0.0-source.tar.gz.asc releases/atamo-v1.0.0-source.tar.gz
gpg --verify releases/atamo-v1.0.0.sha256.asc releases/atamo-v1.0.0.sha256
gpg --verify releases/deployment-manifest.mainnet.json.asc releases/deployment-manifest.mainnet.json
gpg --verify releases/ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-03-09.txt.asc releases/ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-03-09.txt
sha256sum -c releases/atamo-v1.0.0.sha256
```

---

## G. Publish a release note with explicit trust instructions

Your release notes should include:

- Git tag name
- commit hash
- release signing key fingerprint
- exact files to download
- exact verification commands
- statement that the mainnet token is the proxy, not the implementation

Recommended wording:

> The official ATAMO token on mainnet is the proxy at `0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`. The implementation contract is not the user-facing token.

---

## H. Example verification section for users

```bash
# 1. Import the public key
gpg --import atamo-release-key-public.asc

# 2. Verify the signed Git tag
git fetch --tags
git tag -v v1.0.0

# 3. Verify the release archive signature
gpg --verify atamo-v1.0.0-source.tar.gz.asc atamo-v1.0.0-source.tar.gz

# 4. Verify the signed checksum file
gpg --verify atamo-v1.0.0.sha256.asc atamo-v1.0.0.sha256

# 5. Verify file hashes
sha256sum -c atamo-v1.0.0.sha256

# 6. Verify the deployment statement and manifest
gpg --verify ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-03-09.txt.asc ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-03-09.txt
gpg --verify deployment-manifest.mainnet.json.asc deployment-manifest.mainnet.json
```

---

## I. What not to do

Do not:

- publish unsigned ZIP files only
- publish contract addresses only in social posts
- change the release key without a signed transition notice
- use the implementation contract address as the official token address in public docs

---

## J. Best release cadence

For meaningful releases only:

- docs change only: sign the commit and tag
- protocol or contract release: sign commit, tag, source archive, checksums, deployment statement, manifest
- post-upgrade release: publish a new signed deployment statement immediately
