# ATAMO Repository Map

This document describes the structure of the ATAMO repository and helps:

- auditors
- developers
- exchanges
- governance operators
- researchers
- security reviewers
- infrastructure integrators

navigate the repository safely and efficiently.

The repository is organized to clearly separate:

- smart contracts
- governance infrastructure
- testing
- deployment records
- release verification
- operational tooling
- security documentation

---

# Repository Overview

Main repository structure:

```text
contracts/     → Solidity smart contracts
docs/          → Canonical technical documentation
scripts/       → Deployment, monitoring, and operational tooling
test/          → Hardhat test suite and Echidna fuzzing
releases/      → Signed release artifacts and deployment records
```

---

# Root-Level Files

## README.md

Primary project overview and repository entry point.

Contains:

- protocol overview
- governance overview
- deployment references
- canonical token address
- release verification references
- documentation entry points

---

## CHANGELOG.md

Chronological release history.

Contains:

- release summaries
- deployment changes
- governance changes
- upgrade notes
- release verification notes

---

## SECURITY.md

Responsible disclosure policy.

Defines:

- vulnerability reporting process
- disclosure coordination
- security contact information
- disclosure expectations

---

## TESTING.md

Comprehensive testing and validation guide.

Documents:

- test categories
- test execution
- upgrade validation
- attack simulations
- invariant testing
- coverage procedures
- expected security guarantees

---

## RELEASE_PROCESS.md

Official release publication workflow.

Documents:

- release artifact generation
- checksum generation
- signed release workflow
- Git tag signing
- verification procedures

---

## SECURITY_RELEASE_PROCESS.md

Cryptographic release-integrity architecture.

Documents:

- release trust model
- signed artifacts
- deployment authenticity
- deterministic verification
- governance verification
- release validation procedures

---

## package.json

Project dependency and script definition file.

Contains:

- npm scripts
- dependency declarations
- build tooling configuration
- validation commands

---

## package-lock.json

Pinned dependency lockfile.

Used to support:

- deterministic installs
- reproducible builds
- dependency integrity verification

---

## hardhat.config.js

Hardhat configuration.

Defines:

- Solidity compiler version
- optimizer configuration
- network configuration
- Etherscan verification configuration
- upgrade tooling configuration

---

# contracts/

Contains all Solidity smart contracts.

---

# Core Contracts

## contracts/SecureToken.sol

Primary ATAMO ERC-20 implementation.

Responsibilities:

- ERC-20 transfers
- capped supply enforcement
- pausability
- UUPS upgradeability
- governance-controlled minting
- timelock-restricted administration
- protected upgrade authorization flow

Canonical proxy:

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

---

## contracts/Timelock.sol

Governance execution enforcement contract.

Responsibilities:

- operation scheduling
- mandatory governance delays
- predecessor enforcement
- cancellation support
- delayed rescheduling
- governance execution transparency
- timelock-controlled upgrades

Canonical proxy:

```text
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
```

---

## contracts/ATMSParticipationVault.sol

Participation and staking layer.

Responsibilities:

- staking
- stake-lot tracking
- proposal support tracking
- governance participation rights
- reward accounting
- penalty-funded rewards
- governance coordination
- execution-link tracking

The vault does not directly execute privileged governance actions.

---

## contracts/TokenActionRecorder.sol

Governance metadata and execution registry.

Responsibilities:

- governance proposal recording
- timelock parameter recording
- execution metadata tracking
- deterministic operation-ID mirroring
- governance auditability

The recorder does not execute governance operations.

---

# docs/

Canonical protocol documentation.

This folder contains:

- architecture documentation
- governance documentation
- deployment references
- verification guides
- operational procedures
- monitoring guidance
- release-integrity documentation
- security assumptions
- threat models

---

# Core Documentation Files

## docs/ARCHITECTURE.md

High-level protocol architecture.

Describes:

```text
Safe → Timelock → SecureToken
```

and governance authority separation.

Includes architecture diagrams:

```text
architecture_diagram.svg
authority_boundaries_diagram.svg
upgrade_flow_diagram_timelock.svg
upgrade_flow_diagram_token.svg
```

---

## docs/DEPLOYMENT.md

Canonical Ethereum Mainnet deployment reference.

Contains:

- official contract addresses
- ownership relationships
- governance topology
- deployment verification guidance
- timelock parameters
- proxy relationships

---

## docs/BUILD.md

Deterministic and reproducible build guide.

Documents:

- compiler configuration
- dependency pinning
- deterministic installs
- upgrade validation
- checksum generation
- release verification procedures

---

## docs/RELEASE_SIGNING.md

Official release-signing workflow.

Documents:

- signed Git tags
- checksum manifests
- release signatures
- release verification procedures
- public-key verification

---

## docs/CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md

Canonical deployment authenticity guide.

Documents:

- official deployment records
- governance ownership
- proxy architecture
- verification procedures
- canonical token address

---

## docs/VERIFYING.md

Independent verification guide.

Used by:

- exchanges
- auditors
- token holders
- researchers
- infrastructure providers

---

## docs/UPGRADE_POLICY.md

Upgradeable-contract governance rules.

Defines:

- storage-layout safety
- validation procedures
- governance upgrade sequencing
- upgrade review expectations

---

## docs/SECURITY_MODEL.md

Formal security assumptions and guarantees.

Defines:

- trust boundaries
- governance assumptions
- signer assumptions
- protocol guarantees

---

## docs/THREAT_MODEL.md

Adversarial and attack-scenario analysis.

Covers:

- signer compromise
- governance abuse
- malicious upgrades
- operational failures
- infrastructure compromise
- monitoring failures

---

## docs/PROTOCOL_INVARIANTS.md

Critical invariants that should always remain true.

Examples:

- capped supply
- timelock ownership integrity
- governance-chain integrity
- delay enforcement
- upgrade authorization correctness

---

## docs/MONITORING.md

Operational monitoring guidance.

Documents:

- governance monitoring
- timelock monitoring
- transaction decoding
- alerting strategies
- high-risk operation detection

---

## docs/INDEX.md

Documentation navigation index.

Recommended documentation entry point.

---

# scripts/

Operational tooling and automation scripts.

Typical responsibilities:

- deployment
- governance execution
- monitoring
- release verification
- artifact generation
- validation workflows

Possible examples:

```text
scripts/deploy/
scripts/monitorTimelock.js
scripts/generateChecksums.sh
scripts/verifyRelease.sh
```

---

# test/

Hardhat and security-testing suite.

The repository contains:

- unit tests
- integration tests
- permission tests
- upgrade tests
- invariant tests
- fuzz tests
- gas tests
- attack simulations
- economic-abuse simulations

Current major test files include:

```text
ATAMO.attack.simulation.test.js
ATAMO.economic.attack.test.js

ATMSParticipationVault.edge.test.js
ATMSParticipationVault.gas.test.js
ATMSParticipationVault.invariant.test.js
ATMSParticipationVault.max.test.js
ATMSParticipationVault.support.fuzz.test.js

governance.test.js

SecureToken.test.js
token.cap.test.js
token.permissions.test.js
token.test.js
token.upgrade.test.js

timelock.advanced.test.js
timelock.flow.test.js
timelock.permissions.test.js
timelock.test.js
Timelock.branch.test.js
Timelock.edge.test.js

TokenActionRecorder.test.js
TokenActionRecorder.edge.test.js
TokenActionRecorder.branch.test.js
```

---

# test/echidna/

Echidna fuzzing and invariant-testing environment.

May contain:

- invariant harnesses
- fuzzing contracts
- state-machine fuzzing logic
- adversarial execution tests

Used for:

- invariant validation
- hostile-state exploration
- edge-case discovery

---

# releases/

Official release artifacts and deployment records.

Versioned release directory example:

```text
releases/v1.0.0/
```

Current release artifacts include:

```text
deployment-manifest.mainnet.json
deployment-records-full.mainnet.json
ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt

SHA256SUMS
SHA256SUMS.asc

ATAMO_RELEASE_PGP_PUBLIC_KEY.asc
```

Release artifacts support:

- cryptographic verification
- deployment authenticity verification
- checksum validation
- governance verification
- independent auditing

---

# Release Integrity Model

The ATAMO release-integrity model relies on:

```text
Signed Git commits
        ↓
Signed Git tags
        ↓
Signed checksum manifest
        ↓
Published deployment records
        ↓
Verified on-chain contracts
```

The signed Git tag and signed checksum manifest together define the
canonical release state.

---

# Architecture Diagrams

The repository contains SVG architecture diagrams under `docs/`.

Current diagrams include:

```text
architecture_diagram.svg
authority_boundaries_diagram.svg
upgrade_flow_diagram_timelock.svg
upgrade_flow_diagram_token.svg
```

These diagrams visualize:

- governance execution flow
- upgrade authorization flow
- authority separation
- participation boundaries
- governance topology

---

# Security Documentation Structure

Security documentation is intentionally layered.

```text
SECURITY_ARCHITECTURE → system design
SECURITY_MODEL        → guarantees and assumptions
THREAT_MODEL          → adversarial analysis
PROTOCOL_INVARIANTS   → critical safety properties
MONITORING            → operational monitoring guidance
```

This separation improves auditability and review clarity.

---

# Verification Entry Points

New reviewers should begin with:

```text
README.md
docs/INDEX.md
docs/ARCHITECTURE.md
docs/DEPLOYMENT.md
docs/VERIFYING.md
docs/BUILD.md
```

---

# Recommended Auditor Reading Order

Suggested review sequence:

```text
1. README.md
2. docs/INDEX.md
3. docs/ARCHITECTURE.md
4. docs/SECURITY_MODEL.md
5. docs/THREAT_MODEL.md
6. docs/PROTOCOL_INVARIANTS.md
7. contracts/
8. test/
9. releases/
```

---

# Governance Reference

Official governance chain:

```text
ATAMO Custodian Safe
        ↓
Timelock Proxy
        ↓
SecureToken Proxy
        ↓
SecureToken Implementation
```

Mainnet Safe:

```text
0xe3b72bdb899364ce86949746D31CCba5f384b949
```

Mainnet SecureToken proxy:

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

Mainnet Timelock proxy:

```text
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
```

---

# Canonical Token Notice

The official ATAMO token on Ethereum Mainnet is the SecureToken proxy:

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

Users, exchanges, wallets, custodians, explorers, analytics providers,
and integrations should use only the proxy contract address.

Implementation contracts are not user-facing token contracts.

---

# Final Principle

The ATAMO repository is structured to maximize:

- transparency
- auditability
- governance clarity
- reproducibility
- operational safety
- independent verification
- deployment authenticity
- release integrity