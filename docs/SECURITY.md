# ATAMO Security Overview

This document summarizes the security architecture, governance
protections, operational security assumptions, and upgrade safeguards
used by the ATAMO protocol.

For responsible disclosure procedures see:

/SECURITY.md

The ATAMO protocol is built around one core principle:

No single private key can directly control the ATAMO protocol.

Administrative authority is intentionally separated across multiple
governance layers enforced on-chain.

---

# Mainnet Governance Addresses

## ATAMO Custodian Safe (2-of-3)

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

# Governance Security Model

Privileged operations require the following governance sequence:

1. Safe multisig approval (2-of-3)
2. Timelock scheduling
3. Mandatory delay period
4. Public on-chain execution

Control chain:

Safe Multisig
↓
Timelock Proxy
↓
ATAMO Token Proxy
↓
Token Implementation

This architecture ensures privileged actions become publicly visible
before execution.

---

# Security Objectives

The ATAMO security model focuses on protecting:

- governance authority integrity
- token supply integrity
- upgrade integrity
- operational transparency
- participation governance integrity

The protocol intentionally sacrifices governance speed for transparency,
auditability, and operational review.

---

# Privileged Actions

The following operations are restricted to governance:

- minting tokens
- pausing transfers
- unpausing transfers
- upgrading contracts
- changing governance parameters
- changing timelock configuration
- treasury-related governance operations

These operations cannot execute instantly.

All privileged operations must pass through the multisig + timelock
pipeline.

---

# Timelock Security

The timelock enforces a mandatory governance delay.

Current operational configuration:

Minimum Delay:
172800 seconds (48 hours)

Grace Period Floor:
5184000 seconds (60 days)

Guardian:
address(0) unless changed through governance

---

# Supply Protection

ATAMO enforces a hard-coded maximum supply.

Maximum supply:

200,000,000 ATMS

Supply protections include:

- minting restricted to timelock governance
- supply cap enforced on-chain
- privileged minting requires multisig approval
- delayed execution before minting becomes possible

Formal invariant:

totalSupply() <= MAX_SUPPLY

---

# Upgradeability Security

ATAMO uses the UUPS upgradeable proxy pattern.

The user-facing token address is the proxy:

0x38604c42c16e29BbFbc5479668453f18cB6cf335

The implementation contract may change through governance-controlled
upgrades.

---

# Protected Upgrade Pipeline

ATAMO upgrades follow a protected governance pipeline:

requestUpgrade(commitHash)
↓
mandatory delay
↓
approveUpgrade(newImplementation, secret, nonce)
↓
upgradeTo(...)
or
upgradeToAndCall(...)

Upgrade protections include:

- Safe multisig approval
- timelock delay
- public visibility before execution
- explicit implementation approval
- storage-layout validation
- commit/approval separation

---

# Storage Layout Validation

Upgradeable contracts must preserve storage compatibility.

Before upgrades:

npm run validate:token
npm run validate:timelock

Validation failures must block upgrade execution.

---

# Participation Governance Infrastructure

ATAMO additionally includes:

- TokenActionRecorder
- ATMSParticipationVault

These contracts provide participation, staking, proposal, and governance
support infrastructure.

---

# Key Compromise Scenarios

Single signer compromise:

Insufficient for governance control.

Two signer compromise:

May allow governance control.

The timelock delay provides a response window but cannot fully eliminate
this risk.

---

# Operational Monitoring

Operators and observers should continuously monitor:

- Safe transaction queue
- OperationScheduled
- OperationExecuted
- OperationCancelled
- OperationRescheduled
- token mint events
- upgrade events
- participation governance events
- vault activity

Recommended monitoring methods:

- Etherscan alerts
- Safe monitoring
- WebSocket event watchers
- OpenZeppelin Defender
- custom governance monitoring scripts

See:

docs/MONITORING.md

---

# Catastrophic Risk Conditions

The following scenarios represent severe protocol-level risk:

- compromise of two Safe signers
- critical smart-contract vulnerability
- malicious governance upgrade
- storage corruption during upgrade
- operational execution error
- governance monitoring failure

The timelock provides a detection window but cannot guarantee prevention.

---

# Related Documentation

docs/SECURITY_ARCHITECTURE.md
docs/SECURITY_MODEL.md
docs/THREAT_MODEL.md
docs/ASSUMPTIONS.md
docs/RISK_DISCLOSURES.md
docs/PROTOCOL_INVARIANTS.md
docs/MONITORING.md
docs/OPERATIONS.md
docs/RUNBOOK.md
docs/SIGNER-COMPROMISE-PLAYBOOK.md
docs/UPGRADE_POLICY.md
