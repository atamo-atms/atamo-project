# VERIFYING.md — Independent Verification Guide for ATAMO

Statement Date: 2026-05-16  
Network: Ethereum Mainnet  
Project: ATAMO

This document explains how independent users, exchanges, auditors,
integrators, and researchers can verify the ATAMO protocol using only:

- public blockchain data
- verified smart contracts
- signed Git tags
- signed release artifacts
- deterministic builds
- cryptographic signatures

The verification model is designed so that critical trust assumptions can
be independently validated without relying on private promises or
off-chain claims.

---

# Official Ethereum Mainnet Addresses

## Governance Root

### ATAMO Custodian Safe (2-of-3)

```text
0xe3b72bdb899364ce86949746D31CCba5f384b949
```

Safe interface:

```text
https://app.safe.global/home?safe=eth:0xe3b72bdb899364ce86949746D31CCba5f384b949
```

---

# Timelock Governance Layer

## Timelock Proxy

```text
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
```

## Timelock Implementation

```text
0xb0d8dc6a08Cb4F93a795c53867ac990C8ce4B0E0
```

---

# Token System

## SecureToken Proxy (Canonical User-Facing ATMS Token)

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

## SecureToken Implementation

```text
0xD0E06380aF1927c5d929625406d7E9896a80C09c
```

---

# Participation and Governance Coordination Layer

## TokenActionRecorder

```text
0xAA7152784479Ed53147A12514602968327c9965E
```

## ATMSParticipationVault

```text
0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4
```

---

# Official Mainnet Token Statement

> The official ATAMO token on Ethereum Mainnet is the SecureToken proxy at:
>
> `0x38604c42c16e29BbFbc5479668453f18cB6cf335`
>
> Users, exchanges, wallets, explorers, and integrations should interact only with the proxy contract.
>
> Implementation contracts are not user-facing token contracts.

---

# Step 1 — Verify the SecureToken Proxy

Open Etherscan:

```text
https://etherscan.io
```

Search for:

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

Open:

```text
Contract → Read as Proxy
```

Confirm the following values:

| Function | Expected Value |
|---|---|
| `name()` | `ATAMO` |
| `symbol()` | `ATMS` |
| `decimals()` | `18` |
| `owner()` | `0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8` |
| `timelock()` | `0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8` |

This confirms that the token is controlled by the timelock rather than by an externally owned account.

---

# Step 2 — Verify the Timelock Proxy

Search for:

```text
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
```

Open:

```text
Contract → Read as Proxy
```

Confirm:

| Function | Expected Value |
|---|---|
| `owner()` | `0xe3b72bdb899364ce86949746D31CCba5f384b949` |
| `minDelay()` | `172800` |
| `gracePeriod()` | `5184000` |
| `guardian()` | `0x0000000000000000000000000000000000000000` |

This confirms that governance execution is controlled by the Safe and enforced through delayed execution.

---

# Step 3 — Verify the Governance Chain

Expected governance ownership chain:

```text
Safe
  ↓
Timelock
  ↓
SecureToken
```

Independent verifiers should confirm:

- Timelock owner = Safe
- SecureToken owner = Timelock
- SecureToken timelock pointer = Timelock

If all three relationships match, no single externally owned account directly controls token governance.

---

# Step 4 — Verify the Safe Multisig

Open the Safe interface:

```text
https://app.safe.global/home?safe=eth:0xe3b72bdb899364ce86949746D31CCba5f384b949
```

Confirm:

- Safe contains 3 owners
- threshold requires 2 signatures
- governance actions require multisig approval
- transactions require proposal and approval before execution

This confirms governance requires multisignature coordination.

---

# Step 5 — Verify Proxy Relationships

On Etherscan, confirm that both:

- SecureToken
- Timelock

are recognized as proxy contracts and linked to verified implementation contracts.

Expected implementation addresses:

## Timelock Implementation

```text
0xb0d8dc6a08Cb4F93a795c53867ac990C8ce4B0E0
```

## SecureToken Implementation

```text
0xD0E06380aF1927c5d929625406d7E9896a80C09c
```

Users should always interact with the proxy contracts rather than the implementations.

---

# Step 6 — Verify Contract Source Code

On Etherscan, verify that the implementation contracts show:

- Contract Source Code Verified
- matching Solidity compiler version
- matching optimizer settings

Expected compiler configuration:

| Setting | Expected Value |
|---|---|
| Solidity Version | `0.8.22` |
| Optimizer Enabled | `true` |
| Optimizer Runs | `200` |

Reference documentation:

```text
docs/BUILD.md
docs/DEPLOYMENT.md
docs/REPRODUCIBLE_BUILD.md
```

---

# Step 7 — Verify Release Authenticity

ATAMO publishes signed release materials for independent verification.

Primary release-verification files:

```text
releases/v1.0.0/
```

Expected release artifacts:

```text
deployment-manifest.mainnet.json
deployment-records-full.mainnet.json
ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt
SHA256SUMS
SHA256SUMS.asc
```

These artifacts allow independent verification of:

- deployment authenticity
- release integrity
- canonical contract addresses
- governance ownership relationships
- release consistency

---

# Step 8 — Import the ATAMO Release Key

Import the official public release key:

```bash
gpg --import atamo-release-key-public.asc
```

Verify the fingerprint:

```text
7FF6 8D4A 2A54 F8CC 8641 E880 A4C7 575F 79C4 E1AC
```

Compact fingerprint:

```text
7FF68D4A2A54F8CC8641E880A4C7575F79C4E1AC
```

Official signing identity:

```text
ATAMO Security (Main Release Signing Authority) <security@atamo-atms.org>
```

---

# Step 9 — Verify Signed Git Tags

Verify the official release tag:

```bash
git tag -v v1.0.0
```

Expected result should include:

```text
gpg: Good signature from "ATAMO Security (Main Release Signing Authority) <security@atamo-atms.org>"
```

This confirms the repository release state was signed by the official release identity.

---

# Step 10 — Verify Signed Release Artifacts

Verify the signed checksum manifest:

```bash
gpg --verify \
releases/v1.0.0/SHA256SUMS.asc \
releases/v1.0.0/SHA256SUMS
```

Expected result:

```text
gpg: Good signature from "ATAMO Security (Main Release Signing Authority) <security@atamo-atms.org>"
```

---

# Step 11 — Verify Artifact Checksums

Verify release hashes:

```bash
sha256sum -c releases/v1.0.0/SHA256SUMS
```

Expected result:

```text
releases/v1.0.0/deployment-manifest.mainnet.json: OK
releases/v1.0.0/deployment-records-full.mainnet.json: OK
releases/v1.0.0/ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt: OK
```

If all hashes verify successfully, the artifacts match the signed checksum manifest exactly.

---

# Step 12 — Verify Reproducible Build Procedure

Independent verifiers may reproduce the build process locally.

Typical verification flow:

```bash
git checkout v1.0.0

git tag -v v1.0.0

npm ci

npx hardhat clean

npx hardhat compile
```

Then compare:

- compiled bytecode
- verified Etherscan bytecode
- deployment records
- artifact metadata

Reference:

```text
docs/REPRODUCIBLE_BUILD.md
```

---

# Step 13 — Verify Deployment Records

Independent verifiers should compare:

- signed deployment records
- signed deployment statement
- Etherscan deployment transactions
- deployment block numbers
- implementation addresses
- proxy relationships
- Safe ownership relationships

Primary verification files:

```text
releases/v1.0.0/deployment-manifest.mainnet.json
releases/v1.0.0/deployment-records-full.mainnet.json
releases/v1.0.0/ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt
```

---

# What Independent Verification Confirms

Independent verification helps confirm:

- no single EOA directly controls the token
- governance flows through:
  
```text
Safe → Timelock → SecureToken
```

- privileged actions require multisig approval
- privileged actions are delayed through the timelock
- no guardian emergency key is currently configured
- upgrades require governance execution
- source code is publicly verifiable
- release artifacts are cryptographically signed
- deployment metadata is independently auditable

These guarantees are enforced through:

- smart contracts
- multisig governance
- timelock delays
- deterministic builds
- cryptographic signatures
- public blockchain state

---

# Final Principle

ATAMO is designed so that critical governance assumptions can be independently verified.

Verification should rely on:

- Ethereum Mainnet data
- verified contract source code
- signed Git tags
- signed release artifacts
- deterministic compilation
- public cryptographic proofs

rather than trust in a single operator or organization.