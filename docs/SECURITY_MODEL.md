# SECURITY_MODEL.md — ATAMO (ATMS)

# Core Principle

No single private key can directly control the ATAMO protocol.

The governance control chain is enforced on-chain:

2-of-3 Safe
↓
Timelock Proxy
↓
ATAMO Token Proxy
↓
Token Implementation

The proxy delegates execution to the implementation contract while
governance authority remains controlled by the timelock.

---

# Mainnet Governance Addresses

## ATAMO Custodian Safe

0xe3b72bdb899364ce86949746D31CCba5f384b949

## Timelock Proxy

0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8

## Timelock Implementation

0xb0d8dc6a08Cb4F93a795c53867ac990C8ce4B0E0

## ATAMO Token Proxy (Official User-Facing Token)

0x38604c42c16e29BbFbc5479668453f18cB6cf335

## ATAMO Token Implementation

0xD0E06380aF1927c5d929625406d7E9896a80C09c

## TokenActionRecorder

0xAA7152784479Ed53147A12514602968327c9965E

## ATMSParticipationVault

0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4

---

# Security Guarantees (By Design)

The architecture is intentionally designed to provide the following
guarantees:

- no single signer can mint, pause, unpause, or upgrade contracts
- privileged actions must pass through multisig consensus
- privileged actions are visible before execution
- governance actions are delayed through timelock enforcement
- token ownership is isolated from externally owned accounts
- upgrade execution requires explicit governance approval
- token supply cannot exceed the hard-coded maximum supply

These protections are enforced through smart-contract logic rather than
social promises.

---

# Governance Enforcement Model

Administrative operations follow this mandatory sequence:

1. Safe multisig approval
2. Timelock scheduling
3. Delay waiting period
4. Public on-chain execution

This creates a monitoring and response window before execution.

Timelock parameters:

- minimum delay: 172800 seconds (48 hours)
- grace period floor: 5184000 seconds (60 days)
- guardian: address(0) unless changed through governance

---

# Upgradeability (Acknowledged Risk)

ATAMO uses UUPS upgradeable proxy contracts.

The official token address is always the proxy:

0x38604c42c16e29BbFbc5479668453f18cB6cf335

Implementation contracts may change through governance-controlled
upgrades.

Upgrade mitigations include:

- Safe 2-of-3 approval
- mandatory timelock delay
- requestUpgrade(commitHash) gating
- approveUpgrade(newImplementation, secret, nonce) approval flow
- storage layout discipline
- public visibility before execution
- pre-upgrade validation commands

Validation commands:

npm run validate:token
npm run validate:timelock

See:

docs/UPGRADE_POLICY.md

---

# Supply Protection

ATAMO supply protections include:

- only timelock governance may mint
- minting requires delayed governance execution
- hard-coded MAX_SUPPLY enforcement
- multisig-controlled administrative authority

Maximum supply:

200,000,000 ATMS

Formal invariant:

totalSupply() <= MAX_SUPPLY

---

# Participation Governance Infrastructure

The protocol additionally includes:

## TokenActionRecorder

Tracks governance-related proposal metadata and participation records.

## ATMSParticipationVault

Provides staking, reward, proposal support, and participation
infrastructure.

These systems expand governance participation while remaining external
to the core ownership chain.

---

# Key Compromise Scenarios

## Single Signer Compromise

One compromised signer is insufficient for governance control.

The Safe threshold prevents unilateral execution.

---

## Two Signer Compromise

Compromise or collusion of two Safe signers represents catastrophic
governance risk.

The timelock delay still provides a monitoring and response window
before execution.

---

# Operational Security Assumptions

The security model assumes:

- Safe signers use secure operational practices
- governance activity is monitored
- deployed bytecode matches verified source
- upgrades are validated before execution
- Ethereum consensus remains secure

Operational procedures are documented in:

docs/OPERATIONS.md
docs/RUNBOOK.md
docs/MONITORING.md

---

# Non-Goals (Explicit)

ATAMO does not claim or guarantee:

- decentralization guarantees
- censorship resistance guarantees
- price stability
- investment return expectations
- governance immutability
- absence of all vulnerabilities

ATAMO is governance-controlled infrastructure software deployed on a
public blockchain.

---

# Release Integrity

ATAMO publishes signed releases and reproducible-build documentation to
allow independent verification of:

- source authenticity
- deployment authenticity
- release integrity
- deployment records
- contract verification data

See:

SECURITY_RELEASE_PROCESS.md
docs/RELEASE_SIGNING.md
docs/REPRODUCIBLE_BUILD.md
docs/CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md

---

# Related Documentation

docs/SECURITY_ARCHITECTURE.md
docs/THREAT_MODEL.md
docs/ASSUMPTIONS.md
docs/PROTOCOL_INVARIANTS.md
docs/RISK_DISCLOSURES.md
