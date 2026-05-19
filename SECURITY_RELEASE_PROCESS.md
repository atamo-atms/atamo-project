# ATAMO Security Release Process

This repository contains the ATAMO release integrity workflow,
deployment verification records, cryptographic release signing process,
and reproducible release verification documentation.

The objective is to allow any third party to independently verify:

- release authenticity
- release integrity
- deployment authenticity
- deployed contract ownership
- governance topology
- bytecode authenticity
- relationship between repository source code and deployed Ethereum Mainnet contracts

The release process follows practices commonly used in
security-sensitive open-source infrastructure, cryptographic software,
and blockchain protocol releases.

---

# Included Documentation

## `docs/REPRODUCIBLE_BUILD.md`

Guide for deterministic compilation and reproducible bytecode verification.

## `docs/VERIFYING.md`

Public verification guide for validating release signatures,
checksums, deployment manifests, and deployed contract authenticity.

## `docs/UPGRADE_POLICY.md`

Documentation for governance-controlled upgrade procedures and
Timelock-enforced upgrade authorization.

## `docs/DEPLOYMENT.md`

Canonical deployment documentation and Ethereum Mainnet deployment references.

## `SECURITY_AUDIT_CHECKS.md`

Checklist for independently verifying release integrity,
deployment authenticity, and governance ownership.

---

# Release Signing Identity

Official ATAMO releases are signed using the following release identity:

```text
Name: ATAMO Security
Email: security@atamo-atms.org
Comment: Main Release Signing Authority
```

## Official Fingerprint

```text
7FF6 8D4A 2A54 F8CC 8641 E880 A4C7 575F 79C4 E1AC
```

Compact fingerprint:

```text
7FF68D4A2A54F8CC8641E880A4C7575F79C4E1AC
```

The release signing public key is published in:

```text
releases/v1.0.0/ATAMO_RELEASE_PGP_PUBLIC_KEY.asc
```

---

# Official Ethereum Mainnet Deployment

The following contracts define the canonical ATAMO Ethereum Mainnet deployment.

---

## Governance Root

### ATAMO Custodian Safe

```text
0xe3b72bdb899364ce86949746D31CCba5f384b949
```

Safe interface:

```text
https://app.safe.global/home?safe=eth:0xe3b72bdb899364ce86949746D31CCba5f384b949
```

The Safe is the root governance authority of the protocol.

---

## Timelock

### Timelock Proxy

```text
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
```

The Timelock proxy enforces governance delays and controls privileged
protocol execution.

### Timelock Implementation

```text
0xb0d8dc6a08Cb4F93a795c53867ac990C8ce4B0E0
```

---

## Token Layer

### SecureToken Proxy (ATMS)

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

This is the canonical user-facing ERC-20 token contract.

Users, exchanges, wallets, custodians, analytics providers,
explorers, and integrations MUST use the proxy address.

### SecureToken Implementation

```text
0xD0E06380aF1927c5d929625406d7E9896a80C09c
```

Implementation contracts are not user-facing integration addresses.

---

## Participation Layer

### ATMSParticipationVault

```text
0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4
```

The Participation Vault manages:

- staking
- staking lots
- proposal registry
- proposal support
- participation rights
- penalty-funded rewards
- governance execution linking

The vault does not directly execute privileged governance actions.

---

## Governance Action Registry

### TokenActionRecorder

```text
0xAA7152784479Ed53147A12514602968327c9965E
```

The TokenActionRecorder stores governance proposal metadata and
Timelock execution parameters for Safe-approved governance actions.

---

# Governance Security Model

The deployed governance chain is:

```text
Safe Multisig
        ↓
Timelock Proxy
        ↓
SecureToken Proxy
        ↓
SecureToken Implementation
```

Privileged governance actions require:

- Safe multisignature approval
- Timelock scheduling
- enforced governance delay
- public on-chain visibility before execution

The SecureToken upgrade process additionally requires:

- upgrade request commit
- delayed approval flow
- implementation-specific authorization
- upgrade consumption validation

---

# Security Configuration

## Timelock Delay

```text
172800 seconds (48 hours)
```

## Timelock Grace Period

```text
5184000 seconds (60 days)
```

## Maximum Token Supply

```text
200,000,000 ATMS
```

## Ownership Renouncement

```text
SecureToken ownership renouncement: disabled
Timelock ownership renouncement: disabled
```

---

# Release Artifacts

Official release artifacts are stored under:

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

ATAMO_RELEASE_PGP_PUBLIC_KEY.asc
```

Artifact descriptions:

```text
deployment-manifest.mainnet.json
  Canonical deployment manifest and governance topology.

deployment-records-full.mainnet.json
  Extended deployment metadata, verification state,
  ownership chain, and security configuration.

ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt
  Human-readable deployment authenticity and release statement.

SHA256SUMS
  SHA256 hashes for release artifacts.

SHA256SUMS.asc
  ASCII-armored detached GPG signature for SHA256SUMS.

ATAMO_RELEASE_PGP_PUBLIC_KEY.asc
  Public key used for release verification.
```

---

# Release Verification

Anyone can independently verify an ATAMO release by:

1. Verifying the signed Git tag
2. Verifying the GPG-signed checksum manifest
3. Verifying SHA256 artifact hashes
4. Reproducing deterministic builds
5. Comparing compiled bytecode with deployed bytecode
6. Verifying Ethereum Mainnet deployment addresses
7. Verifying governance ownership topology

---

# Verification Commands

Verify the signed Git release tag:

```bash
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

Expected verification output:

```text
gpg: Good signature from ...

releases/v1.0.0/deployment-manifest.mainnet.json: OK
releases/v1.0.0/deployment-records-full.mainnet.json: OK
releases/v1.0.0/ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt: OK
```

---

# Reproducible Builds

ATAMO uses deterministic compilation with locked dependencies.

Typical verification flow:

```bash
npm ci
npx hardhat compile
```

Compiled bytecode may be compared against deployed Ethereum Mainnet
runtime bytecode visible on Etherscan.

Deterministic build documentation:

```text
docs/REPRODUCIBLE_BUILD.md
```

---

# Deployment Metadata

Deployment metadata may include:

- deployment transaction hashes
- deployment block numbers
- runtime bytecode hashes
- constructor arguments
- initializer parameters
- proxy configuration
- implementation addresses
- governance ownership mappings
- release integrity metadata

Deployment metadata is published through signed release artifacts.

---

# Repository Trust Boundary

Only deployed contracts and signed release artifacts define the canonical
ATAMO protocol release state.

Development tooling, auxiliary scripts, monitoring infrastructure,
local deployment files, and experimental configurations are not part
of the protocol trust boundary.

---

# Purpose

This release process exists to ensure that:

- official deployments are unambiguous
- releases cannot be silently modified
- deployments remain independently auditable
- release artifacts remain cryptographically verifiable
- governance ownership remains publicly verifiable
- source code and deployed contracts remain independently comparable

---

# Disclaimer

ATAMO is open-source software deployed on a public blockchain.

Users are responsible for independently verifying:

- contract addresses
- release signatures
- release tags
- deployment manifests
- checksums
- deployment records
- source code authenticity

before relying on the protocol.