# ATAMO Quickstart

This document provides the fastest path to understanding the ATAMO
repository, governance structure, deployment architecture, and local
development workflow.

ATAMO is a governance-controlled ERC-20 infrastructure system deployed
on Ethereum Mainnet using:

- Safe multisig governance
- timelock-enforced administration
- UUPS upgradeable proxy architecture
- storage-validated upgrades
- on-chain governance transparency

---

# Mainnet Governance Control Chain

Official governance chain:

```text
ATAMO Custodian Safe (2-of-3)
        ↓
Timelock Proxy
        ↓
ATAMO Token Proxy
```

No externally owned account (EOA) directly controls the token.

---

# Official Mainnet Addresses

## ATAMO Custodian Safe

```text
0xe3b72bdb899364ce86949746D31CCba5f384b949
```

## Timelock Proxy

```text
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
```

## Timelock Implementation

```text
0xb0d8dc6a08Cb4F93a795c53867ac990C8ce4B0E0
```

## ATAMO Token Proxy

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

## ATAMO Token Implementation

```text
0xD0E06380aF1927c5d929625406d7E9896a80C09c
```

## TokenActionRecorder

```text
0xAA7152784479Ed53147A12514602968327c9965E
```

## ATMSParticipationVault

```text
0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4
```

---

# Repository Structure

Important repository locations:

```text
contracts/     → Solidity smart contracts
scripts/       → Deployment and operational scripts
test/          → Hardhat security and behavior tests
docs/          → Canonical technical documentation
releases/      → Signed release artifacts
```

---

# Core Contracts

## SecureToken.sol

Main ERC-20 token implementation.

Properties:

- ERC-20
- UUPS upgradeable
- capped supply
- timelock-restricted administration
- pausability
- upgrade authorization pipeline

---

## Timelock.sol

Governance enforcement layer.

Responsibilities:

- operation scheduling
- execution delay enforcement
- governance transparency
- operation cancellation
- predecessor dependency enforcement

---

## ATMSParticipationVault.sol

Participation and staking system.

Responsibilities:

- staking
- participation tracking
- proposal support
- eligibility logic
- reward accounting

---

## TokenActionRecorder.sol

On-chain action recording and tracking utility.

---

# Core Documentation

Start with these files:

| File | Purpose |
|---|---|
| `README.md` | Project overview |
| `docs/ARCHITECTURE.md` | Governance architecture |
| `docs/DEPLOYMENT.md` | Canonical mainnet deployment |
| `docs/VERIFYING.md` | Independent verification |
| `docs/UPGRADE_POLICY.md` | Upgrade governance rules |
| `docs/SECURITY_MODEL.md` | Security assumptions |
| `TESTING.md` | Test suite documentation |

---

# Installation

Clone the repository and install dependencies.

## Install dependencies

```bash
npm ci
```

Why `npm ci`?

- deterministic installation
- exact dependency versions
- matches `package-lock.json`

---

# Compile Contracts

```bash
npx hardhat clean
npx hardhat compile
```

Expected output:

```text
artifacts/
cache/
```

---

# Run Test Suite

Run all tests:

```bash
npx hardhat test
```

---

# Important Test Categories

The repository includes:

- token cap enforcement tests
- timelock governance tests
- permission boundary tests
- attack simulation tests
- staking and participation tests
- fuzz testing
- invariant testing
- gas analysis tests
- upgrade authorization tests

---

# Upgrade Validation

Validate storage compatibility before upgrades.

## Token validation

```bash
npm run validate:token
```

## Timelock validation

```bash
npm run validate:timelock
```

Never execute upgrades if validation fails.

---

# Governance Workflow

Privileged actions follow this sequence:

```text
1. Safe approval
2. Timelock scheduling
3. Delay period
4. Timelock execution
```

This applies to:

- minting
- upgrades
- pausing
- unpausing
- governance parameter changes

---

# Key Security Properties

The ATAMO architecture enforces:

- no single-key token control
- multisig governance approval
- mandatory governance delay
- publicly visible governance operations
- capped token supply
- timelock-controlled upgrades
- storage-validated upgrade safety
- transparent upgrade scheduling

---

# Monitoring

Recommended monitoring targets:

- `OperationScheduled`
- `OperationExecuted`
- `OperationCancelled`
- token `Upgraded` events
- ownership changes
- timelock parameter changes

See:

```text
docs/MONITORING.md
```

---

# Mainnet Verification

Users and auditors should verify:

```text
Token Proxy:
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

Important:

The proxy is the official ATMS token address.

Users should never interact with implementation contracts directly.

---

# Recommended Reading Order

Suggested reading sequence:

```text
1. README.md
2. docs/ARCHITECTURE.md
3. docs/DEPLOYMENT.md
4. docs/SECURITY_MODEL.md
5. docs/PROTOCOL_INVARIANTS.md
6. docs/UPGRADE_POLICY.md
7. TESTING.md
```

---

# Important Operational Rule

Never perform privileged governance actions directly from an EOA.

All privileged actions must remain inside the governance chain:

```text
Safe → Timelock → Proxy
```

---

# Support & Security Contact

Security reports:

```text
security@atamo-atms.org
```

Responsible disclosure policy:

```text
SECURITY.md
```
