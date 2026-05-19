# ATAMO (ATMS) — Exchange Integration Overview

This document provides technical integration guidance for:

- centralized exchanges
- custodial platforms
- custodial wallets
- payment processors
- institutional integrators
- blockchain infrastructure providers

The purpose of this document is to describe:

- token behavior
- governance architecture
- upgradeability
- operational risks
- integration requirements
- monitoring recommendations

---

# Basic Token Information

| Field | Value |
|---|---|
| Token Name | ATAMO |
| Symbol | ATMS |
| Network | Ethereum Mainnet |
| Standard | ERC-20 |
| Decimals | 18 |
| Upgradeability | UUPS Proxy |

---

# Canonical User-Facing Token Address

## SecureToken Proxy (Official Token Address)

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

Exchanges and custodial systems should integrate only this address.

Users should never interact with implementation contracts directly.

---

# Contract Architecture

ATAMO uses a UUPS upgradeable proxy architecture.

The production governance path is:

```text
ATAMO Custodian Safe
        ↓
Timelock Proxy
        ↓
SecureToken Proxy
        ↓
SecureToken Implementation
```

Important properties:

- the proxy address remains stable
- upgrades replace implementation logic
- user balances remain at the proxy
- no token migration is required after upgrades

---

# Governance Architecture

## Governance Root

### ATAMO Custodian Safe

```text
0xe3b72bdb899364ce86949746D31CCba5f384b949
```

Properties:

- 2-of-3 multisig threshold
- no single signer can execute privileged actions
- governance actions require multisig approval

---

# Timelock Governance Layer

## Timelock Proxy

```text
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
```

## Timelock Implementation

```text
0xb0d8dc6a08Cb4F93a795c53867ac990C8ce4B0E0
```

The Timelock contract:

- schedules governance actions
- enforces execution delay
- enforces predecessor dependencies
- supports cancellation
- controls token ownership

The Safe does not directly control token admin functions.

All privileged actions must pass through the Timelock.

---

# SecureToken Deployment

## SecureToken Proxy

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

## SecureToken Implementation

```text
0xD0E06380aF1927c5d929625406d7E9896a80C09c
```

---

# Administrative Functions

The following privileged functions exist and are timelock-protected:

```text
mintByTimelock(address,uint256)
pause()
unpause()
requestUpgrade(bytes32)
approveUpgrade(address,string,uint256)
upgradeTo(address)
upgradeToAndCall(address,bytes)
```

Administrative actions require:

1. Safe multisig approval
2. Timelock scheduling
3. Mandatory delay
4. On-chain execution

---

# Timelock Delay

Current minimum delay floor:

```text
172800 seconds (48 hours)
```

Governance actions cannot execute immediately after approval.

This delay provides time for:

- public visibility
- monitoring
- risk review
- exchange response procedures

---

# Supply Properties

## Maximum Supply

```text
200,000,000 ATMS
```

Properties:

- supply cap enforced on-chain
- minting restricted to Timelock
- no uncapped minting path exists

Mint entry point:

```text
mintByTimelock(address,uint256)
```

---

# Token Mechanics

ATAMO behaves as a standard ERC-20 token.

Current properties:

- no blacklist
- no transfer fees
- no trading tax
- no rebasing
- no reflection mechanics
- no auto-burn
- no forced-transfer mechanism

Standard ERC-20 transfers are supported.

---

# Pausing Behavior

The token includes pausing capability.

Pause authority:

```text
Timelock only
```

Properties:

- pausing requires delayed governance execution
- pausing cannot occur instantly
- pause events are publicly visible

Exchanges should monitor:

```text
Paused(address)
Unpaused(address)
```

events.

---

# Upgradeability

ATAMO uses the UUPS proxy standard.

The proxy address remains constant during upgrades.

Upgrades replace implementation logic behind the proxy.

No token migration should be required.

---

# Upgrade Governance Process

SecureToken upgrades follow:

```text
requestUpgrade(commitHash)
        ↓
mandatory delay
        ↓
approveUpgrade(newImplementation, secret, nonce)
        ↓
upgradeTo(newImplementation)
or
upgradeToAndCall(newImplementation, data)
```

Additional protections include:

- explicit upgrade approval
- implementation validation
- commit verification
- nonce enforcement
- timelock-only authorization

---

# Upgrade Validation

Operators validate upgrades before deployment.

Validation commands:

```bash
npm run validate:token
npm run validate:timelock
```

Validation includes:

- storage-layout checks
- proxy compatibility checks
- upgrade-safety validation

---

# Participation Layer

ATAMO includes a participation and staking layer.

## ATMSParticipationVault

```text
0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4
```

The vault provides:

- staking
- participation rights
- weighted proposal support
- governance coordination
- penalty-funded rewards

Important:

The vault does not directly execute token governance operations.

Exchange integrations generally do not require interaction with the
vault.

---

# Governance Action Registry

## TokenActionRecorder

```text
0xAA7152784479Ed53147A12514602968327c9965E
```

The recorder stores governance execution metadata and timelock execution
parameters.

This contract is informational and governance-coordination related.

Exchanges generally do not require direct integration with this contract.

---

# Deposits and Withdrawals

Integrations should use only the SecureToken proxy address:

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

No wrapper contracts are required.

No special transfer hooks are required for standard ERC-20 integration.

---

# Recommended Monitoring

Exchanges and custodians are encouraged to monitor:

## Timelock Events

```text
OperationScheduled
OperationExecuted
OperationCancelled
OperationRescheduled
```

## Upgrade Events

```text
Upgraded(address)
UpgradeRequested(...)
UpgradeApproved(...)
```

## Mint Events

```text
Transfer(address(0), ...)
```

## Pause Events

```text
Paused(address)
Unpaused(address)
```

---

# Governance Risk Notes

Important governance risks include:

- multisig signer compromise
- unsafe upgrades
- governance-process compromise
- operational-security failures

However:

- no single EOA controls the protocol
- governance actions are delayed
- governance actions are publicly visible before execution

---

# Recommended Exchange Verification

Before integration, exchanges should verify:

| Property | Expected |
|---|---|
| Token name | ATAMO |
| Token symbol | ATMS |
| Token owner | Timelock Proxy |
| Timelock owner | Safe Multisig |
| Safe threshold | 2-of-3 |

Recommended verification sources:

- Etherscan
- verified source code
- signed release manifests
- deployment records

---

# Release Verification

ATAMO publishes signed release-verification artifacts intended to support
independent verification by exchanges, custodians, wallets, auditors,
security researchers, and infrastructure providers.

Official release artifacts for v1.0.0 are stored under:

```text
releases/v1.0.0/
```

Official release integrity files include:

```text
deployment-manifest.mainnet.json
deployment-records-full.mainnet.json
ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt

SHA256SUMS
SHA256SUMS.asc

ATAMO_RELEASE_PGP_PUBLIC_KEY.asc
```

The signed checksum manifest cryptographically defines the official
release artifact set.

---

## Canonical Release References

| Item | Value |
|---|---|
| Release Version | v1.0.0 |
| Ethereum Network | Ethereum Mainnet |
| Chain ID | 1 |
| Canonical Token Address | 0x38604c42c16e29BbFbc5479668453f18cB6cf335 |
| Signed Git Tag | `v1.0.0` |

---

## Verify Signed Git Tag

Verify the canonical release tag:

```bash
git tag -v v1.0.0
```

Expected result:

```text
gpg: Good signature from ...
```

---

## Verify Signed Checksum Manifest

Verify the detached checksum signature:

```bash
gpg --verify releases/v1.0.0/SHA256SUMS.asc releases/v1.0.0/SHA256SUMS
```

Expected result:

```text
gpg: Good signature from ...
```

---

## Verify Release Artifact Checksums

Verify release integrity:

```bash
sha256sum -c releases/v1.0.0/SHA256SUMS
```

Expected result:

```text
releases/v1.0.0/deployment-manifest.mainnet.json: OK
releases/v1.0.0/deployment-records-full.mainnet.json: OK
releases/v1.0.0/ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt: OK
```

---

## Release Signing Fingerprint

Official ATAMO release signing fingerprint:

```text
7FF6 8D4A 2A54 F8CC 8641 E880 A4C7 575F 79C4 E1AC
```

Compact fingerprint:

```text
7FF68D4A2A54F8CC8641E880A4C7575F79C4E1AC
```

Exchanges and custodians should verify that imported release-signing
keys match the official fingerprint before trusting signatures.

---

## Recommended Exchange Verification Workflow

Recommended exchange-side verification procedure:

```text
Verify signed Git tag
        ↓
Verify PGP fingerprint
        ↓
Verify SHA256SUMS signature
        ↓
Verify release artifact hashes
        ↓
Verify deployed contract addresses
        ↓
Verify proxy/implementation relationships
        ↓
Verify Etherscan source verification
```

---

## Canonical Token Notice

The canonical user-facing ATMS token contract is the SecureToken proxy:

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

Implementation contracts are not user-facing token contracts and should
not be integrated as ERC-20 assets.

# Security Notes

The protocol is upgradeable.

Although upgrades are timelock-delayed and multisig-controlled,
upgrades may modify protocol behavior in the future.

Integrators should monitor governance activity continuously.

---

# Contact

Security contact:

```text
security@atamo-atms.org
```

---

# Related Documentation

Additional documentation:

```text
docs/DEPLOYMENT.md
docs/ARCHITECTURE.md
docs/VERIFYING.md
docs/UPGRADE_POLICY.md
docs/MONITORING.md
docs/THREAT_MODEL.md
```
