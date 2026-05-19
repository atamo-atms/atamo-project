# PGP Key + Commit Signing + Tag Signing + Release Signing for ATAMO

This guide is written for a practical ATAMO workflow on a development machine.

It explains how to use the ATAMO release PGP key for:

- Git commit signing
- Git tag signing
- release artifact signing
- signed contract registry verification
- signed deployment/reference files

---

## Goal

ATAMO uses one persistent cryptographic release identity to prove:

- which Git commits are signed by the ATAMO release authority
- which Git tags are official
- which release files are official
- which contract registry files are official
- which deployment references were signed by the ATAMO release authority

That identity is the ATAMO release PGP key.

---

## ATAMO Release Signing Identity

Real name:

```text
ATAMO Security
```

Email:

```text
security@atamo-atms.org
```

Comment:

```text
Main Release Signing Authority
```

Full fingerprint:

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

Project security email:

```text
security@atamo-atms.org
```

---

## Very Important Safety Rule

Do not publish secret-key information.

Never publish files or command output containing:

```text
sec
ssb
PRIVATE KEY
SECRET KEY
export-secret-keys
export-secret-subkeys
```

A line beginning with `sec` means the private key exists in your local GPG keyring.

Example private-key listing that must not be published:

```text
sec   ed25519/A4C7575F79C4E1AC
```

Public documentation should publish only:

- the public key
- the fingerprint
- the public key ID
- the signing identity

---

## 1. Install GnuPG

### Windows

Use Gpg4win.

### Linux / Kali Linux

Check that GnuPG is installed:

```bash
gpg --version
```

If needed:

```bash
sudo apt update
sudo apt install gnupg
```

---

## 2. ATAMO Signing Identity

Use this identity for the release key:

```text
Name: ATAMO Security
Email: security@atamo-atms.org
Comment: Main Release Signing Authority
```

---

## 3. Key Structure Used by ATAMO

The current ATAMO release-signing identity uses the following OpenPGP key structure.

### Primary Key

```text
Type:
ed25519

Key ID:
A4C7575F79C4E1AC

Capabilities:
[S] Sign
[C] Certify

Fingerprint:
7FF6 8D4A 2A54 F8CC 8641 E880 A4C7 575F 79C4 E1AC
```

The primary Ed25519 key is the root identity of the ATAMO release authority.

It is used for:

- Git commit signing
- Git tag signing
- release-artifact signing
- certification of subkeys
- repository identity verification

---

### Encryption Subkey

```text
Type:
cv25519

Key ID:
0903679339694FD2

Capability:
[E] Encrypt

Fingerprint:
68B3 2B70 DB0F 0FC3 2597 0708 0903 6793 3969 4FD2
```

The Cv25519 encryption subkey may be used for encrypted communication,
including private security reports or sensitive operational communication.

---

### Current Key Expiration

```text
Primary key expiration:
2028-05-13

Encryption subkey expiration:
2028-05-13
```

Expiration dates may be extended through future signed key updates.

---

### Verify Installed Key Structure

To inspect the installed public-key structure:

```bash
gpg --list-keys --keyid-format LONG --with-subkey-fingerprint
```

To inspect local secret-key entries:

```bash
gpg --list-secret-keys --keyid-format LONG --with-subkey-fingerprint
```

Expected public-key structure:

```text
pub   ed25519/A4C7575F79C4E1AC
      7FF68D4A2A54F8CC8641E880A4C7575F79C4E1AC
uid   ATAMO Security (Main Release Signing Authority) <security@atamo-atms.org>
sub   cv25519/0903679339694FD2
      68B32B70DB0F0FC3259707080903679339694FD2
```

Expected local secret-key structure:

```text
sec   ed25519/A4C7575F79C4E1AC
ssb   cv25519/0903679339694FD2
```

Do not publish secret-key exports or operational backups.

Only the public key, fingerprints, and public-key listings should be published.


---

## 4. List Public Keys

Use this command when checking publishable public-key information:

```bash
gpg --list-keys --keyid-format LONG security@atamo-atms.org
```

Expected public-key style output should begin with `pub`, not `sec`.

Example public-key style output:

```text
pub   ed25519/A4C7575F79C4E1AC
      7FF68D4A2A54F8CC8641E880A4C7575F79C4E1AC
uid   ATAMO Security (Main Release Signing Authority) <security@atamo-atms.org>
```

This type of public-key listing is safe to publish.

---

## 5. List Secret Keys Locally Only

Use this only on your own secure machine:

```bash
gpg --list-secret-keys --keyid-format LONG security@atamo-atms.org
```

If the output begins with `sec`, that means GPG is showing a private-key entry.

Do not publish that output.

---

## 6. Export Public Key

Export only the public key for publication:

```bash
gpg --armor --export security@atamo-atms.org > atamo-release-key-public.asc
```

Alternative using the long key ID:

```bash
gpg --armor --export A4C7575F79C4E1AC > atamo-release-key-public.asc
```

Verify the exported public key:

```bash
gpg --show-keys --fingerprint atamo-release-key-public.asc
```

Expected fingerprint:

```text
7FF6 8D4A 2A54 F8CC 8641 E880 A4C7 575F 79C4 E1AC
```

---

## 7. Backup Secret Keys

Secret-key backups are sensitive.

Create them only on a secure machine and store them offline.

```bash
gpg --armor --export-secret-keys A4C7575F79C4E1AC > atamo-release-key-secret-backup.asc
gpg --armor --export-secret-subkeys A4C7575F79C4E1AC > atamo-release-key-secret-subkeys.asc
```

Create a revocation certificate:

```bash
gpg --output atamo-release-key-revocation.asc --gen-revoke A4C7575F79C4E1AC
```

Store these files offline.

Never commit them to Git.

Never upload them to the website.

Never send them through email, chat, or cloud storage unless you fully understand and accept the risk.

Sensitive backup files include:

```text
atamo-release-key-secret-backup.asc
atamo-release-key-secret-subkeys.asc
atamo-release-key-revocation.asc
```

---

## 8. Configure Git Signing

Configure Git to use the ATAMO release key:

```bash
git config user.name "ATAMO Security"
git config user.email "security@atamo-atms.org"
git config user.signingkey A4C7575F79C4E1AC
git config commit.gpgsign true
git config tag.gpgSign true
```

Check configuration:

```bash
git config --list | grep -E "user.name|user.email|user.signingkey|commit.gpgsign|tag.gpgSign"
```

Expected:

```text
user.name=ATAMO Security
user.email=security@atamo-atms.org
user.signingkey=A4C7575F79C4E1AC
commit.gpgsign=true
tag.gpgsign=true
```

---

## 9. Sign a Commit

Create a signed commit:

```bash
git commit -S -m "message"
```

Verify the latest commit signature:

```bash
git log --show-signature -1
```

Expected result should include a good signature from the ATAMO release identity.

---

## 10. Sign a Git Tag

Create a signed tag:

```bash
git tag -s v1.0.0 -m "ATAMO v1.0.0"
```

Verify the signed tag:

```bash
git tag -v v1.0.0
```

Push the signed tag:

```bash
git push origin v1.0.0
```

---

## 11. Sign a Release File

Create a detached ASCII-armored signature:

```bash
gpg --armor --detach-sign --local-user A4C7575F79C4E1AC file
```

This creates:

```text
file.asc
```

Verify:

```bash
gpg --verify file.asc file
```

---

## 12. Sign a Checksum File

Example:

```bash
sha256sum contracts.json > contracts.json.sha256
gpg --armor --detach-sign --local-user A4C7575F79C4E1AC contracts.json.sha256
```

Verify:

```bash
gpg --verify contracts.json.sha256.asc contracts.json.sha256
sha256sum -c contracts.json.sha256
```

Expected:

```text
Good signature
contracts.json: OK
```

---

## 13. Publish Fingerprint Everywhere

Publish the official ATAMO release fingerprint in documentation, release pages, and verification pages.

Spaced format:

```text
7FF6 8D4A 2A54 F8CC 8641 E880 A4C7 575F 79C4 E1AC
```

Compact format:

```text
7FF68D4A2A54F8CC8641E880A4C7575F79C4E1AC
```

Also publish the public key file:

```text
atamo-release-key-public.asc
```

Do not publish secret-key files or `sec` listings.

---

## 14. Release Directory Example

Example release directory:

```text
releases/v1.0.0/
  atamo-v1.0.0-source.tar.gz
  atamo-v1.0.0-release-notes.txt
  deployment-manifest.mainnet.json
  ATAMO_DEPLOYMENT_STATEMENT_mainnet_YYYY-MM-DD.txt
  manifest-YYYY-MM-DD.txt
  manifest-YYYY-MM-DD.txt.asc
  manifest-YYYY-MM-DD.txt.sha256
  manifest-YYYY-MM-DD.txt.sha256.asc
```

---

## 15. Contract Registry Signing Example

Official contract registry files:

```text
contracts.json
contracts.json.sha256
contracts.json.sha256.asc
```

Generate and sign:

```bash
sha256sum contracts.json > contracts.json.sha256
gpg --armor --detach-sign --local-user A4C7575F79C4E1AC contracts.json.sha256
```

Verify:

```bash
gpg --verify contracts.json.sha256.asc contracts.json.sha256
sha256sum -c contracts.json.sha256
```

---

## 16. Search Repository for Old Fingerprints

From the repository root:

```bash
grep -RIn "05E539A205D133DE44460BD6331109D8AFF8B090" . \
  --exclude-dir=.git \
  --exclude-dir=node_modules \
  --exclude-dir=artifacts \
  --exclude-dir=cache
```

Also search spaced old fingerprint format:

```bash
grep -RIn "05E5 39A2 05D1 33DE 4446 0BD6 3311 09D8 AFF8 B090" . \
  --exclude-dir=.git \
  --exclude-dir=node_modules \
  --exclude-dir=artifacts \
  --exclude-dir=cache
```

Search old key ID:

```bash
grep -RIn "331109D8AFF8B090" . \
  --exclude-dir=.git \
  --exclude-dir=node_modules \
  --exclude-dir=artifacts \
  --exclude-dir=cache
```

Expected result after cleanup:

```text
No output
```

---

## 17. Final Verification Checklist

Before publishing a release, confirm:

- public key exports correctly
- fingerprint matches the official fingerprint
- no secret-key backup files are committed
- no `sec` output is published in public documentation
- signed Git tag verifies successfully
- signed release files verify successfully
- checksum files verify successfully
- contract registry signature verifies successfully
- old fingerprints are not present in public docs
- official contract addresses match the signed registry

---

## Final Principle

The public key and fingerprint are meant to be public.

The secret key, secret subkeys, revocation certificate, and any output showing `sec` are private operational materials.

ATAMO release verification depends on publishing the public identity while protecting the private signing material.
