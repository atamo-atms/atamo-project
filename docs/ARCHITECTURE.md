# Architecture Overview

## Goals

- Remove single-key control
- Enforce time delay for privileged operations
- Maintain a simple, auditable surface area

------------------------------------------------------------------------

## Components

### 1) Safe (2-of-3 Multisig)

The Safe is the top-level administrator.  
It is the owner of the Timelock proxy.

------------------------------------------------------------------------

### 2) Timelock (Deliberation Period)

A UUPS upgradeable timelock contract controlled by Safe. It:

- Schedules operations with a minimum delay
- Executes operations only within a grace window
- Can batch execute multiple operations
- Can cancel operations if guardian is enabled
- Can update its own parameters only via scheduled self-call

------------------------------------------------------------------------

### 3) SecureToken (ATAMO)

A UUPS upgradeable ERC-20 token where:

- Owner is the Timelock proxy
- `mint`, `pause`, and `unpause` are restricted to the Timelock
- Upgrades are restricted by a commit/approve pipeline

------------------------------------------------------------------------

### 4) SecureTokenGovernance (Helper)

A non-upgradeable proposal recorder contract that:

- Only Safe can call to create proposal records
- Stores proposed calldata for timelock scheduling/execution
- Provides read helpers for Safe operators

------------------------------------------------------------------------

## Trust Boundaries

- Safe is the root authority
- Timelock enforces review delay and onchain traceability
- Token has no direct admin keys besides Timelock

------------------------------------------------------------------------

## Deployment Graph

    ATAMO Custodian Safe (2/3 Multisig)
            │
            ▼
    Timelock Proxy
            │
            ▼
    Timelock Implementation

    Timelock Proxy
            │
            ▼
    Token Proxy
            │
            ▼
    Token Implementation

    Governance Helper (optional, non-upgradeable)
