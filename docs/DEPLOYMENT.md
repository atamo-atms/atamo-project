# ATAMO Mainnet Deployment Record

This document is the canonical deployment record for the ATAMO protocol
on Ethereum Mainnet.

Its purpose is to allow independent third parties to verify:

- deployed contracts
- governance ownership
- proxy relationships
- timelock authority
- participation-layer deployment
- governance execution flow
- compiler configuration
- release authenticity
- deterministic build configuration

---

# Project Information

| Property | Value |
|---|---|
| Project | ATAMO |
| Token Symbol | ATMS |
| Standard | ERC-20 |
| Upgradeability | UUPS Proxy |
| Decimals | 18 |
| Smallest Unit Name | STILL |
| Maximum Supply | 200,000,000 ATMS |
| Network | Ethereum Mainnet |

---

# Compiler and Build Configuration

The following build settings are intended to match Etherscan
verification and repository configuration.

| Setting | Value |
|---|---|
| Solidity Compiler | 0.8.22 |
| Optimizer | Enabled |
| Optimizer Runs | 200 |
| License | MIT |

The repository `hardhat.config.js` currently defines:

```javascript
solidity: {
version: "0.8.22",
settings: {
optimizer: {
enabled: true,
runs: 200
    }
  }
}
```

Independent verifiers should compare:

```text
Etherscan → Contract → Code → Compiler Details
```

against repository configuration.

---

# Governance Ownership Chain

The deployed governance chain is:

```text
ATAMO Custodian Safe (2-of-3)
        ↓
Timelock Proxy
        ↓
SecureToken Proxy
        ↓
SecureToken Implementation
```

Participation coordination layer:

```text
Users
        ↓
ATMSParticipationVault
```

Governance execution metadata layer:

```text
TokenActionRecorder
```

No externally owned account directly controls token minting, pausing,
or upgrades.

---

# Mainnet Contract Addresses

## Governance Root

### ATAMO Custodian Safe (2-of-3)

```text
0xe3b72bdb899364ce86949746D31CCba5f384b949
```

---

## Timelock

### Timelock Proxy

```text
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
```

### Timelock Implementation

```text
0xb0d8dc6a08Cb4F93a795c53867ac990C8ce4B0E0
```

---

## SecureToken (ATMS)

### SecureToken Proxy

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

### SecureToken Implementation

```text
0xD0E06380aF1927c5d929625406d7E9896a80C09c
```

This is the canonical user-facing ERC-20 token address.

---

## Participation Layer

### ATMSParticipationVault

```text
0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4
```

---

## Governance Action Registry

### TokenActionRecorder

```text
0xAA7152784479Ed53147A12514602968327c9965E
```

---

# Proxy Relationships

## Governance Execution Path

```text
Safe
  ↓
Timelock Proxy
  ↓
SecureToken Proxy
```

## Participation Coordination Path

```text
Users
  ↓
ATMSParticipationVault
```

---

# Timelock Parameters

The deployed Timelock contract enforces delayed governance execution.

| Parameter | Value |
|---|---|
| Minimum Delay Floor | 172800 seconds (48h) |
| Grace Period Floor | 5184000 seconds (60d) |
| Guardian | Configurable |
| Governance Owner | Safe Multisig |

Important behavior:

- operations require scheduling
- operations cannot execute early
- predecessor operations are enforced
- operations may be cancelled
- reschedule can only delay further
- timelock upgrades require self-execution

---

# Initial Governance State

Expected production relationships:

| Property | Expected Value |
|---|---|
| SecureToken owner() | Timelock Proxy |
| SecureToken timelock() | Timelock Proxy |
| Timelock owner() | ATAMO Custodian Safe |
| paused() | false |

---

# SecureToken Properties

## SecureToken.sol

Key properties:

- capped supply
- timelock-only minting
- timelock-only pause control
- explicit upgrade approval flow
- UUPS upgradeability

Maximum supply:

```text
200,000,000 ATMS
```

Mint entry point:

```text
mintByTimelock(address,uint256)
```

---

# Participation Layer Summary

## ATMSParticipationVault.sol

The vault provides:

- staking
- staking lots
- mature-stake participation rights
- weighted proposal support
- proposal tracking
- penalty-funded rewards
- execution-link coordination

The vault does not directly execute privileged token governance actions.

---

# Governance Action Registry Summary

## TokenActionRecorder.sol

The recorder stores governance execution metadata and timelock execution
parameters.

Supported proposal types include:

- mint
- pause
- unpause
- request upgrade
- approve upgrade

The recorder does not directly execute governance operations.

---

# Upgrade Governance Model

SecureToken upgrades follow:

```text
Safe approval
        ↓
Timelock scheduling
        ↓
Mandatory delay
        ↓
requestUpgrade(commitHash)
        ↓
approveUpgrade(...)
        ↓
upgradeTo(...)
```

Important protections include:

- explicit upgrade approval
- implementation validation
- commit-hash verification
- nonce enforcement
- timelock-only authorization

Timelock upgrades require successful timelock self-execution.

---

# Build and Metadata Verification

Independent verifiers should confirm:

- Solidity version matches repository
- optimizer settings match repository
- deployed bytecode matches compiled artifacts
- verified source code exists
- dependency versions are pinned

Recommended commands:

```bash
npm ci
npx hardhat clean
npx hardhat compile
```

---

# Storage Layout Safety

Upgradeable contracts must preserve storage compatibility.

Rules:

- never reorder variables
- never remove variables
- never change variable types
- append-only extension
- preserve storage gaps

Validation commands:

```bash
npm run validate:token
npm run validate:timelock
```

---

# Recommended Verification Procedure

## Step 1 — Verify SecureToken

Search:

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

Open:

```text
Contract → Read as Proxy
```

Expected:

| Function | Expected |
|---|---|
| name() | ATAMO |
| symbol() | ATMS |
| decimals() | 18 |
| owner() | Timelock Proxy |
| timelock() | Timelock Proxy |

---

## Step 2 — Verify Timelock

Search:

```text
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
```

Expected:

| Function | Expected |
|---|---|
| owner() | Safe Multisig |
| minDelay() | 172800 |
| gracePeriod() | 5184000 |

---

## Step 3 — Verify Governance Ownership

Confirm:

```text
Safe → Timelock → SecureToken
```

This demonstrates:

- no direct deployer control
- delayed governance execution
- multisig-controlled privileged operations

---

# Release Verification

Official ATAMO release artifacts are signed using the ATAMO release PGP
key and anchored to a signed Git release tag.

Release artifacts for v1.0.0 are stored under:

```text
releases/v1.0.0/
```

Official release integrity files:

```text
deployment-manifest.mainnet.json
deployment-records-full.mainnet.json
ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt

SHA256SUMS
SHA256SUMS.asc

ATAMO_RELEASE_PGP_PUBLIC_KEY.asc
```

The signed checksum manifest (`SHA256SUMS.asc`) cryptographically defines
the official release artifact set.

---

## Verify Signed Git Tag

Verify the canonical release tag:

```bash
git tag -v v1.0.0
```

Expected result:

```text
gpg: Good signature from ...
```

---

## Verify Signed Checksum Manifest

Verify the detached signature for the checksum manifest:

```bash
gpg --verify releases/v1.0.0/SHA256SUMS.asc releases/v1.0.0/SHA256SUMS
```

Expected result:

```text
gpg: Good signature from ...
```

---

## Verify Release Artifact Checksums

Verify release artifact integrity:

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

## Verify Release Signing Fingerprint

Official ATAMO release signing fingerprint:

```text
7FF6 8D4A 2A54 F8CC 8641 E880 A4C7 575F 79C4 E1AC
```

Compact fingerprint:

```text
7FF68D4A2A54F8CC8641E880A4C7575F79C4E1AC
```

Verifiers should confirm the imported release key matches the official
fingerprint before trusting signatures.

---

## Release Authenticity Model

The canonical ATAMO release is defined by:

```text
Signed Git tag
        +
Signed SHA256 checksum manifest
        +
Published deployment manifests
        +
Verified Ethereum Mainnet contracts
```

Together these provide:

- release authenticity
- artifact integrity
- deployment authenticity
- independently reproducible verification
- publicly auditable governance deployment records
---

# Deterministic Build Goal

The repository is designed so independent parties can:

1. clone the repository
2. install pinned dependencies
3. compile contracts locally
4. compare compiled bytecode against deployed bytecode

Successful verification increases confidence that deployed contracts
match published source code.

---

# Related Documentation

Additional documentation:

```text
docs/ARCHITECTURE.md
docs/BUILD.md
docs/VERIFYING.md
docs/RELEASE_SIGNING.md
docs/REPRODUCIBLE_BUILD.md
docs/UPGRADE_POLICY.md
docs/MONITORING.md
docs/CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md
```
