# ATAMO System Architecture

This document describes the structural design of the ATAMO protocol,
including governance components, execution flow, and trust boundaries.

ATAMO is designed to remove traditional single-admin control commonly
found in ERC-20 tokens and replace it with a layered governance model
based on multisig consensus and enforced on-chain delays.

---

# Governance Architecture

<p align="center">
  <img src="architecture_diagram.svg" width="720">
</p>

The governance architecture follows a strict control chain:


ATAMO Custodian Safe (2-of-3 multisig)
↓
Timelock Proxy
↓
Timelock Implementation
↓
ATAMO Token Proxy
↓
Token Implementation


This structure ensures that no single private key can directly control
the token or execute administrative actions.

All privileged operations must pass through the timelock layer.

---

# Core Components

## 1. ATAMO Custodian Safe

The Safe multisig is the root governance authority.

Properties:

- Threshold: **2-of-3 signers**
- Prevents unilateral control by any individual signer
- Required for all administrative actions

The Safe **owns the Timelock proxy**, making it the only entity capable
of scheduling or executing privileged operations.

---

## 2. Timelock (Deliberation Period)

The timelock enforces a mandatory review period before governance
actions execute.

Responsibilities:

- schedule operations with enforced delay
- enforce a grace window for execution
- provide on-chain visibility of governance actions
- allow cancellation of scheduled operations (guardian optional)
- enforce self-governed parameter changes

Timelock parameters:


minDelay: 2 days
gracePeriod: 14 days
guardian: disabled


The timelock ensures that governance actions cannot execute immediately,
providing time for monitoring and external review.

---

## 3. ATAMO Token (SecureToken)

ATAMO is an upgradeable ERC-20 token implemented using the **UUPS proxy pattern**.

Security properties:

- owner is permanently set to the **Timelock proxy**
- minting restricted to the timelock
- pause/unpause restricted to the timelock
- upgrades restricted by a commit-approval pipeline

The token contract itself contains no externally accessible
administrative authority.

---

## 4. SecureTokenGovernance (Helper Contract)

`SecureTokenGovernance` is a non-upgradeable helper contract that
simplifies governance proposal management.

Functions:

- records governance proposals initiated by the Safe
- stores calldata intended for timelock execution
- provides read helpers for Safe operators
- improves transparency for governance actions

The helper contract **does not execute governance actions** and does not
possess administrative authority.

---

# Authority Boundaries

<p align="center">
  <img src="authority_boundaries_diagram.svg" width="760">
</p>

ATAMO separates responsibilities across distinct layers:

| Layer | Responsibility |
|------|---------------|
| Users | Interact with the ERC-20 token |
| Governance Control | Multisig decision making |
| Governance Enforcement | Timelock execution constraints |
| Token Logic | ERC-20 implementation |

This separation ensures that:

- users interact only with the token proxy
- governance authority is isolated from execution logic
- administrative privileges are constrained by the timelock

---

# Upgrade Governance Flow

<p align="center">
  <img src="upgrade_flow_diagram.svg" width="720">
</p>

Upgrades follow a multi-step governance pipeline.

Simplified flow:


Safe multisig approval
↓
Timelock scheduling
↓
Mandatory delay (review window)
↓
Execution via timelock
↓
upgradeTo / upgradeToAndCall


The upgrade process is additionally protected by an internal commit /
approval mechanism implemented in the token contract.

---

# Design Principles

ATAMO architecture is built around several guiding principles:

### Eliminate Single-Key Control
Administrative authority is distributed across multiple signers.

### Enforce Deliberation
All governance actions must pass through a timelock delay.

### Maintain Auditability
Every governance action is recorded onchain before execution.

### Minimize Privileged Surface Area
Token permissions are restricted exclusively to the timelock.

---

# Related Documents

Additional technical and security documentation:


docs/SECURITY_ARCHITECTURE.md
docs/SECURITY_MODEL.md
docs/THREAT_MODEL.md
docs/UPGRADE_POLICY.md
docs/REPRODUCIBLE_BUILD.md


These documents provide deeper analysis of security assumptions,
threat models, and operational procedures.