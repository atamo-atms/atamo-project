# ATAMO Release Signing Workflow

Official ATAMO releases are verified through:

- signed Git commits
- signed Git release tags
- signed SHA256 checksum manifests
- published release verification artifacts
- verified Ethereum Mainnet deployment records

The signed Git tag and signed checksum manifest together define the
canonical ATAMO release state.

---

# Official Release Signing Identity

Official ATAMO release signing key fingerprint:

```text
7FF6 8D4A 2A54 F8CC 8641 E880 A4C7 575F 79C4 E1AC
```

Compact fingerprint:

```text
7FF68D4A2A54F8CC8641E880A4C7575F79C4E1AC
```

Long key ID:

```text
A4C7575F79C4E1AC
```

Official signing identity:

```text
ATAMO Security (Main Release Signing Authority) <security@atamo-atms.org>
```

Users should verify that any imported public key matches this fingerprint
before trusting signed releases.

---

# Release Goals

For each official release, publish enough material so a third party can verify:

1. the release tag is authentic
2. the release artifacts were not modified
3. the checksum manifest is authentic
4. the deployment statement is authentic
5. the machine-readable deployment manifest is authentic
6. the deployment records are authentic
7. the published contract addresses match Ethereum Mainnet
8. the canonical token address is the SecureToken proxy

---

# Minimal v1.0.0 Release Bundle

For version `v1.0.0`, the release directory is:

```text
releases/v1.0.0/
```

Expected release files:

```text
deployment-manifest.mainnet.json
deployment-records-full.mainnet.json
ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt

SHA256SUMS
SHA256SUMS.asc

ATAMO_RELEASE_PGP_PUBLIC_KEY.asc
```

File purposes:

```text
deployment-manifest.mainnet.json
  Canonical deployment manifest and governance topology.

deployment-records-full.mainnet.json
  Extended deployment, verification, ownership, and security metadata.

ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt
  Human-readable deployment authenticity and release statement.

SHA256SUMS
  SHA256 hashes of official release artifacts.

SHA256SUMS.asc
  ASCII-armored detached GPG signature for SHA256SUMS.

ATAMO_RELEASE_PGP_PUBLIC_KEY.asc
  Public key used to verify release signatures.
```

---

# A. Prepare Release Files

From repository root:

```bash
git status
```

Expected result before final release commit:

```text
nothing to commit, working tree clean
```

Review release artifacts under:

```text
releases/v1.0.0/
```

---

# B. Commit Release Artifacts

Add finalized release files:

```bash
git add releases/v1.0.0/deployment-manifest.mainnet.json
git add releases/v1.0.0/deployment-records-full.mainnet.json
git add releases/v1.0.0/ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt
git add releases/v1.0.0/ATAMO_RELEASE_PGP_PUBLIC_KEY.asc
```

Create signed commit:

```bash
git commit -S -m "Finalize ATAMO v1.0.0 deployment release artifacts"
```

---

# C. Create SHA256SUMS

Generate release checksums:

```bash
sha256sum \
releases/v1.0.0/deployment-manifest.mainnet.json \
releases/v1.0.0/deployment-records-full.mainnet.json \
releases/v1.0.0/ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt \
> releases/v1.0.0/SHA256SUMS
```

Verify checksum file:

```bash
sha256sum -c releases/v1.0.0/SHA256SUMS
```

Expected result:

```text
releases/v1.0.0/deployment-manifest.mainnet.json: OK
releases/v1.0.0/deployment-records-full.mainnet.json: OK
releases/v1.0.0/ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt: OK
```

---

# D. Sign SHA256SUMS

Create detached ASCII-armored signature:

```bash
gpg --armor --detach-sign --local-user A4C7575F79C4E1AC releases/v1.0.0/SHA256SUMS
```

This creates:

```text
releases/v1.0.0/SHA256SUMS.asc
```

Verify signature:

```bash
gpg --verify releases/v1.0.0/SHA256SUMS.asc releases/v1.0.0/SHA256SUMS
```

Expected result:

```text
gpg: Good signature from "ATAMO Security (Main Release Signing Authority) <security@atamo-atms.org>"
```

---

# E. Commit Signed Checksums

Add checksum files:

```bash
git add releases/v1.0.0/SHA256SUMS
git add releases/v1.0.0/SHA256SUMS.asc
```

Create signed commit:

```bash
git commit -S -m "Add signed checksums for ATAMO v1.0.0 release"
```

---

# F. Create Signed Git Tag

Create signed release tag:

```bash
git tag -s v1.0.0 -m "ATAMO v1.0.0 Ethereum Mainnet release"
```

Verify signed tag:

```bash
git tag -v v1.0.0
```

Expected result:

```text
gpg: Good signature from "ATAMO Security (Main Release Signing Authority) <security@atamo-atms.org>"
```

Check the commit anchored by the tag:

```bash
git rev-list -n 1 v1.0.0
```

---

# G. Push Release

Push commits and tag:

```bash
git push origin main
git push origin v1.0.0
```

Final local check:

```bash
git status
```

Expected result:

```text
nothing to commit, working tree clean
```

---

# H. User Verification Workflow

Import the ATAMO release public key:

```bash
gpg --import releases/v1.0.0/ATAMO_RELEASE_PGP_PUBLIC_KEY.asc
```

Verify the imported fingerprint:

```bash
gpg --fingerprint security@atamo-atms.org
```

Expected fingerprint:

```text
7FF6 8D4A 2A54 F8CC 8641 E880 A4C7 575F 79C4 E1AC
```

Verify the signed Git tag:

```bash
git fetch --tags
git tag -v v1.0.0
```

Verify the signed checksum manifest:

```bash
gpg --verify releases/v1.0.0/SHA256SUMS.asc releases/v1.0.0/SHA256SUMS
```

Verify release artifact hashes:

```bash
sha256sum -c releases/v1.0.0/SHA256SUMS
```

---

# I. Canonical Token Notice

The official ATAMO token on Ethereum Mainnet is the SecureToken proxy:

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

Users, exchanges, wallets, custodians, explorers, analytics providers,
and integrations should use only this proxy address.

Implementation contracts are not user-facing token contracts.

---

# J. Release Notes Should Include

Release notes should include:

- Git tag name
- release signing key fingerprint
- exact release artifact list
- exact verification commands
- canonical token proxy address
- statement that implementation contracts are not user-facing token contracts
- link to `releases/v1.0.0/`
- link to `docs/VERIFYING.md`

Recommended wording:

> The official ATAMO token on Ethereum Mainnet is the SecureToken proxy at `0x38604c42c16e29BbFbc5479668453f18cB6cf335`.
>
> Users should interact only with the proxy contract.
>
> Implementation contracts are not user-facing token contracts.

---

# Secret-Key Safety

Never publish:

- secret-key backups
- secret subkey backups
- revocation certificates
- output beginning with `sec`
- exported secret-key material
- exported secret-subkey material

Never commit secret-key material into Git repositories.

Secret-key material should be stored offline and protected separately from
public release artifacts.

---

# What Not To Do

Do not:

- publish unsigned ZIP files as official releases
- publish contract addresses only in social posts
- change the release key without a signed transition notice
- use implementation contract addresses as official token addresses
- embed a file hash inside the same file being hashed
- embed a final Git commit hash inside files before the final commit is created
- publish secret-key exports or secret-key listings

---

# Release Cadence Guidance

For documentation-only releases:

- sign commits
- create signed tag when appropriate
- update release notes if public verification state changes

For protocol or deployment releases:

- sign commits
- publish deployment manifests
- publish deployment statement
- publish signed checksum manifest
- create signed Git tag
- verify deployed contract addresses
- verify proxy and implementation relationships

For post-upgrade releases:

- publish a new signed deployment statement
- publish updated deployment records
- publish updated checksum manifest
- create a new signed Git tag

---

# Final Principle

The ATAMO release-signing model is designed to allow independent third parties to verify:

- repository authenticity
- release authenticity
- deployment authenticity
- checksum integrity
- deployment consistency
- canonical token address
- governance ownership records

Verification should rely on:

- signed Git tags
- signed checksum manifests
- deployment manifests
- deployment statements
- verified on-chain contracts
- public blockchain records