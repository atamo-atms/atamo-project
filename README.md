# ATAMO (ATMS)

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Solidity](https://img.shields.io/badge/solidity-0.8.22-blue)
![Network](https://img.shields.io/badge/network-Ethereum%20Mainnet-black)
![Standard](https://img.shields.io/badge/token-ERC--20-green)

![Governance](https://img.shields.io/badge/governance-multisig%202%2F3-orange)
![Timelock](https://img.shields.io/badge/timelock-48h-orange)
![Upgradeability](https://img.shields.io/badge/proxy-UUPS-yellow)
![Build](https://img.shields.io/badge/build-reproducible-brightgreen)
![Deterministic](https://img.shields.io/badge/build-deterministic-brightgreen)
![Releases](https://img.shields.io/badge/releases-PGP%20signed-brightgreen)

![Security](https://img.shields.io/badge/security-multisig%20%2B%20timelock-orange)
![Docs](https://img.shields.io/badge/docs-available-brightgreen)
![Status](https://img.shields.io/badge/status-mainnet%20ready-success)
![CI](https://github.com/atamo-atms/atamo-project/actions/workflows/ci.yml/badge.svg?branch=main)
![PGP](https://img.shields.io/badge/PGP-release%20signed-brightgreen)



**A time-delayed, multisig-controlled ERC-20 token with auditable governance, release signing, and upgrade safety.**

------------------------------------------------------------------------

## Table of Contents

Quick Links
Overview
Trust Model
Security Guarantees
Threat Model Summary
What Users Can Do
Key Properties
System Architecture
Protocol Contract Scope
Security Signals
Protocol Invariants
Official Mainnet Addresses
Signed Contract Registry
Quick Verification (30 seconds)
Signed Release Manifest
Deterministic Build Proof
Upgrade Safety
Public Verification (No Trust Required)
Audit Status
Documentation
Transparency & Monitoring
Responsible Disclosure
Security Key
Official Links
Repository Structure
Disclaimer

------------------------------------------------------------------------

## Quick Links

| Resource | Link |
|--------|------|
| 🌐 Official Website | https://www.atamo-atms.org |
| 📜 Contracts Page | https://www.atamo-atms.org/contracts.html |
| 🔍 Verification Guide | https://www.atamo-atms.org/verify.html |
| 📦 GitHub Repository | https://github.com/atamo-atms/atamo-project |
| 📖 Documentation Index | https://github.com/atamo-atms/atamo-project/blob/main/docs/INDEX.md |
| 🛡 Security Policy | https://github.com/atamo-atms/atamo-project/blob/main/SECURITY.md |
| 🧪 Test Suite | https://github.com/atamo-atms/atamo-project/blob/main/TESTING.md |
| 🔐 Release Verification | https://github.com/atamo-atms/atamo-project/blob/main/docs/RELEASE_SIGNING.md |
| 📄 Deployment Record | https://github.com/atamo-atms/atamo-project/blob/main/docs/DEPLOYMENT.md |

------------------------------------------------------------------------

## Overview

ATAMO is an Ethereum mainnet token designed around one core rule:

**No single person should ever have the power to control the token.**

All administrative actions — minting, pausing, upgrades, and parameter
changes — require:

1. **2-of-3 multisig approval (Safe)**
2. **An enforced on-chain delay (Deliberation Period Timelock)**
3. **Public visibility before execution**

This makes ATAMO closer to governed infrastructure than a traditional
admin-key token.

------------------------------------------------------------------------

## Trust Model

ATAMO minimizes trust assumptions through enforced on-chain governance.

Users interacting with the token rely only on the following guarantees:

- The **Ethereum blockchain** executes the contracts deterministically.
- The **Timelock contract** enforces the mandatory governance delay.
- The **ATAMO Custodian Safe multisig** requires 2-of-3 signer approval for privileged actions.

No single actor can unilaterally:

- mint tokens
- pause transfers
- upgrade the contract
- change governance parameters

All administrative actions must pass through the enforced governance pipeline:

Safe Multisig → Timelock → Token Proxy → Implementation

This design ensures that governance actions are publicly visible onchain before execution.

------------------------------------------------------------------------

## Security Guarantees

ATAMO is designed to prevent unilateral control over the token.

The protocol enforces the following guarantees:

- **No private admin key** controls the token.
- **All privileged actions require 2-of-3 multisig approval.**
- **Every administrative action is delayed by a mandatory on-chain timelock.**
- **Governance actions are publicly visible before execution.**
- **Upgrades require the same multisig + timelock process.**
- **The deployer has no special privileges after initialization.**

These guarantees are enforced by the smart contract architecture itself and can be independently verified onchain.

------------------------------------------------------------------------

## Threat Model Summary

| Threat | Mitigation |
|------|-------------|
| Admin key compromise | No single admin key exists. Privileged actions require **2‑of‑3 multisig approval** |
| Rug pull via instant mint | Minting occurs only through the **timelock governance path** |
| Silent contract upgrade | Upgrades require **multisig approval + timelock delay** |
| Hidden governance changes | All governance emits **on‑chain events visible before execution** |
| Immediate malicious actions | **Minimum 2‑day delay** before execution |
| Single signer compromise | Multisig threshold prevents unilateral control |
| Undetected governance activity | Operations visible through **timelock events and Safe queue** |


For a full analysis see: [`docs/THREAT_MODEL.md`](docs/THREAT_MODEL.md)

------------------------------------------------------------------------

## What Users Can Do

ATAMO behaves as a standard ERC-20 token and is fully compatible with wallets, exchanges, and smart contracts supporting the ERC-20 interface.

Users can:

- Hold ATAMO in any Ethereum wallet
- Transfer ATAMO between addresses
- Interact with smart contracts that accept ERC-20 tokens
- Verify governance actions publicly onchain

ATAMO does **not** grant ownership, equity, dividends, or legal claims.

------------------------------------------------------------------------

## Key Properties

| Property | Value |
|--------|------|
| Token Name | ATAMO |
| Symbol | ATMS |
| Network | Ethereum Mainnet |
| Standard | ERC-20 |
| Decimals | 18 |
| Smallest Unit | STILL |
| Max Mintable Supply | 200,000,000 ATAMO |
| Upgradeability | UUPS Proxy |
| Admin Control | Multisig + Timelock |
| Guardian | Disabled |

------------------------------------------------------------------------

## System Architecture

The ATAMO protocol uses a layered governance architecture designed to
eliminate unilateral administrative control.

Three diagrams illustrate the system from different perspectives:

| Diagram | Purpose |
|-------|---------|
| **Governance Architecture** | Shows the control chain of the protocol |
| **Upgrade Governance Flow** | Explains how governance actions are scheduled and executed |
| **Authority Boundaries** | Illustrates the separation between users, governance, and token logic |

Together these diagrams provide a complete view of how the ATAMO protocol
enforces secure governance on Ethereum.

------------------------------------------------------------------------

### Governance Architecture

<p align="center">
  <img src="docs/architecture-diagram.svg" alt="ATAMO Governance Architecture" width="700">
</p>

The governance control chain of the ATAMO protocol is:


Safe Multisig → Timelock Proxy → Token Proxy → Token Implementation


**ATAMO Custodian Safe**
- 2-of-3 multisig governance authority
- approves protocol actions

**Timelock**
- enforces a mandatory **48-hour deliberation period**
- ensures governance actions are visible before execution

**Token Proxy**
- user-facing ERC-20 contract

**Token Implementation**
- upgradeable logic controlled through governance

------------------------------------------------------------------------

### Upgrade Governance Flow

<p align="center">
  <img src="docs/upgrade-flow-diagram.svg" alt="ATAMO Upgrade Governance Flow" width="700">
</p>

All protocol upgrades follow a transparent multi-step process:

1. **Safe Multisig Approval**  
   Governance proposal approved by the multisig signers.

2. **Timelock Scheduling**  
   The approved operation is queued in the timelock contract.

3. **Mandatory Delay**  
   A minimum **48-hour delay** allows public review.

4. **Execution**  
   The timelock executes the scheduled operation, such as:


upgradeTo(...)
upgradeToAndCall(...)


This mechanism prevents immediate or hidden contract upgrades.

------------------------------------------------------------------------

### Authority Boundaries

<p align="center">
  <img src="docs/authority-boundaries-diagram.svg" alt="ATAMO Authority Boundaries" width="750">
</p>

The protocol separates authority into distinct layers:

| Layer | Responsibility |
|------|----------------|
| **Users** | Interact with the token through wallets and applications |
| **Governance Control** | Multisig signers approve governance actions |
| **Governance Enforcement** | Timelock enforces execution delays |
| **Token Logic** | Upgradeable ERC-20 contract implementation |

This separation ensures that no single actor can directly control token
supply, upgrades, or protocol configuration.

------------------------------------------------------------------------

## Protocol Contract Scope

The ATAMO protocol consists of the following core contracts:

| Contract | Purpose |
|--------|---------|
| `SecureToken.sol` | ERC-20 token implementation with governance hooks |
| `Timelock.sol` | Deliberation period enforcement contract |
| `SecureTokenGovernance.sol` | Governance interaction helper |

The production system is deployed using the following proxy architecture:

Safe Multisig → Timelock Proxy → Token Proxy → Implementation

Only these contracts define the ATAMO protocol behavior.

Auxiliary scripts, deployment tools, and monitoring utilities are not part of the protocol logic.

------------------------------------------------------------------------


## Security Signals

| Property | Value |
|--------|------|
| Governance Control | 2-of-3 Multisig (Safe) |
| Execution Delay | Timelock (minimum 2 days) |
| Upgrade Mechanism | UUPS Proxy |
| Direct Admin Key | None |
| Guardian Privileges | Disabled |
| CI Verification | Automated compile & test on every commit |
| Reproducible Builds | Documented |
| Release Integrity | PGP signed releases |

These signals summarize the key security properties of the ATAMO protocol and allow external reviewers to quickly understand the governance and upgrade protections enforced by the system.

------------------------------------------------------------------------

## Protocol Invariants

The ATAMO protocol enforces several invariants that must always remain true.

- The **token contract owner must always be the timelock**.
- The **timelock owner must always be the ATAMO Custodian Safe multisig**.
- **Minting can only occur through the timelock governance path**.
- **Total supply must never exceed the defined maximum supply cap**.
- **Upgrades must follow the multisig approval → timelock delay → execution process**.

These invariants define the core safety guarantees of the protocol and are verified through the test suite and governance architecture.

For the complete invariant specification see:  
[`docs/PROTOCOL_INVARIANTS.md`](docs/PROTOCOL_INVARIANTS.md)

------------------------------------------------------------------------

## Official Mainnet Addresses

| Component | Address | Explorer |
|----------|---------|---------|
| ATAMO Custodian Safe | `0xe3b72bdb899364ce86949746D31CCba5f384b949` | https://etherscan.io/address/0xe3b72bdb899364ce86949746D31CCba5f384b949 |
| Timelock Proxy | `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e` | https://etherscan.io/address/0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e |
| Token Proxy (ATAMO) | `0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82` | https://etherscan.io/address/0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82 |
| Token Implementation | `0x8d7896bf6326cf1A17496136D13a3C8C916d07f9` | https://etherscan.io/address/0x8d7896bf6326cf1A17496136D13a3C8C916d07f9 |
| Governance Helper | `0x90a8215E7c9a7993927C7e9f1De48808548ac491` | https://etherscan.io/address/0x90a8215E7c9a7993927C7e9f1De48808548ac491 |

> The official ATAMO token on Ethereum mainnet is the **proxy contract** at  
> `0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`.

Always verify the token proxy address on Etherscan before interacting with ATAMO.
Never rely on token addresses shared on social media or unofficial websites.

------------------------------------------------------------------------

## Signed Contract Registry

The official ATAMO contract addresses are also published in a signed
machine-readable registry.

Files:

- `contracts.json` – canonical list of deployed contract addresses
- `contracts.json.sha256` – SHA-256 checksum of the registry
- `contracts.json.sha256.asc` – PGP signature of the checksum

This allows anyone to verify the contract registry independently of GitHub.

------------------------------------------------------------------------

## Quick Verification (30 seconds)

### Method 1 — One-line verification

Advanced users can verify the signed contract registry with a single command:

```bash
wget -q https://raw.githubusercontent.com/atamo-atms/atamo-project/main/contracts.json && \
wget -q https://raw.githubusercontent.com/atamo-atms/atamo-project/main/contracts.json.sha256 && \
wget -q https://raw.githubusercontent.com/atamo-atms/atamo-project/main/contracts.json.sha256.asc && \
gpg --verify contracts.json.sha256.asc contracts.json.sha256 && \
sha256sum -c contracts.json.sha256
```

Expected result:

```
Good signature
contracts.json: OK
```

---

### Method 2 — Step-by-step verification

Download the files:

```bash
wget https://raw.githubusercontent.com/atamo-atms/atamo-project/main/contracts.json
wget https://raw.githubusercontent.com/atamo-atms/atamo-project/main/contracts.json.sha256
wget https://raw.githubusercontent.com/atamo-atms/atamo-project/main/contracts.json.sha256.asc
```

Verify the signature and checksum:

```bash
gpg --verify contracts.json.sha256.asc contracts.json.sha256
sha256sum -c contracts.json.sha256
```

Inspect the registry:

```bash
cat contracts.json
```

This file contains the authoritative list of ATAMO production contract addresses.

------------------------------------------------------------------------

## Signed Release Manifest

ATAMO publishes cryptographically signed release manifests that allow
anyone to verify the exact repository state associated with a deployment.

Release manifests are stored in the `releases/` directory.

Each manifest contains SHA-256 hashes of the security-critical files
that define the protocol and its deployment configuration.

Example release files:

```
releases/manifest-2026-03-12.txt
releases/manifest-2026-03-12.txt.sha256
releases/manifest-2026-03-12.txt.sha256.asc
```

### Verify the release manifest

```bash
gpg --verify releases/manifest-2026-03-12.txt.sha256.asc releases/manifest-2026-03-12.txt.sha256
sha256sum -c releases/manifest-2026-03-12.txt.sha256
```

Expected result:

```
Good signature
releases/manifest-2026-03-12.txt: OK
```

### Inspect the manifest

```bash
cat releases/manifest-2026-03-12.txt
```

This file lists the SHA-256 hashes of the critical repository files
used for the ATAMO mainnet deployment, allowing independent verification
of the protocol source code and configuration.

------------------------------------------------------------------------

## Deterministic Build Proof

### Reproducibility Guarantee

The ATAMO repository uses deterministic builds with locked dependencies.

Anyone compiling the repository from a clean environment using:

```bash
npm ci
npx hardhat compile
```

should obtain bytecode identical to the deployed contracts.

This allows independent verification that the deployed contracts match the source code published in this repository.


### Reproduce the build

From a clean environment:

```bash
git clone https://github.com/atamo-atms/atamo-project.git
cd atamo-project
npm ci
npx hardhat compile
```

### Compare deployed bytecode

Token proxy:
```
0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82
```

Token implementation:
```
0x8d7896bf6326cf1A17496136D13a3C8C916d07f9
```

Timelock proxy:
```
0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e
```

You can compare the compiled bytecode against the deployed bytecode
visible on Etherscan.

Detailed reproducible build instructions:

`docs/REPRODUCIBLE_BUILD.md`

------------------------------------------------------------------------

## Upgrade Safety

Production control chain:

<p align="center">
  <img src="docs/upgrade-flow-diagram.svg" alt="ATAMO Upgrade Governance Flow" width="700">
</p>

- **ATAMO Custodian Safe:** `0xe3b72bdb899364ce86949746D31CCba5f384b949`
- **Timelock proxy:** `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`
- **Token proxy:** `0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`

Validation commands:

```bash
npm run validate:token
npm run validate:timelock
```

Validation scripts:

- `scripts/validateUpgradeToken.js`
- `scripts/validateUpgradeTimelock.js`

See also: [`docs/UPGRADE_POLICY.md`](docs/UPGRADE_POLICY.md)

------------------------------------------------------------------------

## Public Verification (No Trust Required)

Anyone can verify the system from a clean computer.

### Step 1 — Verify the Token

Search on Etherscan:

`0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`

Open: **Contract → Read as Proxy**

Expected:

| Function | Result |
|---------|--------|
| name() | ATAMO |
| symbol() | ATMS |
| decimals() | 18 |
| owner() | 0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e |
| timelock() | 0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e |

### Step 2 — Verify Governance Control

Search:

`0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`

Open: **Contract → Read as Proxy**

| Function | Expected |
|---------|----------|
| owner() | `0xe3b72bdb899364ce86949746D31CCba5f384b949` |
| minDelay() | 172800 |
| gracePeriod() | 1209600 |
| guardian() | 0x0000000000000000000000000000000000000000 |

This proves:

- The token is not owned by a private wallet
- Multisig controls governance
- A mandatory delay exists before administrative actions

------------------------------------------------------------------------

## Audit Status

Currently unaudited.  
Independent audit recommended before large integrations.

------------------------------------------------------------------------

## Documentation

Full documentation is available in the project docs directory.

- **Quickstart:** [`docs/QUICKSTART.md`](docs/QUICKSTART.md)
- **Documentation Index:** [`docs/INDEX.md`](docs/INDEX.md)
- **Changelog / Releases:** [`CHANGELOG.md`](CHANGELOG.md)
- **Security Policy:** [`SECURITY.md`](SECURITY.md)
- **Security Release Process:** [`SECURITY_RELEASE_PROCESS.md`](SECURITY_RELEASE_PROCESS.md)

### Core Documentation

- **Deployment Record:** [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)
- **Public Verification Guide:** [`docs/VERIFYING.md`](docs/VERIFYING.md)
- **Architecture Overview:** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- **Technical Specification:** [`docs/SPEC.md`](docs/SPEC.md)
- **Whitepaper:** [`docs/WHITEPAPER.md`](docs/WHITEPAPER.md)

### Release Integrity & Trust Verification

- **Contract Authenticity Statement Guide:** [`docs/CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md`](docs/CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md)
- **PGP Key & Signing Workflow:** [`docs/PGP_KEY_AND_SIGNING_STEP_BY_STEP.md`](docs/PGP_KEY_AND_SIGNING_STEP_BY_STEP.md)
- **Release Signing Workflow:** [`docs/RELEASE_SIGNING.md`](docs/RELEASE_SIGNING.md)

### Security

- **Security Overview:** [`docs/SECURITY.md`](docs/SECURITY.md)
- **Security Architecture:** [`docs/SECURITY_ARCHITECTURE.md`](docs/SECURITY_ARCHITECTURE.md)
- **Security Model:** [`docs/SECURITY_MODEL.md`](docs/SECURITY_MODEL.md)
- **Threat Model:** [`docs/THREAT_MODEL.md`](docs/THREAT_MODEL.md)
- **Protocol Invariants:** [`docs/PROTOCOL_INVARIANTS.md`](docs/PROTOCOL_INVARIANTS.md)
- **Audit Preparation:** [`docs/AUDIT_PREPARATION.md`](docs/AUDIT_PREPARATION.md)
- **Risk Disclosures:** [`docs/RISK_DISCLOSURES.md`](docs/RISK_DISCLOSURES.md)
- **Signer Compromise Emergency Playbook:** [`docs/SIGNER-COMPROMISE-PLAYBOOK.md`](docs/SIGNER-COMPROMISE-PLAYBOOK.md)
- **Trust Verification Checklist:** [`docs/TRUST_VERIFICATION_CHECKLIST.md`](docs/TRUST_VERIFICATION_CHECKLIST.md)

------------------------------------------------------------------------

## Transparency & Monitoring

ATAMO governance actions are fully observable onchain.

Operators and users are encouraged to monitor:

- **Safe multisig transaction queue**
- **Timelock scheduled operations**
- **Token mint events**
- **Token upgrade requests**

Monitoring documentation:

- **Monitoring Guide:** [`docs/MONITORING.md`](docs/MONITORING.md)

Recommended monitoring targets:

- Timelock `CallScheduled`
- Timelock `CallExecuted`
- Timelock `Cancelled`
- Token `Transfer` (mint events from `0x0`)
- Token `Upgraded`

This transparency allows external observers to detect governance actions before execution.

### Governance & Operations

- **Governance Model:** [`docs/GOVERNANCE.md`](docs/GOVERNANCE.md)
- **Operational Procedures:** [`docs/OPERATIONS.md`](docs/OPERATIONS.md)
- **Signer Runbook:** [`docs/RUNBOOK.md`](docs/RUNBOOK.md)

### Protocol Design

- **Why Timelocks Matter:** [`docs/TIMELOCK.md`](docs/TIMELOCK.md)
- **Upgrade Policy:** [`docs/UPGRADE_POLICY.md`](docs/UPGRADE_POLICY.md)

### Integrations

- **Exchange Integration:** [`docs/EXCHANGE-INTEGRATION.md`](docs/EXCHANGE-INTEGRATION.md)

### Development

- **Build Guide:** [`docs/BUILD.md`](docs/BUILD.md)
- **Reproducible Builds:** [`docs/REPRODUCIBLE_BUILD.md`](docs/REPRODUCIBLE_BUILD.md)
- **Testing Guide:** [`TESTING.md`](TESTING.md)

------------------------------------------------------------------------

## Responsible Disclosure

Security researchers who discover a vulnerability are encouraged to
report it privately before public disclosure.

Please include:

- description of the issue
- steps to reproduce
- potential impact
- suggested mitigation (if known)

Reports can be submitted to:

**security@atamo-atms.org**

For full disclosure policy see:
[`SECURITY_CONTACT.md`](SECURITY_CONTACT.md)

Responsible disclosure allows issues to be fixed before they can be
exploited.

------------------------------------------------------------------------

## Security Key

ATAMO releases and manifests are signed using the ATAMO release PGP key.

**PGP Key Fingerprint**

```
05E5 39A2 05D1 33DE 4446  0BD6 3311 09D8 AFF8 B090
```

**Public Key**

The public key is included in this repository:

```
atamo-release-key-public.asc
```

It can also be downloaded directly:

https://raw.githubusercontent.com/atamo-atms/atamo-project/main/atamo-release-key-public.asc

### Import the key

```bash
gpg --import atamo-release-key-public.asc
```

### Verify the fingerprint

```bash
gpg --fingerprint
```

Ensure the fingerprint matches the value listed above before trusting any
signed release artifacts.

This key is used to sign:

- release manifests
- contract registries
- deployment authenticity statements

------------------------------------------------------------------------

## Official Links

- **Website:** `www.atamo-atms.org`
- **Security contact:** `security@atamo-atms.org`

------------------------------------------------------------------------

## Repository Structure

    contracts/
      Timelock.sol
      SecureToken.sol
      SecureTokenGovernance.sol
      test/
        DummyTarget.sol

    releases/
      manifest-2026-03-12.txt
      manifest-2026-03-12.txt.sha256
      manifest-2026-03-12.txt.sha256.asc

    scripts/
      deployGovernance.js
      deployToken.js
      sign-release-example.sh
      validateUpgradeToken.js
      deployTimelock.js
      monitorTimelock.js
      validateUpgradeTimelock.js
      verify-release-example.sh

    docs/
      (see INDEX.md)

    templates/
      ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-03-09.txt
      deployment-manifest.json
      deployment-records-full.json
      release-checksums.sha256.example

    test/
      governance.test.js
      timelock.permissions.test.js
      token.permissions.test.js
      timelock.advanced.test.js
      timelock.test.js
      token.test.js
      timelock.flow.test.js
      token.cap.test.js
      token.upgrade.test.js


------------------------------------------------------------------------

## Disclaimer

ATAMO is open-source software deployed on a public blockchain.

No guarantees are provided regarding value, liquidity, market
acceptance, or future development.  
Users interact with the contracts at their own risk.

Always verify contract addresses and source code on Etherscan before
interacting.
