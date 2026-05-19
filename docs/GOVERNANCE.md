# ATAMO Governance

ATAMO uses a governance model based on:

- multisig operational control
- delayed execution enforcement
- public on-chain visibility
- explicit governance accountability
- separated participation coordination

ATAMO does not currently use unrestricted token-weighted execution
governance.

Instead, protocol execution authority is enforced through a Safe
multisig and a mandatory timelock layer.

---

# Governance Architecture

The production governance execution path is:

```text
ATAMO Custodian Safe
        ↓
TokenActionRecorder
        ↓
Timelock Proxy
        ↓
SecureToken Proxy
        ↓
SecureToken Implementation
```

Participation coordination path:

```text
Users
        ↓
ATMSParticipationVault
```

No externally owned account directly controls:

- token minting
- pausing
- upgrades
- timelock execution

---

# Governance Components

## ATAMO Custodian Safe

### Governance Root

```text
0xe3b72bdb899364ce86949746D31CCba5f384b949
```

Properties:

- 2-of-3 multisig threshold
- no single signer control
- root governance authority
- governance proposal approval

The Safe owns the Timelock.

The Safe does not directly execute token administrative functions.

---

## Timelock Proxy

### Governance Enforcement Layer

```text
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
```

## Timelock Implementation

```text
0xb0d8dc6a08Cb4F93a795c53867ac990C8ce4B0E0
```

Responsibilities:

- governance scheduling
- mandatory execution delays
- predecessor enforcement
- delayed rescheduling
- cancellation support
- governance execution

The Timelock owns the SecureToken proxy.

---

## SecureToken Proxy

### User-Facing ERC-20 Layer

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

## SecureToken Implementation

```text
0xD0E06380aF1927c5d929625406d7E9896a80C09c
```

Responsibilities:

- ERC-20 transfers
- minting
- pausing
- upgrade authorization
- supply-cap enforcement

All privileged functions are restricted to the Timelock.

---

## ATMSParticipationVault

### Participation and Coordination Layer

```text
0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4
```

Responsibilities:

- staking
- participation rights
- proposal coordination
- weighted support tracking
- penalty-funded rewards
- governance execution linking

Important:

The vault does not directly execute privileged token governance actions.

---

## TokenActionRecorder

### Governance Metadata Registry

```text
0xAA7152784479Ed53147A12514602968327c9965E
```

Responsibilities:

- governance proposal recording
- timelock execution metadata
- operation-id generation
- governance execution tracking

The recorder does not directly execute governance operations.

---

# Governance Decision Flow

Privileged governance actions follow this sequence:

```text
Proposal / Governance Action
        ↓
Safe multisig approval
        ↓
Timelock scheduling
        ↓
Mandatory delay
        ↓
Timelock execution
        ↓
On-chain state change
```

Every governance action is publicly observable on Ethereum Mainnet.

---

# Timelock Delay

Current governance delay floor:

```text
172800 seconds (48 hours)
```

Important properties:

- operations cannot execute instantly
- operations remain publicly visible before execution
- suspicious actions may be reviewed during delay period
- operations may be cancelled before execution

---

# Governance Actions

The following actions require Safe approval and timelock execution:

- mint tokens
- pause transfers
- unpause transfers
- upgrade SecureToken
- upgrade Timelock
- change timelock parameters
- modify guardian configuration
- execute governance-controlled protocol changes

No privileged action can execute immediately after approval.

---

# Governance Transparency

Governance activity is observable through:

- Safe transaction history
- Timelock events
- Etherscan
- governance execution records
- upgrade events
- mint events

Recommended monitored events include:

```text
OperationScheduled
OperationExecuted
OperationCancelled
OperationRescheduled
Upgraded(address)
Transfer(address(0), ...)
```

---

# Governance Participation Layer

ATAMO includes a governance-participation and staking layer through the
Participation Vault.

Participation features include:

- staking-based participation rights
- mature-stake requirements
- weighted proposal support
- proposal lifecycle tracking
- governance signaling
- execution-link coordination

Important distinction:

The participation layer coordinates governance visibility and support,
but does not directly execute privileged token governance actions.

---

# Participation Rights

Participation rights are based on mature active stake.

Key properties:

- immature stake does not grant participation rights
- support weight depends on reward-share calculations
- long-term staking increases weighting
- early unstaking may incur penalties

Participation is designed to encourage longer-term alignment.

---

# Governance Philosophy

ATAMO governance prioritizes:

- delayed authority
- operational accountability
- reviewable governance changes
- explicit governance actors
- public observability
- separation of execution authority

The system intentionally sacrifices governance speed in favor of:

- auditability
- transparency
- execution review
- operational safety

---

# Why ATAMO Does Not Use Direct Token Voting

ATAMO does not currently use unrestricted token-weighted execution
governance.

Reasons include concerns regarding:

- concentration of voting power
- anonymous governance capture
- rapid hostile governance acquisition
- governance manipulation by large holders

Instead, governance execution authority is operationally controlled
through identifiable multisig governance.

---

# Governance Security Properties

The governance architecture enforces:

- no direct single-key control
- multisig approval requirements
- delayed execution
- public governance visibility
- timelock-controlled upgrades
- timelock-controlled minting
- governance-operation traceability

These protections are enforced at the smart-contract level.

---

# Governance Risks

Governance risks may include:

- Safe signer compromise
- signer collusion
- unsafe upgrade approval
- operational-security failures
- governance-process failures

The timelock delay is intended to reduce execution risk but cannot
eliminate all governance risks.

---

# Governance Monitoring Recommendations

Users, exchanges, and observers are encouraged to monitor:

- Safe activity
- Timelock scheduling
- governance cancellations
- token upgrades
- mint events
- pause events

Continuous monitoring improves governance transparency.

---

# Related Documentation

Additional governance and security documentation:

```text
docs/ARCHITECTURE.md
docs/TIMELOCK.md
docs/MONITORING.md
docs/THREAT_MODEL.md
docs/UPGRADE_POLICY.md
docs/PROTOCOL_INVARIANTS.md
docs/SECURITY_MODEL.md
```
