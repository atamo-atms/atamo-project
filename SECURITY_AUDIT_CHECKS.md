# SECURITY_AUDIT_CHECKS.md

# Quick Security Checks for Crypto Repositories

These checks help ensure no sensitive material was accidentally
committed.

------------------------------------------------------------------------

## 1. Search for private keys

Run from repository root:

```bash
git ls-files | grep -Ei '(.env|.key$|\.pem$|\.p12$|\.pfx$|id_rsa|id_ed25519|mnemonic|seed|secret|private)'
```

Expected result:

```text
No output.
```

------------------------------------------------------------------------

## 2. Scan repository for secret patterns

```bash
grep -RIn --exclude-dir=.git --exclude-dir=node_modules \
-E '(BEGIN (RSA|EC|OPENSSH|PGP) PRIVATE KEY|mnemonic|seed phrase|PRIVATE_KEY|API_KEY|SECRET_KEY|ACCESS_TOKEN)' .
```

Expected result:

```text
No private keys or secrets detected.
```

------------------------------------------------------------------------

## 3. Check for accidentally committed environment files

```bash
git ls-files | grep ".env"
```

Expected result:

```text
No secrets in tracked environment files.
```

------------------------------------------------------------------------

## 4. Verify release integrity

```bash
cd releases/v1.0.0
```

Verify the signed Git release tag:

```bash
git tag -v v1.0.0
```

Expected result:

```text
gpg: Good signature from ...
```

Verify the signed checksum manifest:

```bash
gpg --verify SHA256SUMS.asc SHA256SUMS
```

Expected result:

```text
gpg: Good signature from ...
```

Verify release artifact hashes:

```bash
sha256sum -c SHA256SUMS
```

Expected result:

```text
deployment-manifest.mainnet.json: OK
deployment-records-full.mainnet.json: OK
ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt: OK
```

The signed Git tag and signed checksum manifest together define the canonical ATAMO v1.0.0 Ethereum Mainnet release.


