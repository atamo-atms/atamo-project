# Upgrade Policy

## Principles
- Upgrades are exceptional events.
- Upgrades must be reviewable onchain before they happen.
- Upgrades must preserve storage layout compatibility.
- The production control chain is: **Safe → Timelock proxy → Token proxy**.

## Mainnet Production Addresses

- **Safe (owner of Timelock):** `0xe3b72bdb899364ce86949746D31CCba5f384b949`
- **Timelock proxy:** `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`
- **Token proxy:** `0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`

Verified onchain:
- `Timelock.owner()` → `0xe3b72bdb899364ce86949746D31CCba5f384b949`
- `SecureToken.owner()` → `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`
- `SecureToken.timelock()` → `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`

## Storage Layout Freeze Policy (Mandatory)

Rules:
- **Never reorder existing storage variables**
- **Never change the type of an existing storage variable**
- **Never remove storage variables**
- **Only append new storage variables**
- **Never increase a storage gap (`__gap`) in an upgrade**
- **Maintain upgrade-safe inheritance order**

Required checks before any upgrade:
- Run a storage layout validation using Hardhat/OpenZeppelin upgrades tooling.
- Validate the **Token** upgrade against the **Token proxy**.
- Validate the **Timelock** upgrade against the **Timelock proxy**.
- If any check fails, the upgrade must not proceed.

## Storage Layout Validation

Before executing any upgrade, the new implementation must pass a storage layout compatibility check.

### Token validation

Run:

```bash
npm run validate:token
```

This validates the new `SecureToken` implementation against the production token proxy:

```text
0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82
```

### Timelock validation

Run:

```bash
npm run validate:timelock
```

This validates the new `Timelock` implementation against the production timelock proxy:

```text
0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e
```

### Validation scripts

Validation is performed by:

- `scripts/validateUpgradeToken.js`
- `scripts/validateUpgradeTimelock.js`

These checks ensure that a new implementation does not introduce storage layout corruption.

## Allowed Upgrade Path

1. Deploy new implementation (`SecureTokenV2`, etc.)
2. Validate storage layout compatibility:
   - `npm run validate:token` for token upgrades
   - `npm run validate:timelock` for timelock upgrades
3. Create commit hash:
   - `keccak256(abi.encode(newImplementation, secret, nonce))`
4. Schedule and execute `requestUpgrade(commitHash)` via Timelock
5. After the required delay, schedule and execute `approveUpgrade(newImplementation, secret, nonce)` via Timelock
6. Schedule and execute `upgradeToAndCall(newImplementation, "0x")` via Timelock

## Operational Requirements

- All upgrade steps require Safe 2/3 approval.
- All upgrade steps must be visible onchain before execution through the Timelock.
- All steps must be documented, including transaction hashes.
- Storage layout must be validated before proposing the upgrade.
- The exact implementation bytecode and source to be deployed should be recorded before upgrade execution.
- No emergency shortcut or direct EOA-admin upgrade path should be used.

## Recommended Pre-Upgrade Checklist

- Confirm the correct proxy address for the contract being upgraded.
- Confirm the correct validation script is being used.
- Run `npm run compile`
- Run `npm run validate:token` or `npm run validate:timelock`
- Review ownership chain on mainnet:
  - `Timelock.owner()`
  - `SecureToken.owner()`
  - `SecureToken.timelock()`
- Archive implementation address, transaction hashes, commit hash, nonce, and review notes.
