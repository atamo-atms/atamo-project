# Upgrade Policy — ATAMO

This document defines the mandatory upgrade governance and storage
safety rules for the ATAMO protocol.

ATAMO uses upgradeable UUPS proxies controlled through a layered
governance system:

Safe Multisig → Timelock → Proxy → Implementation

No externally owned account (EOA) may directly execute production
upgrades.

---

# Core Principles

- Upgrades are exceptional events.
- Upgrades must be publicly reviewable before execution.
- Upgrades must preserve storage layout compatibility.
- Upgrade governance must remain timelock-enforced.
- Upgrade execution must remain multisig-controlled.
- All upgrade operations must be observable onchain before execution.

---

# Official Mainnet Production Addresses

## Governance

ATAMO Custodian Safe (2-of-3)

`0xe3b72bdb899364ce86949746D31CCba5f384b949`

---

## Timelock System

Timelock Proxy

`0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8`

Timelock Implementation

`0xb0d8dc6a08Cb4F93a795c53867ac990C8ce4B0E0`

---

## Token System

ATAMO Token Proxy

`0x38604c42c16e29BbFbc5479668453f18cB6cf335`

ATAMO Token Implementation

`0xD0E06380aF1927c5d929625406d7E9896a80C09c`

---

## Additional Governance Contracts

TokenActionRecorder

`0xAA7152784479Ed53147A12514602968327c9965E`

ATMSParticipationVault

`0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4`

---

# Verified Governance Ownership Chain

Expected production ownership chain:

Safe
↓
Timelock
↓
Token

Verified expectations:

- `Timelock.owner()` →
  `0xe3b72bdb899364ce86949746D31CCba5f384b949`
- `SecureToken.owner()` →
  `0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8`
- `SecureToken.timelock()` →
  `0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8`

Any configuration that breaks this chain should be treated as a
critical governance failure.

---

# Storage Layout Freeze Policy (Mandatory)

Upgradeable contracts must preserve storage layout compatibility.

The following rules are mandatory:

- Never reorder existing storage variables
- Never change the type of an existing storage variable
- Never remove existing storage variables
- Only append new storage variables
- Never increase a storage gap (`__gap`) during upgrades
- Preserve upgrade-safe inheritance order
- Preserve initializer ordering assumptions

Violating these rules can permanently corrupt proxy storage.

---

# Required Storage Validation

Before any upgrade:

- validate the new implementation against the production proxy
- confirm storage compatibility passes
- archive validation output with release records

If validation fails, the upgrade must not proceed.

---

# Storage Validation Commands

## Token validation

Run:

```bash
npm run validate:token
```

This validates the new SecureToken implementation against the production
token proxy:

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

---

## Timelock validation

Run:

```bash
npm run validate:timelock
```

This validates the new Timelock implementation against the production
timelock proxy:

```text
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
```

---

# Validation Scripts

Validation is performed by:

- `scripts/validateUpgradeToken.js`
- `scripts/validateUpgradeTimelock.js`

These checks help prevent storage corruption during upgrades.

---

# Protected Upgrade Pipeline

ATAMO upgrades follow a protected commit → approve → execute workflow.

Required process:

1. Deploy new implementation
2. Compile and validate storage layout
3. Generate commit hash
4. Schedule and execute `requestUpgrade(commitHash)`
5. Wait required timelock delay
6. Schedule and execute
   `approveUpgrade(newImplementation, secret, nonce)`
7. Schedule and execute
   `upgradeToAndCall(newImplementation, "0x")`

All steps require Safe approval and timelock execution.

---

# Commit Hash Construction

Upgrade commits should use:

```text
keccak256(abi.encode(newImplementation, secret, nonce))
```

Where:

- `newImplementation` = proposed implementation address
- `secret` = governance secret value
- `nonce` = unique governance nonce

Nonces must never be reused.

---

# Operational Requirements

All production upgrades must satisfy the following:

- Safe 2-of-3 approval required
- Timelock scheduling required
- Mandatory delay enforced
- Validation completed successfully
- Exact implementation bytecode archived
- Transaction hashes archived
- Governance ledger updated
- Upgrade calldata reviewed manually
- Release documentation updated

No emergency bypass or direct EOA-admin upgrade path may be used.

---

# Recommended Pre-Upgrade Checklist

Before proposing an upgrade:

- Confirm correct proxy address
- Confirm correct implementation address
- Confirm exact compiler version
- Run `npx hardhat compile`
- Run validation commands
- Review storage layout changes manually
- Verify ownership chain on mainnet
- Verify implementation bytecode
- Archive governance notes
- Archive transaction hashes
- Archive operation IDs
- Archive commit hash and nonce

---

# Timelock Enforcement Rules

Upgrade operations must remain delayed.

Expected production configuration:

- minimum delay = `172800 seconds` (48 hours)
- guardian = `address(0)`

Timelock parameter changes themselves must also be timelock-scheduled.

---

# Governance Transparency

Upgrade operations should remain publicly observable through:

## Timelock Events

- `OperationScheduled`
- `OperationExecuted`
- `OperationCancelled`

## Token Events

- `Upgraded`

Monitoring guidance:

- `docs/MONITORING.md`
- `docs/RUNBOOK.md`
- `docs/OPERATIONS.md`

---

# Post-Upgrade Verification

After execution:

Verify:

- proxy points to expected implementation
- ownership chain remains correct
- timelock values remain correct
- token state preserved
- balances preserved
- totalSupply unchanged unless intentionally modified
- pause state correct
- upgrade events emitted

Archive all verification output.

---

# Final Principle

ATAMO upgrades are intentionally slow, reviewable, and constrained.

The protocol prioritizes:

- governance transparency
- storage safety
- delayed authority
- auditability
- operational discipline

over rapid administrative control.
