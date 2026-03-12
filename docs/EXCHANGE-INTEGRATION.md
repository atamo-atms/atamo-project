# ATAMO (ATMS) — Exchange Integration Overview

This document provides technical information for centralized exchanges
and custodial integrators.

------------------------------------------------------------------------

## Basic Information

| Field      | Value            |
|------------|------------------|
| Token Name | ATAMO            |
| Symbol     | ATMS             |
| Network    | Ethereum Mainnet |
| Standard   | ERC-20           |
| Decimals   | 18               |

**Token Contract (Proxy Address):**

`0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`

------------------------------------------------------------------------

## Contract Type

ATAMO uses an **ERC-20 upgradeable UUPS proxy architecture**.

- The user-facing token address (proxy) never changes.
- Upgrades replace the implementation behind the proxy.
- No token migration is required for users or exchanges.

Exchanges must integrate **only the proxy address**.

------------------------------------------------------------------------

## Ownership & Control

The token is not owned by an externally owned account (EOA).

Ownership chain:

    2-of-3 Safe Multisig
            │
            ▼
    Timelock (Deliberation Period)
            │
            ▼
    Token Proxy

- The Safe multisig owns the Timelock.
- The Timelock owns the Token Proxy.
- The multisig cannot directly call token admin functions.
- All privileged actions must pass through the timelock.

------------------------------------------------------------------------

## Administrative Functions

The following functions exist but are timelock-protected:

- `mintByTimelock(address,uint256)`
- `pause()`
- `unpause()`
- `upgradeTo()`

All administrative actions require:

1. Multisig approval (2-of-3)
2. Timelock scheduling
3. Mandatory waiting period
4. On-chain execution

**Minimum delay:** 2 days

Administrative actions cannot occur instantly.

------------------------------------------------------------------------

## Supply

Maximum supply enforced by contract:

**200,000,000 ATAMO**

- Minting is capped.
- Total supply cannot exceed the hard-coded maximum.

------------------------------------------------------------------------

## Upgrade Process

Upgrade pipeline:

1. Commit upgrade hash
2. Wait required delay
3. Approve upgrade
4. Execute upgrade via timelock

Upgrades are:

- Publicly visible before execution
- Time-delayed
- Multisig-controlled
- Storage-validated before execution

Validation commands used by operators:

```bash
npm run validate:token
npm run validate:timelock
```

------------------------------------------------------------------------

## Token Mechanics

ATAMO has:

- No blacklist
- No transfer fees
- No trading tax
- No rebasing
- No auto-burn
- No reflection mechanics

It behaves as a standard ERC-20 token.

------------------------------------------------------------------------

## Deposits & Withdrawals

Exchanges should integrate using the proxy address only:

`0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`

No wrapper contracts are required.

------------------------------------------------------------------------

## Risk Notes

- The contract is upgradeable but time-delayed.
- No EOA admin key exists.
- All upgrades are publicly visible before execution.
- Multisig compromise (2-of-3) would represent governance control
  risk.

Exchanges are encouraged to monitor:

- Timelock `OperationScheduled` events
- Token upgrade events
