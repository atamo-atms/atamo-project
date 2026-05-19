# TRUST_VERIFICATION_CHECKLIST.md — ATAMO

This checklist allows users, exchanges, auditors, and researchers to
verify the core security and governance properties of ATAMO directly
onchain.

The goal is simple:

**Verify the critical control chain and governance protections in under
a few minutes using public blockchain data.**

---

# Official Mainnet Addresses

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

## Additional Protocol Contracts

TokenActionRecorder

`0xAA7152784479Ed53147A12514602968327c9965E`

ATMSParticipationVault

`0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4`

---

# 1. Verify the Token Proxy

Open the ATAMO token proxy on Etherscan:

`0x38604c42c16e29BbFbc5479668453f18cB6cf335`

Open:

Contract → Read as Proxy

Confirm:

- `name()` = `ATAMO`
- `symbol()` = `ATMS`
- `decimals()` = `18`
- `owner()` = `0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8`
- `timelock()` = `0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8`

If true, the token is controlled by the timelock rather than by a
personal wallet.

---

# 2. Verify the Timelock Proxy

Open the timelock proxy on Etherscan:

`0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8`

Open:

Contract → Read as Proxy

Confirm:

- `owner()` =
  `0xe3b72bdb899364ce86949746D31CCba5f384b949`
- `minDelay()` = `172800`
- `gracePeriod()` = `5184000`
- `guardian()` =
  `0x0000000000000000000000000000000000000000`

If true, governance is controlled by the Safe and delayed by the
timelock.

---

# 3. Verify the Governance Control Chain

Expected control chain:

Safe
↓
Timelock
↓
Token

Verify:

- Timelock owner = Safe
- Token owner = Timelock
- Token timelock pointer = Timelock

If all values match, there is no direct externally owned account (EOA)
administrative path.

---

# 4. Verify Proxy Relationships

On Etherscan, confirm that both the token and timelock contracts are
recognized as proxies and linked to their implementations.

Expected implementation addresses:

## Timelock Implementation

`0xb0d8dc6a08Cb4F93a795c53867ac990C8ce4B0E0`

## Token Implementation

`0xD0E06380aF1927c5d929625406d7E9896a80C09c`

Users should always interact with the proxy contracts, not the
implementations.

---

# 5. Verify Contract Source Code

On Etherscan, confirm that implementation contracts display:

- Contract Source Code Verified
- correct compiler version
- correct optimizer settings
- correct EVM version

Reference documentation:

- `docs/DEPLOYMENT.md`
- `docs/BUILD.md`
- `docs/REPRODUCIBLE_BUILD.md`

Expected compiler configuration:

- Solidity: `0.8.22`
- Optimizer enabled
- Optimizer runs: `200`
- EVM version: `paris`

---

# 6. Verify No Single-Key Mint Path Exists

ATAMO does not expose unrestricted mint authority to any externally
owned account.

Minting occurs through:

`mintByTimelock(address,uint256)`

That function is restricted to the timelock governance path.

A normal wallet should not be able to mint successfully.

Additionally verify:

- totalSupply() cannot exceed MAX_SUPPLY
- minting requires timelock execution
- minting requires Safe approval

---

# 7. Verify Timelock Delay Enforcement

Governance actions cannot execute instantly.

Verify:

- privileged operations require scheduling
- execution before delay expiration reverts
- timelock self-calls are required for sensitive parameter changes

Expected minimum delay:

`172800 seconds (48 hours)`

Expected grace period:

`5184000 seconds (60 days)`

---

# 8. Verify Upgrade Governance

ATAMO uses a protected upgrade path.

Verify:

- upgrades are controlled by the timelock
- upgrades require multisig approval
- upgrades require delay before execution
- storage validation procedures exist

Validation commands:

```bash
npm run validate:token
npm run validate:timelock
```

Reference documentation:

- `docs/UPGRADE_POLICY.md`
- `TESTING.md`
- `docs/AUDIT_PREPARATION.md`

---

# 9. Verify Additional Governance Contracts

## TokenActionRecorder

Verify that the recorder contract:

- emits proposal-related events
- stores governance references
- does not directly control token ownership

Address:

`0xAA7152784479Ed53147A12514602968327c9965E`

---

## ATMSParticipationVault

Verify:

- staking and participation logic
- reward distribution rules
- governance interaction boundaries

Address:

`0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4`

---

# 10. Verify Security Documentation Exists

A serious repository should include security and operational
documentation.

ATAMO includes:

- `SECURITY.md`
- `TESTING.md`
- `docs/SECURITY_ARCHITECTURE.md`
- `docs/SECURITY_MODEL.md`
- `docs/THREAT_MODEL.md`
- `docs/PROTOCOL_INVARIANTS.md`
- `docs/UPGRADE_POLICY.md`
- `docs/RISK_DISCLOSURES.md`
- `docs/OPERATIONS.md`
- `docs/SIGNER-COMPROMISE-PLAYBOOK.md`

These documents make independent review easier.

---

# Quick Pass / Fail Summary

ATAMO passes the core trust checklist if:

- token owner = timelock
- timelock owner = Safe
- guardian = disabled
- minimum delay = 48 hours
- source code is verified
- proxy relationships are visible
- no direct EOA admin path exists
- upgrade governance is timelock-controlled

---

# Final Principle

The purpose of this checklist is not to ask users for blind trust.

The purpose is to make critical governance and security assumptions
independently verifiable using public blockchain data.
