# AUDIT_PREPARATION.md — ATAMO

This document is intended to help security auditors quickly understand
the ATAMO protocol before beginning a full review or audit.

It summarizes:

- protocol architecture
- deployed governance structure
- participation-layer behavior
- upgrade mechanics
- trust assumptions
- privileged execution flow
- security-critical components
- testing and verification resources

This document is not a substitute for full source-code review.

---

# Project Overview

ATAMO is a governance-controlled ERC-20 protocol deployed on Ethereum
Mainnet.

The protocol is designed to reduce unilateral administrative control by
separating authority across multiple layers:

```text
Users
  ↓
ATMSParticipationVault

Safe Multisig
  ↓
TokenActionRecorder
  ↓
Timelock Proxy
  ↓
SecureToken Proxy
  ↓
SecureToken Implementation
```

Core design goals:

- reduce single-key governance authority
- enforce public governance visibility
- enforce delayed privileged execution
- separate participation from execution authority
- support deterministic release verification
- support upgrade-controlled governance

---

# Mainnet Deployment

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

The Timelock contract is the owner of the SecureToken proxy.

---

## Token

### SecureToken Proxy (ATMS)

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

### SecureToken Implementation

```text
0xD0E06380aF1927c5d929625406d7E9896a80C09c
```

This is the canonical user-facing ERC-20 contract.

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

# Repository Contract Scope

Primary repository contracts:

```text
contracts/
  SecureToken.sol
  Timelock.sol
  ATMSParticipationVault.sol
  TokenActionRecorder.sol
```

---

# Contract Responsibilities

## SecureToken.sol

Upgradeable ERC-20 token contract.

Key properties:

- UUPS upgradeable
- capped supply
- timelock-controlled minting
- timelock-controlled pausing
- explicit upgrade approval flow
- upgrade commit validation

Important functions:

```text
mintByTimelock(...)
pause()
unpause()
requestUpgrade(...)
approveUpgrade(...)
```

---

## Timelock.sol

Governance execution enforcement contract.

Key properties:

- mandatory execution delay
- predecessor enforcement
- operation cancellation
- delayed rescheduling only
- timelock self-governed upgrades
- Safe-owned governance authority

Important functions:

```text
schedule(...)
execute(...)
executeBatch(...)
cancel(...)
reschedule(...)
```

---

## ATMSParticipationVault.sol

Participation, staking, and proposal-registry layer.

Key properties:

- staking lots
- mature-stake participation rights
- penalty-funded rewards
- proposal registry
- proposal-support tracking
- support thresholds
- execution-link tracking

Important note:

The vault does not directly execute privileged token governance actions.

It functions as a participation and governance-coordination layer.

---

## TokenActionRecorder.sol

Governance proposal/action registry.

Key properties:

- Safe-only proposal creation
- governance metadata recording
- timelock execution parameter storage
- operation-id generation

Supported proposal types:

- mint
- pause
- unpause
- request upgrade
- approve upgrade

---

# Governance Model

Privileged actions require:

1. Safe multisig approval
2. timelock scheduling
3. mandatory waiting period
4. timelock execution

The governance execution path is:

```text
Safe
  ↓
TokenActionRecorder
  ↓
Timelock
  ↓
SecureToken
```

Participation signaling occurs separately through the vault.

---

# Timelock Parameters

| Parameter | Value |
|---|---|
| Minimum Delay Floor | 172800 seconds (48h) |
| Grace Period Floor | 5184000 seconds (60d) |
| Governance Owner | Safe Multisig |
| Guardian | Configurable |

Important behavior:

- reschedule can only delay further
- parameter changes require timelock self-call
- predecessor operations are enforced
- operations may expire
- operations may be cancelled

---

# Token Properties

| Property | Value |
|---|---|
| Token Name | ATAMO |
| Symbol | ATMS |
| Decimals | 18 |
| Max Supply | 200,000,000 ATMS |
| Upgradeability | UUPS |
| Mint Authority | Timelock only |

Supply cap enforcement:

```text
MAX_SUPPLY
```

Mint entry point:

```text
mintByTimelock(address,uint256)
```

---

# Upgrade System

ATAMO uses UUPS upgradeable proxies.

## SecureToken Upgrade Pipeline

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

Additional protections:

- timelock-only authorization
- explicit upgrade approval
- commit validation
- implementation matching
- nonce enforcement

---

# Timelock Upgrade Security

Timelock upgrades require successful timelock self-execution.

Authorization logic:

```text
onlyTimelockSelf
```

This prevents direct external upgrade authorization.

---

# Participation Model

Participation rights are based on mature stake.

Important properties:

- immature stake does not grant participation rights
- support weight is reward-share based
- staking duration affects multipliers
- early unstaking may incur penalties
- proposal support is weighted

The vault tracks governance participation but does not directly execute
governance actions.

---

# Proposal Lifecycle

Typical vault proposal lifecycle:

```text
Proposal Created
        ↓
Support Collection
        ↓
Threshold Reached
        ↓
Finalization
        ↓
Execution Linking
        ↓
Executed / Cancelled / Expired
```

---

# Storage Layout Safety

Upgradeable contracts must preserve storage compatibility.

Rules:

- never reorder storage variables
- never change storage variable types
- never remove storage variables
- append-only storage extension
- preserve storage gaps

Validation commands:

```bash
npm run validate:token
npm run validate:timelock
```

Auditors should independently review storage-layout compatibility.

---

# Testing

Tests are located in:

```text
test/
```

Key categories include:

- token behavior
- token permissions
- token upgrade authorization
- timelock flow
- timelock permissions
- timelock edge cases
- vault invariants
- vault edge cases
- support fuzzing
- attack simulations
- economic-abuse simulations
- TokenActionRecorder edge behavior

Run all tests:

```bash
npx hardhat test
```

Run coverage:

```bash
npx hardhat coverage
```

---

# Security Documentation

Auditors should review:

```text
docs/ARCHITECTURE.md
docs/SECURITY_ARCHITECTURE.md
docs/SECURITY_MODEL.md
docs/THREAT_MODEL.md
docs/PROTOCOL_INVARIANTS.md
docs/RISK_DISCLOSURES.md
docs/UPGRADE_POLICY.md
docs/MONITORING.md
docs/TIMELOCK.md
docs/ASSUMPTIONS.md
```

---

# Release Verification

ATAMO includes deterministic-build and release-signing procedures.

Auditors should review:

- release manifests
- signed checksums
- deployment records
- reproducible-build procedures
- deployment authenticity statements

Relevant files:

```text
docs/RELEASE_SIGNING.md
docs/REPRODUCIBLE_BUILD.md
docs/CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md
SECURITY_RELEASE_PROCESS.md
```

---

# Known Security Assumptions

The protocol assumes:

- Ethereum mainnet operates correctly
- fewer than two Safe signers are compromised
- deployed code matches verified source
- Safe operational security remains strong
- monitoring systems remain functional
- upgrade validation is performed correctly

---

# Potential Catastrophic Scenarios

Potential catastrophic scenarios include:

- compromise of enough Safe signers
- critical smart-contract vulnerability
- unsafe upgrade approval
- storage corruption across upgrades
- severe operational-security failure
- release-signing compromise

The timelock delay is intended to reduce governance-execution risk but
cannot eliminate all risks.

---

# Security Contact

```text
security@atamo-atms.org
```

Responsible disclosure is encouraged.

Please report vulnerabilities privately before public disclosure.

---

# Auditor Notes

Important review areas may include:

- upgrade authorization correctness
- timelock execution guarantees
- vault accounting correctness
- reward-share accounting
- proposal-support accounting
- participation-right calculations
- Safe execution assumptions
- storage-layout safety
- timelock self-governance restrictions
- replay or operation-id collision risks
- edge-case governance execution behavior

Independent review is strongly recommended before large-scale production
integration or high-value ecosystem usage.
