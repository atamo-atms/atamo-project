# ATAMO (ATMS)
Security-first ERC-20 infrastructure with multisig governance, enforced timelock control, and verifiable releases.

ATAMO is a governance-controlled ERC-20 token on Ethereum designed to eliminate unilateral administrative control through multisig governance and enforced timelock delays.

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

**A time-delayed, multisig-controlled ERC-20 token with auditable governance, signed releases, and upgrade safety.**

------------------------------------------------------------------------

## Protocol Status

| Property | Value |
|---|---|
| Protocol | ATAMO (ATMS) |
| Network | Ethereum Mainnet |
| Token Standard | ERC-20 |
| Governance | Safe Multisig → Timelock |
| Upgradeability | UUPS Proxy |
| Timelock Delay | 48 hours |
| Max Mintable Supply | 200,000,000 ATAMO |
| Documentation | [`docs/INDEX.md`](docs/INDEX.md) |

------------------------------------------------------------------------

## Table of Contents

- [Quick Links](#quick-links)
- [Overview](#overview)
- [Security Summary](#security-summary)
- [Protocol Contract Scope](#protocol-contract-scope)
- [Trust Model](#trust-model)
- [Security Guarantees](#security-guarantees)
- [Threat Model Summary](#threat-model-summary)
- [What Users Can Do](#what-users-can-do)
- [Key Properties](#key-properties)
- [System Architecture](#system-architecture)
- [Security Signals](#security-signals)
- [Protocol Invariants](#protocol-invariants)
- [Official Mainnet Addresses](#official-mainnet-addresses)
- [Signed Contract Registry](#signed-contract-registry)
- [Quick Verification (30 seconds)](#quick-verification-30-seconds)
- [Signed Release Manifest](#signed-release-manifest)
- [Deterministic Build Proof](#deterministic-build-proof)
- [Upgrade Safety](#upgrade-safety)
- [Public Verification (No Trust Required)](#public-verification-no-trust-required)
- [Audit Status](#audit-status)
- [Documentation](#documentation)
- [Transparency & Monitoring](#transparency--monitoring)
- [Responsible Disclosure](#responsible-disclosure)
- [Security Key](#security-key)
- [Official Links](#official-links)
- [Repository Structure](#repository-structure)
- [Disclaimer](#disclaimer)

------------------------------------------------------------------------

## Quick Links

| Resource | Link |
|---|---|
| 🌐 Official Website | https://www.atamo-atms.org |
| 📜 Contracts Page | https://www.atamo-atms.org/contracts.html |
| 🔍 Verification Guide | https://www.atamo-atms.org/verify.html |
| 📦 GitHub Repository | https://github.com/atamo-atms/atamo-project |
| 📖 Documentation Index | [`docs/INDEX.md`](docs/INDEX.md) |
| 🛡 Security Policy | [`SECURITY.md`](SECURITY.md) |
| 🧪 Test Suite | [`TESTING.md`](TESTING.md) |
| 🔐 Release Verification | [`docs/RELEASE_SIGNING.md`](docs/RELEASE_SIGNING.md) |
| 📄 Deployment Record | [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) |

------------------------------------------------------------------------

## Overview

ATAMO is an Ethereum mainnet token designed around one core rule:

**No single person should ever have the power to control the token.**

All administrative actions — minting, pausing, upgrades, and parameter changes — require:

1. **2-of-3 multisig approval (Safe)**
2. **An enforced on-chain delay (Deliberation Period Timelock)**
3. **Public visibility before execution**

This makes ATAMO closer to governed infrastructure than a traditional admin-key token.

------------------------------------------------------------------------

## Security Summary

| Property | Design |
|--------|--------|
| Governance | 2-of-3 Safe Multisig |
| Execution Delay | Timelock (48 hours) |
| Upgrade Mechanism | UUPS Proxy |
| Direct Admin Key | None |
| Mint Authority | Timelock only |
| Supply Cap | 200,000,000 ATAMO |
| Upgrade Safety | Multisig → Timelock → Execution |
| Governance Visibility | All actions scheduled onchain |
| Release Integrity | PGP-signed releases |
| Build Reproducibility | Deterministic builds |

------------------------------------------------------------------------

## Protocol Contract Scope

The ATAMO protocol consists of the following core contracts:

| Contract | Purpose |
|--------|---------|
| SecureToken.sol | ERC-20 token implementation |
| Timelock.sol | Governance delay enforcement |
| SecureTokenGovernance.sol | Governance helper contract |

These contracts define the entire ATAMO protocol logic.

Auxiliary scripts, monitoring tools, and deployment utilities are not
part of the protocol trust surface.

------------------------------------------------------------------------

## Trust Model

ATAMO minimizes trust assumptions through enforced on-chain governance.

Users interacting with the token rely on the following guarantees:

- the **Ethereum blockchain** executes the contracts deterministically
- the **Timelock contract** enforces the mandatory governance delay
- the **ATAMO Custodian Safe multisig** requires 2-of-3 signer approval for privileged actions

No single actor can unilaterally:

- mint tokens
- pause transfers
- upgrade the contract
- change governance parameters

All administrative actions must pass through the enforced governance pipeline:

`Safe Multisig → Timelock Proxy → Token Proxy → Token Implementation`

This design ensures that governance actions are publicly visible onchain before execution.

------------------------------------------------------------------------

## Security Guarantees

ATAMO is designed to prevent unilateral control over the token.

The protocol enforces the following guarantees:

- **No private admin key** controls the token
- **All privileged actions require 2-of-3 multisig approval**
- **Every administrative action is delayed by a mandatory on-chain timelock**
- **Governance actions are publicly visible before execution**
- **Upgrades require the same multisig + timelock process**
- **The deployer has no special privileges after initialization**

These guarantees are enforced by the smart contract architecture itself and can be independently verified onchain.

------------------------------------------------------------------------

## Threat Model Summary

| Threat | Mitigation |
|---|---|
| Admin key compromise | No single admin key exists. Privileged actions require **2-of-3 multisig approval** |
| Rug pull via instant mint | Minting occurs only through the **timelock governance path** |
| Silent contract upgrade | Upgrades require **multisig approval + timelock delay** |
| Hidden governance changes | Governance actions are **publicly visible onchain before execution** |
| Immediate malicious actions | **Minimum 2-day delay** before execution |
| Single signer compromise | Multisig threshold prevents unilateral control |
| Undetected governance activity | Operations are visible through **timelock events and Safe activity** |

For a full analysis see [`docs/THREAT_MODEL.md`](docs/THREAT_MODEL.md).

------------------------------------------------------------------------

## What Users Can Do

ATAMO behaves as a standard ERC-20 token and is fully compatible with wallets, exchanges, and smart contracts supporting the ERC-20 interface.

Users can:

- hold ATAMO in any Ethereum wallet
- transfer ATAMO between addresses
- interact with smart contracts that accept ERC-20 tokens
- verify governance actions publicly onchain

ATAMO does **not** grant ownership, equity, dividends, or legal claims.

------------------------------------------------------------------------

## Key Properties

| Property | Value |
|---|---|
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

ATAMO uses a layered governance architecture designed to eliminate unilateral administrative control.

<p align="center">
  <img src="docs/architecture_diagram.svg" alt="ATAMO Governance Architecture">
</p>

Governance control chain:

`Safe Multisig → Timelock Proxy → Token Proxy → Token Implementation`

The Safe is the root governance authority. The timelock enforces a mandatory review delay before privileged actions execute. The token proxy is the user-facing ERC-20 contract, and the implementation contains the upgradeable token logic.

For the complete architecture explanation, authority-boundary diagram, and upgrade-flow diagram, see [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

------------------------------------------------------------------------

## Protocol Contract Scope

The ATAMO protocol consists of the following core contracts:

| Contract | Purpose |
|---|---|
| `contracts/SecureToken.sol` | ERC-20 token implementation with governance hooks |
| `contracts/Timelock.sol` | Deliberation-period enforcement contract |
| `contracts/SecureTokenGovernance.sol` | Governance proposal helper / registry |

The production system is deployed using the following proxy architecture:

`Safe Multisig → Timelock Proxy → Token Proxy → Token Implementation`

Only these contracts define the ATAMO protocol behavior.

Auxiliary scripts, deployment tools, and monitoring utilities are not part of the protocol logic.

------------------------------------------------------------------------

## Security Signals

| Property | Value |
|---|---|
| Governance Control | 2-of-3 Multisig (Safe) |
| Execution Delay | 48-hour Timelock |
| Upgrade Mechanism | UUPS Proxy |
| Direct Admin Key | None |
| Guardian Privileges | Disabled |
| CI Verification | Automated compile and test on every commit |
| Reproducible Builds | Documented |
| Release Integrity | PGP-signed releases |

These signals summarize the key security properties of the ATAMO protocol and allow external reviewers to quickly understand the governance and upgrade protections enforced by the system.

------------------------------------------------------------------------

## Protocol Invariants

The ATAMO protocol enforces several invariants that must always remain true:

- the **token contract owner must always be the timelock**
- the **timelock owner must always be the ATAMO Custodian Safe multisig**
- **minting can only occur through the timelock governance path**
- **total supply must never exceed the defined maximum supply cap**
- **upgrades must follow the multisig approval → timelock delay → execution process**

These invariants define the core safety guarantees of the protocol and are verified through the test suite and governance architecture.

For the complete invariant specification see [`docs/PROTOCOL_INVARIANTS.md`](docs/PROTOCOL_INVARIANTS.md).

------------------------------------------------------------------------

## Official Mainnet Addresses

| Component | Address | Explorer |
|---|---|---|
| ATAMO Custodian Safe | `0xe3b72bdb899364ce86949746D31CCba5f384b949` | https://etherscan.io/address/0xe3b72bdb899364ce86949746D31CCba5f384b949 |
| Timelock Proxy | `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e` | https://etherscan.io/address/0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e |
| Token Proxy (ATAMO) | `0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82` | https://etherscan.io/address/0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82 |
| Token Implementation | `0x8d7896bf6326cf1A17496136D13a3C8C916d07f9` | https://etherscan.io/address/0x8d7896bf6326cf1A17496136D13a3C8C916d07f9 |
| Governance Helper | `0x90a8215E7c9a7993927C7e9f1De48808548ac491` | https://etherscan.io/address/0x90a8215E7c9a7993927C7e9f1De48808548ac491 |

> The official ATAMO token on Ethereum mainnet is the **proxy contract** at `0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`.

Always verify the token proxy address on Etherscan before interacting with ATAMO. Never rely on token addresses shared on social media or unofficial websites.

------------------------------------------------------------------------

## Signed Contract Registry

The official ATAMO contract addresses are also published in a signed machine-readable registry.

Files:

- `contracts.json` — canonical list of deployed contract addresses
- `contracts.json.sha256` — SHA-256 checksum of the registry
- `contracts.json.sha256.asc` — PGP signature of the checksum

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

```text
Good signature
contracts.json: OK
```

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

ATAMO publishes cryptographically signed release manifests that allow anyone to verify the exact repository state associated with a deployment.

Release manifests are stored in the `releases/` directory.

Each manifest contains SHA-256 hashes of the security-critical files that define the protocol and its deployment configuration.

Example release files:

```text
releases/manifest-2026-03-14.txt
releases/manifest-2026-03-14.txt.sha256
releases/manifest-2026-03-14.txt.sha256.asc
```

### Verify the release manifest

```bash
gpg --verify releases/manifest-2026-03-14.txt.sha256.asc releases/manifest-2026-03-14.txt.sha256
sha256sum -c releases/manifest-2026-03-14.txt.sha256
```

Expected result:

```text
Good signature
releases/manifest-2026-03-14.txt: OK
```

### Inspect the manifest

```bash
cat releases/manifest-2026-03-14.txt
```

This file lists the SHA-256 hashes of the critical repository files used for the ATAMO mainnet deployment, allowing independent verification of the protocol source code and configuration.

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

```text
0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82
```

Token implementation:

```text
0x8d7896bf6326cf1A17496136D13a3C8C916d07f9
```

Timelock proxy:

```text
0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e
```

You can compare the compiled bytecode against the deployed bytecode visible on Etherscan.

Detailed reproducible build instructions: [`docs/REPRODUCIBLE_BUILD.md`](docs/REPRODUCIBLE_BUILD.md).

------------------------------------------------------------------------

## Upgrade Safety

<p align="center">
  <img src="docs/upgrade_flow_diagram.svg" alt="ATAMO Upgrade Governance Flow">
</p>

Production control chain:

- **ATAMO Custodian Safe:** `0xe3b72bdb899364ce86949746D31CCba5f384b949`
- **Timelock proxy:** `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`
- **Token proxy:** `0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`

Token upgrades follow a protected pipeline:

```text
requestUpgrade(commitHash)
        ↓
mandatory delay
        ↓
approveUpgrade(newImplementation, secret, nonce)
        ↓
upgradeTo(newImplementation)
or
upgradeToAndCall(newImplementation, data)
```

Validation commands:

```bash
npm run validate:token
npm run validate:timelock
```

Validation scripts:

- `scripts/validateUpgradeToken.js`
- `scripts/validateUpgradeTimelock.js`

See also: [`docs/UPGRADE_POLICY.md`](docs/UPGRADE_POLICY.md).

------------------------------------------------------------------------

## Public Verification (No Trust Required)

Anyone can verify the system from a clean computer.

### Step 1 — Verify the Token

Search on Etherscan:

`0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`

Open **Contract → Read as Proxy**.

Expected:

| Function | Result |
|---|---|
| `name()` | `ATAMO` |
| `symbol()` | `ATMS` |
| `decimals()` | `18` |
| `owner()` | `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e` |
| `timelock()` | `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e` |

### Step 2 — Verify Governance Control

Search:

`0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`

Open **Contract → Read as Proxy**.

| Function | Expected |
|---|---|
| `owner()` | `0xe3b72bdb899364ce86949746D31CCba5f384b949` |
| `minDelay()` | `172800` |
| `gracePeriod()` | `1209600` |
| `guardian()` | `0x0000000000000000000000000000000000000000` |

This proves:

- the token is not owned by a private wallet
- multisig controls governance
- a mandatory delay exists before administrative actions

------------------------------------------------------------------------

## Audit Status

Currently unaudited.

An independent audit is recommended before large integrations, exchange onboarding, or high-value production use.

------------------------------------------------------------------------

## Documentation

Full documentation is available in the `docs/` directory.

### Start Here

- [`docs/INDEX.md`](docs/INDEX.md)
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)
- [`docs/VERIFYING.md`](docs/VERIFYING.md)
- [`TESTING.md`](TESTING.md)

### Security

- [`SECURITY.md`](SECURITY.md)
- [`SECURITY_CONTACT.md`](SECURITY_CONTACT.md)
- [`docs/SECURITY_ARCHITECTURE.md`](docs/SECURITY_ARCHITECTURE.md)
- [`docs/SECURITY_MODEL.md`](docs/SECURITY_MODEL.md)
- [`docs/ASSUMPTIONS.md`](docs/ASSUMPTIONS.md)
- [`docs/THREAT_MODEL.md`](docs/THREAT_MODEL.md)
- [`docs/PROTOCOL_INVARIANTS.md`](docs/PROTOCOL_INVARIANTS.md)
- [`docs/RISK_DISCLOSURES.md`](docs/RISK_DISCLOSURES.md)
- [`docs/SIGNER-COMPROMISE-PLAYBOOK.md`](docs/SIGNER-COMPROMISE-PLAYBOOK.md)

### Governance, Operations, and Monitoring

- [`docs/GOVERNANCE.md`](docs/GOVERNANCE.md)
- [`docs/OPERATIONS.md`](docs/OPERATIONS.md)
- [`docs/RUNBOOK.md`](docs/RUNBOOK.md)
- [`docs/MONITORING.md`](docs/MONITORING.md)
- [`docs/UPGRADE_POLICY.md`](docs/UPGRADE_POLICY.md)
- [`docs/TIMELOCK.md`](docs/TIMELOCK.md)

### Build, Release, and Verification

- [`docs/BUILD.md`](docs/BUILD.md)
- [`docs/REPRODUCIBLE_BUILD.md`](docs/REPRODUCIBLE_BUILD.md)
- [`docs/RELEASE_SIGNING.md`](docs/RELEASE_SIGNING.md)
- [`docs/CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md`](docs/CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md)
- [`SECURITY_RELEASE_PROCESS.md`](SECURITY_RELEASE_PROCESS.md)
- [`RELEASE_PROCESS.md`](RELEASE_PROCESS.md)
- [`SECURITY_AUDIT_CHECKS.md`](SECURITY_AUDIT_CHECKS.md)
- [`CHANGELOG.md`](CHANGELOG.md)

------------------------------------------------------------------------

## Transparency & Monitoring

ATAMO governance actions are fully observable onchain.

Operators and users are encouraged to monitor:

- **Safe multisig transaction activity**
- **Timelock scheduled operations**
- **Token mint events**
- **Token upgrade requests**

Recommended monitoring targets:

- timelock scheduling / execution / cancellation events
- token `Transfer` events from `0x0` (mint events)
- token `Upgraded` events
- Safe activity affecting governance

Monitoring documentation: [`docs/MONITORING.md`](docs/MONITORING.md).

------------------------------------------------------------------------

## Responsible Disclosure

Security researchers who discover a vulnerability are encouraged to report it privately before public disclosure.

Please include:

- description of the issue
- steps to reproduce
- potential impact
- suggested mitigation, if known

Reports can be submitted to:

**security@atamo-atms.org**

For full disclosure policy see [`SECURITY_CONTACT.md`](SECURITY_CONTACT.md).

Responsible disclosure allows issues to be fixed before they can be exploited.

------------------------------------------------------------------------

## Security Key

ATAMO releases and manifests are signed using the ATAMO release PGP key.

Release signing keys are listed in the `KEYS` file.

KEYS

**PGP Key Fingerprint**

```text
05E5 39A2 05D1 33DE 4446  0BD6 3311 09D8 AFF8 B090
```

**Public Key**

The public key is included in this repository:

```text
atamo-release-key-public.asc
```

It can also be downloaded directly from the repository root.

### Import the key

```bash
gpg --import atamo-release-key-public.asc
```

### Verify the fingerprint

```bash
gpg --fingerprint
```

Ensure the fingerprint matches the value listed above before trusting any signed release artifacts.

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

```text
contracts/
  SecureToken.sol
  SecureTokenGovernance.sol
  Timelock.sol
  test/
    DummyTarget.sol

docs/
  INDEX.md
  ARCHITECTURE.md
  SECURITY_ARCHITECTURE.md
  SECURITY_MODEL.md
  ASSUMPTIONS.md
  THREAT_MODEL.md
  PROTOCOL_INVARIANTS.md
  MONITORING.md
  DEPLOYMENT.md
  VERIFYING.md
  UPGRADE_POLICY.md
  architecture_diagram.svg
  authority_boundaries_diagram.svg
  upgrade_flow_diagram.svg

scripts/
  deployGovernance.js
  deployToken.js
  deployTimelock.js
  monitorTimelock.js
  validateUpgradeToken.js
  validateUpgradeTimelock.js
  sign-release-example.sh
  verify-release-example.sh

releases/
  manifest-2026-03-14.txt
  manifest-2026-03-14.txt.sha256
  manifest-2026-03-14.txt.sha256.asc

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
```

------------------------------------------------------------------------

## Release Verification

All official ATAMO releases are defined by a signed checksum manifest.

The manifest contains SHA256 hashes of all release artifacts and is signed
with the ATAMO Release PGP key.

Release artifacts are located in:

releases/

Example:

releases/
  atamo-v1.0.0-source.tar.gz
  atamo-v1.0.0-release-notes.txt
  deployment-manifest.mainnet.json
  ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-03-14.txt
  manifest-2026-03-14.txt
  manifest-2026-03-14.txt.asc

### Step 1 — Import the ATAMO release key

gpg --import atamo-release-key-public.asc

Verify the fingerprint:

05E539A205D133DE44460BD6331109D8AFF8B090

### Step 2 — Verify the signed manifest

gpg --verify manifest-2026-03-14.txt.asc manifest-2026-03-14.txt

You should see:

Good signature from "ATAMO Release Key"

### Step 3 — Verify release artifacts

sha256sum -c manifest-2026-03-14.txt

Expected result:

atamo-v1.0.0-source.tar.gz: OK  
atamo-v1.0.0-release-notes.txt: OK  
deployment-manifest.mainnet.json: OK  
ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-03-14.txt: OK

If all files verify successfully, the release artifacts are authentic and
match the signed release manifest.

Release verification instructions are available in:

docs/VERIFYING.md

------------------------------------------------------------------------

## Disclaimer

ATAMO is open-source software deployed on a public blockchain.

No guarantees are provided regarding value, liquidity, market acceptance, or future development.

Users interact with the contracts at their own risk.

Always verify contract addresses, deployment records, signed manifests, and source code before relying on the protocol.
