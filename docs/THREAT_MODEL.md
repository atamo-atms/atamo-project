# THREAT_MODEL.md — ATAMO (ATMS)

# Purpose

This document defines the threat model for the ATAMO governance and
token infrastructure.

It identifies:

- assets requiring protection
- realistic adversaries
- governance attack surfaces
- operational risks
- assumptions and limitations
- mitigation mechanisms

ATAMO is a governance-controlled ERC-20 infrastructure system deployed
on Ethereum Mainnet.

---

# 1. System Overview

Governance control chain:

2-of-3 Safe
↓
Timelock Proxy
↓
ATAMO Token Proxy (UUPS)
↓
Token Implementation

Mainnet governance addresses:

## Safe

0xe3b72bdb899364ce86949746D31CCba5f384b949

## Timelock Proxy

0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8

## Token Proxy

0x38604c42c16e29BbFbc5479668453f18cB6cf335

Primary security objectives:

- eliminate direct single-key token control
- enforce delayed execution of privileged actions
- make governance actions publicly visible before execution
- protect supply integrity
- preserve upgrade integrity
- maintain governance accountability

---

# 2. Assets Requiring Protection

## Token Supply Integrity

The total ATMS supply must never exceed MAX_SUPPLY.

Critical invariant:

totalSupply() <= MAX_SUPPLY

---

## Governance Authority Integrity

The token owner must remain the timelock proxy.

Expected value:

SecureToken.owner()
==
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8

---

## Timelock Authority Integrity

The timelock owner must remain the Safe multisig.

Expected value:

Timelock.owner()
==
0xe3b72bdb899364ce86949746D31CCba5f384b949

---

## Upgrade Integrity

Upgrades must follow the protected governance pipeline.

Required path:

requestUpgrade(commitHash)
↓
delay window
↓
approveUpgrade(...)
↓
upgradeTo(...)
or
upgradeToAndCall(...)

---

## Operational Integrity

Scheduled operations must remain observable and cancellable before
execution.

---

## Participation Infrastructure Integrity

The following systems must remain trustworthy:

- TokenActionRecorder
- ATMSParticipationVault

These systems support governance participation and proposal tracking.

---

# 3. Trust Assumptions

ATAMO security depends on several explicit assumptions.

## Honest Signer Assumption

At least two Safe signers must not collude maliciously.

Threshold:

2-of-3

---

## Operational Security Assumption

Signers are assumed to:

- use secure signing devices
- verify transaction calldata carefully
- avoid phishing attacks
- avoid exposing seed phrases
- follow operational procedures

---

## Smart Contract Correctness Assumption

Security assumes:

- deployed contracts do not contain critical vulnerabilities
- deployed bytecode matches verified source
- upgrades preserve storage compatibility

---

## Ethereum Security Assumption

ATAMO assumes Ethereum consensus remains operational and secure.

---

# 4. Adversary Model

Potential adversaries may include:

- external attackers
- malicious insiders
- compromised signers
- phishing operators
- malware operators
- exploit developers
- infrastructure attackers

Potential adversary capabilities include:

- compromise of one Safe signer
- social engineering
- clipboard hijacking
- browser compromise
- malware infection
- malicious governance proposals
- calldata manipulation attempts
- smart contract exploit attempts

---

# 5. Governance Attack Surfaces

## Safe Governance Layer

Potential risks:

- signer compromise
- malicious signer collusion
- unsafe transaction signing
- operational mistakes

Mitigation:

- multisig threshold
- transaction review
- operational discipline

---

## Timelock Layer

Potential risks:

- malicious queued operations
- dangerous delay reductions
- upgrade abuse
- governance confusion attacks

Mitigation:

- mandatory delay
- public visibility
- cancellation capability
- self-call restrictions

---

## Token Upgrade Layer

Potential risks:

- malicious implementation upgrade
- storage corruption
- hidden upgrade logic
- initializer abuse

Mitigation:

- commit → approve gating
- upgrade validation
- delayed execution
- public visibility
- UUPS authorization checks

---

## Participation Infrastructure

Potential risks:

- reward abuse
- staking manipulation
- governance spam
- proposal coordination abuse

Mitigation depends on:

- contract validation
- governance review
- event monitoring
- operational oversight

---

# 6. Design-Level Mitigations

## 2-of-3 Safe

Prevents unilateral signer execution.

---

## Timelock Delay

Provides monitoring and response time before execution.

Current configuration:

- minimum delay: 172800 seconds (48 hours)
- grace period floor: 5184000 seconds (60 days)

---

## Operation Cancellation

Suspicious operations may be cancelled before execution using:

Timelock.cancel(operationId)

---

## Supply Cap Enforcement

MAX_SUPPLY is enforced directly in the token contract.

---

## Upgrade Commit / Approve Pipeline

Prevents instant upgrades without prior governance visibility.

---

## Timelock Self-Call Restrictions

Sensitive governance functions require scheduled self-calls.

Examples:

- setMinDelay(...)
- setGracePeriod(...)
- setGuardian(...)
- timelock upgrades

---

## Storage Validation

Operators should validate upgrade safety before execution.

Commands:

npm run validate:token
npm run validate:timelock

---

## Monitoring Infrastructure

Governance operations should be continuously monitored.

Relevant events:

- OperationScheduled
- OperationExecuted
- OperationCancelled
- Upgraded
- Paused
- Unpaused

---

# 7. Catastrophic Failure Conditions

The following scenarios represent protocol-level catastrophic risk.

## Two Safe Signers Compromised

Compromise or malicious collusion of two Safe signers may result in
governance takeover.

The timelock only provides response time.

---

## Critical Smart Contract Vulnerability

A severe exploit in token, timelock, vault, or governance contracts may
result in loss of control or assets.

---

## Severe Operational Error

Examples:

- incorrect calldata
- wrong target addresses
- unsafe upgrades
- dangerous parameter changes

---

## Monitoring Failure

If malicious governance operations are not detected during the timelock
window, harmful execution may occur.

---

# 8. Explicit Non-Goals

ATAMO does NOT claim or guarantee:

- decentralization guarantees
- censorship resistance guarantees
- immutable governance
- price stability
- investment returns
- protection from all smart-contract vulnerabilities

ATAMO is governance-controlled infrastructure software.

---

# 9. Residual Risk

Even with layered protections, residual risks remain:

- signer compromise
- governance abuse
- software vulnerabilities
- Ethereum-level failures
- operational mistakes
- dependency vulnerabilities

The protocol reduces risk but cannot eliminate it entirely.

---

# 10. Related Documentation

docs/SECURITY_MODEL.md
docs/SECURITY_ARCHITECTURE.md
docs/ASSUMPTIONS.md
docs/RISK_DISCLOSURES.md
docs/PROTOCOL_INVARIANTS.md
docs/SIGNER-COMPROMISE-PLAYBOOK.md
docs/MONITORING.md

---

# Final Principle

The ATAMO architecture intentionally sacrifices operational speed for:

- reviewability
- transparency
- delayed execution
- governance accountability
- reduced unilateral control risk

The timelock exists to create time for human detection and response.
