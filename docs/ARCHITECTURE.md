# ATAMO Architecture

This document describes the architectural design of the ATAMO protocol and the governance mechanisms that enforce its security model.

ATAMO is designed to eliminate unilateral administrative control by enforcing a layered governance system composed of:

- Safe multisig governance
- a mandatory timelock delay
- upgradeable proxy contracts

The goal is to ensure that **no single actor can directly control token supply, upgrades, or protocol configuration.**

------------------------------------------------------------------------

## Governance Control Chain

<p align="center">
  <img src="architecture_diagram.svg" alt="ATAMO Governance Architecture">
</p>

The ATAMO protocol uses the following governance control chain:

Safe Multisig → Timelock Proxy → Token Proxy → Token Implementation

### Safe Multisig

The **ATAMO Custodian Safe** acts as the root governance authority.

Properties:

- 2-of-3 signer threshold
- no single signer can execute privileged actions
- proposals must be approved by multiple custodians

The multisig does **not** directly control the token contract.

All privileged actions must pass through the timelock.

------------------------------------------------------------------------

### Timelock Contract

The timelock enforces the **deliberation period** between governance approval and execution.

Responsibilities:

- schedule governance operations
- enforce a minimum delay before execution
- provide public visibility of pending actions

Key properties:

| Parameter | Value |
|---|---|
| Minimum Delay | 48 hours |
| Grace Period | 14 days |
| Guardian | Disabled |

The timelock ensures that governance actions cannot execute immediately after approval.

------------------------------------------------------------------------

### Token Proxy

The ATAMO token is deployed as a **UUPS upgradeable proxy**.

The proxy:

- exposes the ERC‑20 interface to users
- delegates execution to the implementation contract
- allows upgrades through governance

Users interact with the proxy contract, not the implementation.

------------------------------------------------------------------------

### Token Implementation

The implementation contract contains the ERC‑20 logic and governance‑controlled functionality.

Responsibilities:

- token transfers
- minting
- governance hooks
- upgrade authorization

All privileged actions are restricted to the timelock governance path.

------------------------------------------------------------------------

## Upgrade Governance Flow

<p align="center">
  <img src="upgrade_flow_diagram.svg" alt="ATAMO Upgrade Governance Flow">
</p>

Upgrades follow a multi‑step governance process:

1. Safe multisig approves a governance proposal
2. the proposal is scheduled in the timelock
3. a mandatory delay allows public review
4. the timelock executes the upgrade

Example upgrade operations:

upgradeTo(newImplementation)

upgradeToAndCall(newImplementation, data)

This process prevents silent or immediate upgrades.

------------------------------------------------------------------------

## Authority Boundaries

<p align="center">
  <img src="authority_boundaries_diagram.svg" alt="ATAMO Authority Boundaries">
</p>

The protocol separates authority into distinct layers.

| Layer | Responsibility |
|---|---|
| Users | interact with the ERC‑20 token |
| Governance Control | multisig signers approve actions |
| Governance Enforcement | timelock enforces delay |
| Token Logic | upgradeable implementation contract |

This separation prevents any single layer from controlling the entire system.

------------------------------------------------------------------------

## Governance Security Properties

The architecture enforces the following security properties:

- no private admin key
- multisig approval required for privileged actions
- mandatory delay before execution
- publicly observable governance operations
- upgradeability controlled through governance

These properties are enforced at the smart‑contract level and can be independently verified onchain.

------------------------------------------------------------------------

## Relationship to Other Documentation

This document describes the **structural architecture** of the protocol.

Related documentation:

| Document | Purpose |
|---|---|
| SECURITY_ARCHITECTURE.md | detailed security design |
| SECURITY_MODEL.md | formal security assumptions |
| THREAT_MODEL.md | adversarial analysis |
| PROTOCOL_INVARIANTS.md | invariants enforced by contracts |
| UPGRADE_POLICY.md | governance upgrade rules |
| MONITORING.md | operational monitoring guidance |

For a complete documentation map see:

docs/INDEX.md
