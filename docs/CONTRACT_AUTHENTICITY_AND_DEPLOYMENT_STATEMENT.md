# CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md

Statement Date: 2026-05-16  
Network: Ethereum Mainnet  
Release Version: v1.0.0

# Contract Authenticity, Deployment Manifest, and Signed Deployment Statement for ATAMO

This document defines the official ATAMO Ethereum Mainnet deployment
records and the canonical production contract addresses.

It is intended to help users, exchanges, integrators, auditors, and
security researchers independently verify:

- official deployed contracts
- governance ownership
- proxy architecture
- deployment authenticity
- release integrity
- deterministic build reproducibility
- release-signing authenticity

---

# Official Public Wording

> **The official ATAMO token on Ethereum Mainnet is the SecureToken proxy at `0x38604c42c16e29BbFbc5479668453f18cB6cf335`.**
>
> **Users, exchanges, wallets, and integrators should interact only with the proxy contract.**
>
> **Implementation contracts are not user-facing token contracts.**

---

# Canonical Release References

Canonical release references for ATAMO v1.0.0:

| Item | Value |
|---|---|
| Release Version | v1.0.0 |
| Git Tag | `v1.0.0` |
| Canonical Release Commit | `385b801c6a37d02f4faee62ce1b4fa79dce3e2d6` |
| Ethereum Network | Ethereum Mainnet |
| Chain ID | 1 |

The signed Git tag and signed checksum manifest together define the
canonical ATAMO v1.0.0 release.

---

# Official Mainnet Deployment Summary

## Governance Root

### ATAMO Custodian Safe (2-of-3)

Safe Address:

```text
0xe3b72bdb899364ce86949746D31CCba5f384b949
```

Safe Interface:

```text
https://app.safe.global/home?safe=eth:0xe3b72bdb899364ce86949746D31CCba5f384b949
```

The Safe is the root governance authority of the protocol.

Properties:

- multisignature governance
- threshold-controlled authorization
- delayed governance execution through timelock
- no direct unilateral token mint authority

---

# Timelock Governance Layer

### Timelock Proxy

```text
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
```

### Timelock Implementation

```text
0xb0d8dc6a08Cb4F93a795c53867ac990C8ce4B0E0
```

The Timelock proxy is the owner of the SecureToken proxy and enforces
mandatory governance delays before privileged execution.

Governance execution path:

```text
Safe → Timelock → SecureToken
```

Important enforced properties:

- mandatory execution delay
- predecessor enforcement
- delayed rescheduling only
- cancellation support
- timelock self-governed upgrades
- public visibility of pending governance actions

Timelock configuration:

| Parameter | Value |
|---|---|
| Minimum Delay | 172800 seconds (48 hours) |
| Grace Period | 5184000 seconds (60 days) |
| Governance Owner | Safe multisig |
| Guardian | Safe multisig |

---

# SecureToken (ATMS)

### SecureToken Proxy (Canonical User-Facing Token)

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

### SecureToken Implementation

```text
0xD0E06380aF1927c5d929625406d7E9896a80C09c
```

This is the official ATAMO ERC-20 token deployment on Ethereum Mainnet.

Users, exchanges, wallets, explorers, analytics providers, and
integrators should use the proxy address.

Important properties:

| Property | Value |
|---|---|
| Token Name | ATAMO |
| Token Symbol | ATMS |
| Decimals | 18 |
| Maximum Supply | 200,000,000 ATMS |
| Upgradeability | UUPS |
| Owner | Timelock Proxy |
| Mint Authority | Timelock only |
| Pause Authority | Timelock only |

Security properties:

- supply cap enforced on-chain
- ownership renouncement disabled
- timelock-controlled upgrades
- explicit upgrade approval flow
- implementation authorization matching

---

# Participation and Governance Coordination Layer

### ATMSParticipationVault

```text
0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4
```

The vault provides:

- staking
- participation rights
- weighted governance support
- proposal tracking
- penalty-funded rewards
- execution-link coordination
- governance signaling

The vault does not directly execute privileged token governance actions.

Important properties:

| Property | Value |
|---|---|
| Minimum Participation Stake | 50,000 ATMS |
| Support Threshold | 100,000 ATMS |
| Cooldown Period | 30 days |
| Reward Eligibility Age | 30 days |
| Maximum Active Lots | 5 |

---

# Governance Action Registry

### TokenActionRecorder

```text
0xAA7152784479Ed53147A12514602968327c9965E
```

The TokenActionRecorder stores governance execution metadata and
timelock execution parameters.

Supported governance proposal types include:

- mint
- pause
- unpause
- request upgrade
- approve upgrade

The recorder does not execute privileged governance operations itself.

---

# Governance Architecture

Production governance chain:

```text
ATAMO Custodian Safe
        ↓
TokenActionRecorder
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

The vault records participation and proposal support but does not bypass
governance execution controls.

---

# Deployment Verification Guidance

Independent verifiers should confirm:

| Verification Target | Expected Result |
|---|---|
| SecureToken owner | Timelock proxy |
| Timelock owner | Safe multisig |
| Safe threshold | 2-of-3 |
| Token name | ATAMO |
| Token symbol | ATMS |
| Token decimals | 18 |
| Timelock min delay | 172800 |
| Timelock grace period | 5184000 |

Recommended verification sources:

- Etherscan
- Safe transaction history
- verified contract source code
- signed Git tags
- signed checksum manifests
- deployment manifests

---

# Official Release Signing

ATAMO release artifacts and deployment manifests are signed using the
official ATAMO release signing key.

## Release Signing Identity

```text
Name: ATAMO Security
Email: security@atamo-atms.org
Comment: Main Release Signing Authority
```

## PGP Fingerprint

Spaced fingerprint:

```text
7FF6 8D4A 2A54 F8CC 8641 E880 A4C7 575F 79C4 E1AC
```

Compact fingerprint:

```text
7FF68D4A2A54F8CC8641E880A4C7575F79C4E1AC
```

## Public Key File

```text
ATAMO_RELEASE_PGP_PUBLIC_KEY.asc
```

---

# Official Release Artifacts

Official release artifacts for v1.0.0 are stored under:

```text
releases/v1.0.0/
```

Release integrity files include:

```text
deployment-manifest.mainnet.json
deployment-records-full.mainnet.json
ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt

SHA256SUMS
SHA256SUMS.asc
```

The signed checksum manifest cryptographically defines the release
artifact set.

---

# Release Verification Instructions

## Verify Signed Git Tag

```bash
git tag -v v1.0.0
```

---

## Verify Signed Checksum Manifest

```bash
gpg --verify releases/v1.0.0/SHA256SUMS.asc releases/v1.0.0/SHA256SUMS
```

Expected result:

```text
gpg: Good signature from ...
```

---

## Verify Release Artifact Checksums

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

# Verify Contract Addresses

Compare the addresses listed in this document with:

- Ethereum Mainnet deployment records
- verified Etherscan contracts
- signed deployment manifests
- Safe governance history
- published release artifacts

---

# Deterministic Build Verification

The ATAMO repository supports deterministic builds using pinned
dependencies and documented compiler settings.

Independent developers may:

1. clone the repository
2. verify the signed Git tag
3. install dependencies using `npm ci`
4. compile contracts locally
5. compare generated bytecode against deployed bytecode

Compile commands:

```bash
npm ci
npx hardhat clean
npx hardhat compile
```

---

# Reproducible Build Expectations

Expected configuration:

| Setting | Expected Value |
|---|---|
| Solidity Version | 0.8.22 |
| Optimizer | Enabled |
| Optimizer Runs | 200 |
| EVM Target | paris |
| Hardhat | 2.28.6 |

Independent verifiers should confirm:

- compiler settings match
- deployed bytecode matches
- dependency versions are pinned
- verified source code matches repository state
- runtime bytecode hashes match release records

---

# Scope Clarification

The following deployed contracts are considered part of the core ATAMO
protocol trust surface:

```text
SecureToken.sol
Timelock.sol
ATMSParticipationVault.sol
TokenActionRecorder.sol
```

Auxiliary scripts, monitoring utilities, development tooling, and local
deployment helpers are not part of the protocol consensus surface.

---

# Security Notes

The ATAMO protocol is governed through delayed multisig-controlled
execution.

No single externally owned account directly controls:

- minting
- pausing
- upgrades
- governance scheduling

Governance actions require:

```text
Safe approval
        ↓
Timelock scheduling
        ↓
Mandatory delay
        ↓
Execution
```

Upgrade execution additionally requires:

```text
requestUpgrade(commitHash)
        ↓
Timelock delay
        ↓
approveUpgrade(...)
        ↓
Authorized UUPS execution
```

---

# Release Integrity Purpose

This deployment-authenticity framework exists to help ensure that:

- official ATAMO deployments are unambiguous
- release artifacts cannot be silently modified
- deployments remain independently verifiable
- bytecode can be reproduced independently
- governance ownership can be publicly verified
- release authenticity can be cryptographically verified

---

# Related Documentation

Additional documentation:

```text
docs/BUILD.md
docs/DEPLOYMENT.md
docs/VERIFYING.md
docs/ARCHITECTURE.md
docs/UPGRADE_POLICY.md
docs/THREAT_MODEL.md
SECURITY_RELEASE_PROCESS.md
```