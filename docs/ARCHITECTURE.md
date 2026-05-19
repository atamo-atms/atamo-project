# ATAMO Architecture

This document describes the architectural design of the ATAMO protocol,
its governance layers, participation system, upgrade model, authority
boundaries, and security assumptions.

ATAMO is designed around a layered governance architecture composed of:

- Safe multisig governance
- timelock-enforced execution delays
- upgradeable proxy contracts
- participation-based proposal signaling
- proposal support and execution-link tracking
- governance metadata recording
- governance execution separation

The protocol intentionally separates:

- governance authorization
- governance recording
- governance enforcement
- participation coordination
- token execution logic

The primary architectural goal is:

> No single actor should be able to directly control token supply,
> upgrades, or privileged governance execution without passing through
> the enforced governance process.

---

# High-Level Architecture

<p align="center">
  <img src="./architecture_diagram.svg" alt="ATAMO Governance Architecture" width="900">
</p>

The deployed ATAMO architecture consists of the following layers:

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

Each layer has intentionally restricted authority and clearly separated
responsibilities.

---

# Core Components

| Component | Purpose |
|---|---|
| Safe Multisig | Root governance authority |
| TokenActionRecorder | Governance proposal/action metadata registry |
| Timelock Proxy | Governance delay enforcement and execution control |
| SecureToken Proxy | Canonical user-facing ERC-20 token |
| SecureToken Implementation | Token logic and upgrade authorization |
| ATMSParticipationVault | Participation, staking, support, and proposal registry |

---

# Governance Control Chain

The privileged governance execution chain is:

```text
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

The participation layer exists separately:

```text
Users
        ↓
ATMSParticipationVault
```

The vault tracks participation, support, proposal lifecycle,
and governance signaling but does not directly execute privileged
governance actions.

---

# Official Ethereum Mainnet Deployment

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

## SecureToken Proxy (ATMS)

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

Canonical user-facing token address.

## SecureToken Implementation

```text
0xD0E06380aF1927c5d929625406d7E9896a80C09c
```

## ATMSParticipationVault

```text
0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4
```

## TokenActionRecorder

```text
0xAA7152784479Ed53147A12514602968327c9965E
```

---

# Safe Multisig

The ATAMO Custodian Safe acts as the root governance authority.

Properties:

- 2-of-3 multisignature threshold
- no single signer can unilaterally execute privileged actions
- governance actions require multisig approval
- governance execution passes through the timelock
- governance actions remain publicly visible before execution

The Safe does not directly mint tokens or directly bypass the timelock.

Its role is governance authorization.

---

# TokenActionRecorder

The `TokenActionRecorder` contract stores governance proposal metadata
and execution parameters associated with Safe-approved actions.

Responsibilities include:

- recording governance proposal metadata
- recording timelock execution parameters
- recording mint proposals
- recording pause/unpause proposals
- recording upgrade proposals
- exposing deterministic timelock operation identifiers

The recorder does not execute governance actions itself.

Execution still requires:

- timelock scheduling
- timelock delay enforcement
- timelock execution

---

# Timelock Contract

The timelock enforces mandatory governance delays between approval
and execution.

Responsibilities:

- scheduling operations
- enforcing minimum delays
- enforcing predecessor dependencies
- supporting cancellation
- supporting delayed rescheduling
- exposing pending governance operations publicly

Key deployment properties:

| Parameter | Value |
|---|---|
| Minimum Delay | 48 hours |
| Grace Period | 60 days |
| Governance Owner | Safe Multisig |
| Guardian | Configurable |

---

# Timelock Security Properties

The timelock prevents immediate privileged execution.

Important properties:

- operations cannot execute before ETA
- operations can expire
- operations can be cancelled
- predecessor dependencies are enforced
- rescheduling can only delay further
- timelock parameter changes require timelock self-call
- timelock upgrades require successful timelock self-execution

This prevents direct external upgrade authorization.

---

# SecureToken Proxy

The ATMS token is deployed as a UUPS upgradeable proxy.

The proxy:

- exposes the ERC-20 interface
- delegates logic to the implementation
- preserves storage across upgrades
- enables governance-controlled upgrades

Users, exchanges, wallets, explorers, and integrations should interact
with the proxy contract rather than the implementation contract.

Canonical token address:

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

---

# SecureToken Implementation

The implementation contract contains the token logic and governance
restrictions.

Responsibilities include:

- ERC-20 transfers
- minting
- pausing
- upgrade authorization
- timelock enforcement
- supply-cap enforcement

Important security properties:

- minting is timelock-only
- pausing is timelock-only
- upgrades require:
  - timelock-controlled execution
  - explicit upgrade approval
  - implementation matching
  - UUPS authorization
- ownership renouncement is disabled
- total supply is capped on-chain

---

# Upgrade Governance Flow

## SecureToken Upgrade Flow

<p align="center">
  <img src="./upgrade_flow_diagram_token.svg" alt="ATAMO SecureToken Upgrade Flow" width="900">
</p>

SecureToken upgrades follow a multi-step governance process:

```text
requestUpgrade(commitHash)
        ↓
mandatory timelock delay
        ↓
approveUpgrade(newImplementation, secret, nonce)
        ↓
upgradeTo(newImplementation)
or
upgradeToAndCall(newImplementation, data)
```

Upgrade requirements include:

- Safe multisig approval
- timelock scheduling
- timelock execution
- matching upgrade approval
- matching implementation authorization
- valid nonce progression
- commit validation

This process prevents silent or immediate upgrades.

---

## Timelock Upgrade Flow

<p align="center">
  <img src="./upgrade_flow_diagram_timelock.svg" alt="ATAMO Timelock Upgrade Flow" width="900">
</p>

Timelock upgrades require successful timelock self-execution.

This ensures:

- upgrades cannot bypass governance delay
- upgrades cannot bypass timelock authorization
- governance changes remain publicly visible before execution

---

# Participation Layer

The `ATMSParticipationVault` functions as the participation and proposal
registry layer of the protocol.

Responsibilities include:

- staking
- stake-lot tracking
- proposal creation
- proposal support tracking
- participation-right validation
- execution-link tracking
- governance signaling
- penalty-funded rewards

The vault does not directly execute privileged governance actions.

Instead, it functions as:

- a participation registry
- a support-weight registry
- a governance coordination layer
- a public proposal-tracking system

---

# Participation Rights

Participation rights depend on mature stake.

Properties:

- immature stake does not grant participation rights
- mature stake is required for proposal participation
- support weight depends on reward-share accounting
- staking duration affects reward multipliers
- early unstaking may incur penalties

The vault separates participation legitimacy from raw token ownership.

---

# Proposal Lifecycle

The vault supports a structured proposal lifecycle.

Typical lifecycle:

```text
Proposal Created
        ↓
Support Collection
        ↓
Support Threshold Reached
        ↓
Finalization
        ↓
Execution Link Tracking
        ↓
Executed / Cancelled / Expired
```

The vault records governance history and proposal support but does not
directly execute token governance actions.

---

# Authority Boundaries

<p align="center">
  <img src="./authority_boundaries_diagram.svg" alt="ATAMO Authority Boundaries" width="900">
</p>

The protocol intentionally separates authority across layers.

| Layer | Responsibility |
|---|---|
| Users | Hold and transfer ATMS |
| Participation Layer | Proposal creation and support |
| Governance Authorization | Safe multisig approval |
| Governance Recording | TokenActionRecorder metadata |
| Governance Enforcement | Timelock delay and execution |
| Token Logic | SecureToken implementation |

This separation reduces concentration of control and minimizes direct
single-path authority.

---

# Security Properties

The architecture enforces the following properties:

- no direct single-admin mint authority
- multisig approval required for privileged actions
- mandatory timelock delay before execution
- public visibility of governance actions
- upgrade authorization restricted by governance
- timelock self-governed parameter changes
- participation separated from execution authority
- proposal tracking separated from execution logic
- implementation contracts separated from user-facing proxy addresses

These properties are enforced at the smart-contract level.

---

# Trust Model

Users interacting with ATAMO rely on the following assumptions:

- Ethereum Mainnet executes deterministically
- Safe signer private keys remain secure
- multisig threshold remains correctly configured
- timelock ownership remains assigned to the Safe
- SecureToken ownership remains assigned to the timelock
- deployed bytecode matches published source code
- release artifacts remain authentic and verifiable

Compromise of sufficient Safe signers may permit malicious governance
actions after the mandatory timelock delay.

---

# Relationship Between Layers

The architecture intentionally distinguishes:

| Layer | Purpose |
|---|---|
| Participation | Community signaling and support |
| Governance Authorization | Safe multisig approval |
| Governance Recording | Proposal/action metadata |
| Governance Enforcement | Timelock execution control |
| Token Logic | ERC-20 and upgradeable functionality |

This separation prevents participation mechanisms from directly bypassing
governance execution controls.

---

# Relationship to Other Documentation

This document describes the structural architecture of the protocol.

Related documentation:

| Document | Purpose |
|---|---|
| `SECURITY_ARCHITECTURE.md` | Detailed security architecture |
| `SECURITY_MODEL.md` | Formal security assumptions |
| `THREAT_MODEL.md` | Adversarial analysis |
| `PROTOCOL_INVARIANTS.md` | Required protocol invariants |
| `UPGRADE_POLICY.md` | Upgrade governance rules |
| `MONITORING.md` | Operational monitoring guidance |
| `TIMELOCK.md` | Timelock behavior and guarantees |
| `GOVERNANCE.md` | Governance participation process |
| `TESTING.md` | Testing and invariant coverage |

For the documentation index see:

```text
docs/INDEX.md
```