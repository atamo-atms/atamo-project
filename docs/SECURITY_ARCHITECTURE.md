# ATAMO Security Architecture

This document describes the layered security architecture of the
ATAMO protocol and the mechanisms used to protect:

- governance authority
- token supply integrity
- upgrade integrity
- operational transparency
- participation governance integrity

ATAMO replaces the traditional single-admin ERC-20 model with a
multilayer governance architecture enforced directly on-chain.

The primary design objective is:

> No single private key can directly control the ATAMO protocol.

---

# Mainnet Governance Addresses

## ATAMO Custodian Safe (2-of-3)

```text
0xe3b72bdb899364ce86949746D31CCba5f384b949
```

---

## Timelock Proxy

```text
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
```

---

## Timelock Implementation

```text
0xb0d8dc6a08Cb4F93a795c53867ac990C8ce4B0E0
```

---

## ATAMO Token Proxy (Official User-Facing Token)

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

---

## ATAMO Token Implementation

```text
0xD0E06380aF1927c5d929625406d7E9896a80C09c
```

---

## TokenActionRecorder

```text
0xAA7152784479Ed53147A12514602968327c9965E
```

---

## ATMSParticipationVault

```text
0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4
```

---

# Governance Control Chain

Administrative authority follows a strict execution chain:

```text
Safe Multisig (2-of-3)
        ↓
Timelock Proxy
        ↓
ATAMO Token Proxy
        ↓
Token Implementation
```

Additional governance-support contracts:

```text
TokenActionRecorder
ATMSParticipationVault
```

Each layer restricts the authority of the previous layer.

---

# Layer 1 — Safe Multisig Governance

The Safe multisig acts as the root governance authority.

Properties:

- threshold: 2-of-3 signers
- prevents unilateral signer control
- all privileged actions require multisig approval
- all governance actions are visible on-chain

The Safe does not directly control token administration.

All privileged operations must pass through the timelock.

---

# Layer 2 — Timelock Enforcement

The Timelock contract enforces a mandatory delay between approval
and execution.

The timelock provides:

- governance transparency
- public visibility of queued operations
- operational review time
- cancellation opportunity before execution

Current deployment configuration:

## Minimum Delay

```text
172800 seconds (48 hours)
```

## Grace Period Floor

```text
5184000 seconds (60 days)
```

## Guardian

```text
address(0) unless changed through governance
```

---

# Timelock Security Guarantees

The timelock enforces:

- operations must be scheduled before execution
- operations cannot execute early
- expired operations cannot execute
- predecessor dependencies are enforced
- governance actions become publicly observable before execution

Suspicious operations may be cancelled before execution.

---

# Layer 3 — Token Access Control

The ATAMO token contract enforces strict permission boundaries.

Privileged functions are timelock-restricted.

Restricted operations include:

- minting
- pausing
- unpausing
- upgrades
- governance configuration

The token owner is the Timelock proxy.

Expected invariant:

```text
SecureToken.owner() == Timelock Proxy
```

No externally owned account directly controls token administration.

---

# Supply Protection

ATAMO supply integrity is protected at the contract level.

Rules:

- hard-coded maximum supply
- minting restricted to timelock governance
- minting validated on-chain
- cap enforcement cannot be bypassed normally

Maximum supply:

```text
200,000,000 ATMS
```

Formal invariant:

```text
totalSupply() <= MAX_SUPPLY
```

---

# Upgrade Security Architecture

ATAMO uses the UUPS upgradeable proxy pattern.

The proxy address remains stable while implementations may change
through governance.

The official token address is always the proxy:

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

Users and exchanges should never integrate the implementation address.

---

# Protected Upgrade Pipeline

Upgrades follow a protected governance sequence:

```text
requestUpgrade(commitHash)
↓
mandatory timelock delay
↓
approveUpgrade(newImplementation, secret, nonce)
↓
upgradeTo(...)
or
upgradeToAndCall(...)
```

Upgrade protections include:

- Safe multisig approval
- mandatory timelock delay
- public visibility before execution
- storage-layout validation
- commit/approval separation
- explicit implementation targeting

---

# Storage Layout Protection

Upgradeable contracts must preserve storage compatibility.

Rules:

- existing variables cannot be reordered
- variable types cannot change
- storage gaps cannot increase improperly
- storage layout changes must remain append-only

Validation commands:

```bash
npm run validate:token
npm run validate:timelock
```

Validation must pass before governance approval.

---

# Governance Monitoring

Governance activity should be continuously monitored.

Important events include:

## Timelock Events

- `OperationScheduled`
- `OperationExecuted`
- `OperationCancelled`
- `OperationRescheduled`

## Token Events

- `Upgraded`
- `Paused`
- `Unpaused`
- `Transfer`

## Participation / Governance Events

- proposal creation
- proposal support
- staking actions
- reward actions

---

# Monitoring Infrastructure

Recommended monitoring tools:

- Etherscan alerts
- Safe transaction monitoring
- WebSocket governance watchers
- OpenZeppelin Defender
- custom monitoring scripts
- SIEM / JSONL log pipelines

See:

```text
docs/MONITORING.md
```

---

# Operational Security Model

The protocol relies on:

- multisig signer discipline
- continuous governance monitoring
- secure hardware wallet usage
- verification of calldata before signing
- operational review procedures

Security is partly enforced by code and partly by operator discipline.

---

# Catastrophic Risk Conditions

The following scenarios represent severe protocol risk:

- compromise of two Safe signers
- malicious signer collusion
- critical smart-contract vulnerability
- storage corruption during upgrade
- operational execution error
- malicious upgrade approval
- failure to monitor scheduled operations

The timelock provides a detection window but cannot eliminate all risk.

---

# Participation Governance Security

ATMSParticipationVault and TokenActionRecorder provide additional
participation and proposal infrastructure.

Security assumptions include:

- proposal metadata integrity
- proposal hash consistency
- reward-accounting correctness
- staking accounting correctness
- anti-spam enforcement through staking mechanics

These contracts should be independently reviewed during audits.

---

# Security Philosophy

ATAMO prioritizes:

- delayed authority over instant authority
- reviewability over speed
- layered governance over single-admin control
- transparent governance over hidden execution
- verifiable upgrades over opaque upgrades

The protocol intentionally sacrifices execution speed for auditability
and governance transparency.

---

# Related Documentation

```text
docs/ARCHITECTURE.md
docs/SECURITY_MODEL.md
docs/THREAT_MODEL.md
docs/PROTOCOL_INVARIANTS.md
docs/RISK_DISCLOSURES.md
docs/SIGNER-COMPROMISE-PLAYBOOK.md
docs/UPGRADE_POLICY.md
docs/MONITORING.md
```

These documents provide deeper operational, adversarial, and formal
security analysis.
