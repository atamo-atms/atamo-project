# ATAMO (ATMS) — Technical Specification

# Overview

ATAMO is a governance-controlled ERC-20 infrastructure system deployed
on Ethereum Mainnet.

The protocol combines:

- Safe multisig governance
- timelock-delayed privileged execution
- upgradeable UUPS proxy contracts
- participation and proposal infrastructure
- governance action recording

Primary governance chain:

2-of-3 Safe
↓
Timelock Proxy
↓
ATAMO Token Proxy
↓
Token Implementation

Core security principle:

No single private key can directly control the token.

---

# Mainnet Deployment Addresses

## ATAMO Custodian Safe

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

# Contract Set

## Timelock.sol

Upgradeable timelock governance enforcement contract.

Architecture:

- UUPS proxy
- separate implementation contract
- Safe-owned governance layer

Responsibilities:

- operation scheduling
- execution delay enforcement
- operation cancellation
- governance execution
- parameter governance
- upgrade governance enforcement

---

## SecureToken.sol

Upgradeable ERC-20 token implementation.

Architecture:

- UUPS proxy
- separate implementation contract
- timelock-owned governance

Responsibilities:

- ERC-20 token logic
- capped supply enforcement
- governance-controlled minting
- pause functionality
- upgrade authorization
- timelock enforcement

---

## TokenActionRecorder.sol

Non-upgradeable governance action recording contract.

Responsibilities:

- proposal recording
- metadata tracking
- governance event indexing
- participation visibility

---

## ATMSParticipationVault.sol

Participation and staking infrastructure contract.

Responsibilities:

- staking
- staking lot management
- reward accounting
- proposal participation
- proposal support coordination
- governance participation infrastructure

---

# ERC-20 Compliance

SecureToken implements OpenZeppelin ERC20Upgradeable.

Key inherited standards:

- ERC20Upgradeable
- ERC20BurnableUpgradeable
- ERC20PausableUpgradeable
- OwnableUpgradeable
- UUPSUpgradeable

The user-facing token is the proxy contract:

0x38604c42c16e29BbFbc5479668453f18cB6cf335

---

# Token Metadata

## Name

ATAMO

## Symbol

ATMS

## Decimals

18

## Human Unit

ATMS

## Base Unit

STILL

1 STILL = 10^-18 ATMS

---

# Supply Cap

Hard-coded maximum supply:

200,000,000 ATMS

Enforced internally as:

MAX_SUPPLY * 10**decimals()

Formal invariant:

totalSupply() <= MAX_SUPPLY

The cap is enforced on-chain and cannot be bypassed through standard
minting functions.

---

# Minting

## Function

mintByTimelock(address to, uint256 amount)

## Rules

- only timelock may call
- minting blocked while paused
- minting reverts above MAX_SUPPLY
- minting requires governance scheduling
- minting requires Safe approval

Minting path:

Safe
→ Timelock.schedule(...)
→ Delay
→ Timelock.execute(...)
→ mintByTimelock(...)

---

# Pause System

## Functions

pause()

unpause()

## Rules

- only timelock may call
- pause state affects transfers and minting
- governance-controlled execution only

Pause capability exists as an emergency protection mechanism.

---

# Upgrade System

ATAMO uses the UUPS upgradeable proxy pattern.

## Upgrade Pipeline

### Step 1 — Commit Upgrade

requestUpgrade(commitHash)

Requirements:

- only timelock
- no active pending upgrade
- governance-controlled

---

### Step 2 — Delay Window

Upgrade approval must occur:

- after proposal delay
- before proposal expiry

---

### Step 3 — Approve Upgrade

approveUpgrade(newImplementation, secret, nonce)

Requirements:

- commit hash must match
- nonce validation required
- governance-controlled execution

---

### Step 4 — Execute Upgrade

upgradeTo(...)
or
upgradeToAndCall(...)

Requirements:

- approval flow completed
- timelock execution required
- UUPS authorization enforced

---

# Upgrade Security Properties

Protections include:

- multisig governance approval
- timelock-delayed execution
- commit → approve gating
- upgrade nonce protection
- storage layout validation
- public visibility before execution

Validation commands:

npm run validate:token
npm run validate:timelock

---

# Timelock Operation Model

The timelock stores governance operations containing:

- target
- calldata
- predecessor
- salt
- executeAfter
- executeBefore
- executed state
- cancelled state

Operations are identified through operation hashes.

---

# Timelock Parameters

## Minimum Delay

172800 seconds (48 hours)

## Grace Period Floor

5184000 seconds (60 days)

## Guardian

Disabled by default:

address(0)

---

# Timelock Self-Call Restrictions

Sensitive timelock functions require self-call governance execution.

Examples:

- setMinDelay(...)
- setGracePeriod(...)
- setGuardian(...)
- timelock upgrades

These operations must target the timelock proxy itself and pass through
scheduled governance execution.

---

# Ownership Structure

## Safe Owns Timelock

Timelock.owner()
==
0xe3b72bdb899364ce86949746D31CCba5f384b949

## Timelock Owns Token

SecureToken.owner()
==
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8

This prevents direct externally owned account control.

---

# Governance Visibility

Important governance events include:

## Timelock Events

- OperationScheduled
- OperationExecuted
- OperationCancelled

## Token Events

- Upgraded
- Paused
- Unpaused
- Transfer (mint events)

## Participation Events

- staking events
- proposal support events
- reward events
- governance participation events

---

# Security Invariants

Critical protocol invariants include:

- no direct EOA token ownership
- timelock-controlled privileged execution
- capped token supply
- multisig-controlled governance
- delayed privileged execution
- storage-layout compatibility across upgrades

Violating these invariants represents protocol-level failure.

---

# Related Documentation

docs/ARCHITECTURE.md
docs/SECURITY_ARCHITECTURE.md
docs/SECURITY_MODEL.md
docs/PROTOCOL_INVARIANTS.md
docs/UPGRADE_POLICY.md
docs/DEPLOYMENT.md
