# package-lock.json

This document explains the purpose and operational requirements of
`package-lock.json` in the ATAMO repository.

The ATAMO protocol relies on deterministic builds and reproducible
dependency resolution.

`package-lock.json` is a critical part of that process.

---

# Purpose

`package-lock.json` locks the exact dependency tree used by the project.

This ensures that:

- dependencies resolve consistently
- builds remain reproducible
- compiled artifacts remain deterministic
- auditors can reproduce the environment
- release manifests remain stable

Without a lock file, dependency drift may occur.

---

# Repository Location

`package-lock.json` must exist in the repository root.

Expected structure:

```text
package.json
package-lock.json
hardhat.config.js
```

---

# Important Rules

## Do Not Hand-Edit

`package-lock.json` must never be manually edited.

It is generated automatically by npm.

Manual edits may:

- corrupt dependency integrity
- create inconsistent builds
- invalidate reproducibility
- break release verification

---

## Always Commit the Lock File

The lock file must always be committed to Git.

Required committed files:

```text
package.json
package-lock.json
```

Both files together define the repository dependency state.

---

# Dependency Installation

## Recommended Production Install

Use deterministic installation:

```bash
npm ci
```

Why:

- installs exact locked versions
- removes existing node_modules first
- prevents dependency drift
- improves reproducibility
- preferred for CI/CD and releases

---

## Development Install

For local development:

```bash
npm install
```

This may update the lock file if dependencies change.

Review lock-file changes carefully before committing.

---

# Reproducible Builds

The ATAMO release process relies on:

- locked dependencies
- pinned compiler configuration
- deterministic build procedures

Core reproducibility commands:

```bash
npm ci
npx hardhat compile
```

These commands should produce consistent compilation artifacts when run
in the same environment.

---

# Relation to Security

Dependency drift may create:

- inconsistent bytecode
- unreviewed package changes
- supply-chain risk
- failed reproducibility checks

The lock file reduces these risks by fixing exact package versions.

---

# CI/CD Recommendations

Recommended CI/CD pipeline:

```bash
npm ci
npx hardhat compile
npx hardhat test
```

CI systems should avoid:

```bash
npm install
```

unless dependency updates are intentionally being created.

---

# Release Recommendations

Before publishing an official ATAMO release:

1. Verify `package-lock.json` is committed and matches the intended dependency state
2. Verify no unexpected dependency changes exist
3. Verify repository state is clean:

```bash
git status
```

Expected result:

```text
nothing to commit, working tree clean
```

4. Perform deterministic dependency installation:

```bash
npm ci
```

5. Clean previous build artifacts:

```bash
npx hardhat clean
```

6. Rebuild compilation artifacts:

```bash
npx hardhat compile
```

7. Run the full test suite:

```bash
npx hardhat test
```

8. Run coverage analysis:

```bash
npx hardhat coverage
```

9. Validate upgrade safety:

```bash
npm run validate:token
npm run validate:timelock
```

10. Verify deployment manifests and release records:

```text
releases/v1.0.0/deployment-manifest.mainnet.json
releases/v1.0.0/deployment-records-full.mainnet.json
releases/v1.0.0/ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt
```

11. Generate release checksums:

```bash
sha256sum \
releases/v1.0.0/deployment-manifest.mainnet.json \
releases/v1.0.0/deployment-records-full.mainnet.json \
releases/v1.0.0/ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt \
> releases/v1.0.0/SHA256SUMS
```

12. Verify generated checksums:

```bash
sha256sum -c releases/v1.0.0/SHA256SUMS
```

13. Sign the checksum manifest:

```bash
gpg --armor --detach-sign releases/v1.0.0/SHA256SUMS
```

14. Create signed Git release tag:

```bash
git tag -s v1.0.0 -m "ATAMO v1.0.0 Ethereum Mainnet release"
```

15. Verify signed release tag:

```bash
git tag -v v1.0.0
```

16. Publish release artifacts and signed tag together.

The signed Git tag and signed checksum manifest together define the
canonical ATAMO release state.

---

# Security Recommendations

Recommended practices:

- review dependency updates carefully
- minimize unnecessary packages
- audit new dependencies
- avoid automatic dependency drift
- pin critical tooling versions
- verify reproducible compilation

---

# Typical Commands

## Install dependencies deterministically

```bash
npm ci
```

## Install or update dependencies

```bash
npm install
```

## Rebuild repository

```bash
npx hardhat compile
```

## Run tests

```bash
npx hardhat test
```

---

# Notes

The lock file is operational infrastructure and does not directly affect
on-chain protocol logic.

However, it is critical for:

- reproducible builds
- deterministic releases
- deployment verification
- independent auditing
- release integrity verification

---

# Related Documentation

Additional reproducibility and release documentation:

```text
docs/BUILD.md
docs/REPRODUCIBLE_BUILD.md
docs/RELEASE_SIGNING.md
docs/VERIFYING.md
SECURITY_RELEASE_PROCESS.md
```
