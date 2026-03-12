# ATAMO Governance

ATAMO does not use token-based voting.

Instead, governance is operational governance enforced by a multisig
Safe and a time-delayed Timelock.

------------------------------------------------------------------------

## Governance Model

Administrative authority is structured as:

    2-of-3 Safe Multisig
            │
            ▼
    Timelock (Deliberation Period)
            │
            ▼
    ATAMO Token Proxy

No externally owned account (EOA) directly controls the token.

------------------------------------------------------------------------

## Decision Flow

All privileged actions follow this sequence:

1. Proposal is created
2. Safe (2-of-3) approves
3. Timelock schedules the operation
4. Mandatory delay passes (minimum 2 days)
5. Execution occurs onchain

Every step is publicly visible on Ethereum.

------------------------------------------------------------------------

## Actions That Require Governance

The following actions require multisig approval and timelock execution:

- Mint tokens
- Pause transfers
- Unpause transfers
- Upgrade token contract
- Upgrade timelock contract
- Change timelock parameters

No administrative action can occur instantly.

------------------------------------------------------------------------

## Why No Voting Token

Token-based voting systems can concentrate control among large holders.

ATAMO prioritizes:

- Accountability
- Transparency
- Traceable responsibility
- Identifiable governance actors

Signers are explicit operational actors rather than anonymous
token-weighted voters.

------------------------------------------------------------------------

## Governance Philosophy

ATAMO favors:

- Deliberate, reviewable changes
- Delayed authority instead of instant authority
- Clear separation of powers

Speed is intentionally sacrificed for security and auditability.
