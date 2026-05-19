# ATAMO (ATMS) — Whitepaper

Version: Mainnet Deployment Edition  
Statement Date: 2026-05-16  
Network: Ethereum Mainnet

---

# 1. Introduction

ATAMO (ATMS) is an Ethereum-based ERC-20 token system designed around
a layered governance and delayed administrative control model.

The protocol prioritizes:

- governance transparency
- delayed authority
- upgrade safety
- operational auditability
- independent verifiability
- removal of direct single-key administrative control

ATAMO replaces the traditional single-admin token model with a
multisignature + timelock governance architecture enforced onchain.

The system separates:

- governance authorization
- governance execution
- participation coordination
- token logic
- upgrade authorization

into distinct architectural layers.

---

# 2. Governance Architecture

ATAMO governance follows the production control chain:

```text
ATAMO Custodian Safe (2-of-3)
        ↓
Timelock Proxy
        ↓
SecureToken Proxy
        ↓
SecureToken Implementation
```

Additional participation and governance-coordination layers:

```text
Users
        ↓
ATMSParticipationVault
```

```text
Safe
        ↓
TokenActionRecorder
```

This architecture is designed to ensure:

- no single private key directly controls privileged token operations
- privileged actions require multisignature approval
- privileged actions are delayed before execution
- governance activity remains publicly observable
- upgrades cannot occur instantly
- participation infrastructure remains separated from execution authority

The governance model is operational multisignature governance enforced through onchain timelock execution.

---

# 3. Official Mainnet Contract Addresses

## Governance Root

### ATAMO Custodian Safe (2-of-3)

```text
0xe3b72bdb899364ce86949746D31CCba5f384b949
```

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

---

# Token System

## SecureToken Proxy (Canonical User-Facing Token)

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

## SecureToken Implementation

```text
0xD0E06380aF1927c5d929625406d7E9896a80C09c
```

---

# Participation & Governance Coordination

## TokenActionRecorder

```text
0xAA7152784479Ed53147A12514602968327c9965E
```

## ATMSParticipationVault

```text
0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4
```

---

# 4. Token Properties

| Property | Value |
|---|---|
| Name | ATAMO |
| Symbol | ATMS |
| Standard | ERC-20 |
| Decimals | 18 |
| Network | Ethereum Mainnet |
| Upgradeability | UUPS Proxy |
| Canonical Token Address | `0x38604c42c16e29BbFbc5479668453f18cB6cf335` |

The SecureToken proxy contract is the canonical user-facing ATMS token contract.

Users, exchanges, wallets, explorers, analytics providers, and integrations should interact only with the proxy contract.

Implementation contracts are not user-facing token contracts.

---

# 5. Supply Model

Maximum mintable supply:

```text
200,000,000 ATMS
```

Supply protection is enforced directly by smart contract logic.

Properties:

- no public mint function exists
- minting requires timelock execution
- minting requires multisignature approval
- minting cannot exceed MAX_SUPPLY
- minting is disabled while paused

Minting function:

```solidity
mintByTimelock(address to, uint256 amount)
```

---

# 6. Governance Model

ATAMO does not use direct token-holder governance voting for privileged execution.

Protocol governance is operational governance enforced through:

- Safe multisignature approval
- mandatory timelock delays
- onchain execution controls

Privileged governance actions follow the sequence:

1. proposal creation
2. Safe multisignature approval
3. timelock scheduling
4. mandatory waiting period
5. onchain execution

This governance structure prioritizes:

- operational accountability
- delayed authority
- public reviewability
- explicit governance coordination
- observable execution flow

---

# 7. Timelock Security Model

The timelock acts as the protocol deliberation and delayed-execution layer.

Production configuration:

| Parameter | Value |
|---|---|
| Minimum Delay | 172800 seconds (48 hours) |
| Grace Period | 5184000 seconds (60 days) |
| Guardian | Disabled (`address(0)`) |

The timelock ensures that privileged operations:

- cannot execute instantly
- remain publicly visible before execution
- may expire
- may be cancelled before execution
- enforce predecessor dependencies
- require delayed governance flow

---

# 8. Upgradeability Model

ATAMO uses the UUPS upgradeable proxy architecture.

The user-facing proxy address remains stable while implementation logic may be upgraded through governance.

Protected upgrade workflow:

```text
Deploy new implementation
        ↓
Validate storage layout compatibility
        ↓
requestUpgrade(commitHash)
        ↓
Mandatory timelock delay
        ↓
approveUpgrade(newImplementation, secret, nonce)
        ↓
Timelock execution
        ↓
upgradeTo(...)
```

Upgrades require:

- Safe multisignature approval
- timelock scheduling
- timelock execution
- public visibility
- storage-layout validation
- implementation authorization matching

This architecture is designed to reduce the risk of immediate or hidden upgrades.

---

# 9. Storage Safety

Upgradeable contracts must preserve storage compatibility.

Mandatory rules:

- never reorder storage variables
- never change variable types
- never remove variables
- append-only storage expansion
- preserve inheritance order
- preserve storage gaps

Validation commands:

```bash
npm run validate:token

npm run validate:timelock
```

Affected upgradeable contracts:

- `SecureToken.sol`
- `Timelock.sol`

Storage-layout mistakes may permanently corrupt proxy state.

---

# 10. Participation & Governance Coordination

ATAMO includes separate participation and governance-coordination infrastructure.

## TokenActionRecorder

The TokenActionRecorder stores governance proposal metadata and timelock execution parameters.

The recorder does not directly execute privileged governance actions.

Supported governance proposal types include:

- mint
- pause
- unpause
- request upgrade
- approve upgrade

---

## ATMSParticipationVault

The participation vault supports:

- staking
- participation tracking
- proposal support tracking
- participation-weight coordination
- penalty-funded rewards
- governance-linked participation mechanics

The participation vault does not directly control:

- minting
- pausing
- upgrades
- timelock execution

Core governance execution authority remains separated from participation infrastructure.

---

# 11. Transparency & Independent Verification

ATAMO is designed for independent public verification.

Verification mechanisms include:

- verified source code on Etherscan
- signed Git tags
- signed release artifacts
- signed checksum manifests
- deterministic build procedures
- deployment manifests
- cryptographic release signatures

Primary release-verification artifacts include:

```text
releases/v1.0.0/
  deployment-manifest.mainnet.json
  deployment-records-full.mainnet.json
  ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt
  SHA256SUMS
  SHA256SUMS.asc
```

Important documentation:

- `docs/VERIFYING.md`
- `docs/DEPLOYMENT.md`
- `docs/REPRODUCIBLE_BUILD.md`
- `docs/RELEASE_SIGNING.md`
- `docs/CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md`

---

# 12. Monitoring & Operational Security

Governance activity should be monitored continuously.

Critical events include:

## Timelock Events

- `OperationScheduled`
- `OperationExecuted`
- `OperationCancelled`

## SecureToken Events

- `Upgraded`
- `Paused`
- `Unpaused`
- `Transfer`

Monitoring guidance:

- `docs/MONITORING.md`
- `docs/OPERATIONS.md`
- `docs/RUNBOOK.md`

---

# 13. Security Assumptions

ATAMO security assumes:

- fewer than two Safe signers are compromised
- governance activity is actively monitored
- deployed contracts match verified source code
- signer operational security is maintained
- Ethereum Mainnet executes deterministically

Catastrophic-risk scenarios include:

- compromise of sufficient Safe signers
- critical smart contract vulnerability
- severe operational error
- malicious governance execution
- infrastructure compromise

---

# 14. Explicit Non-Goals

ATAMO does not claim or guarantee:

- decentralization
- censorship resistance
- price stability
- investment returns
- profitability
- market liquidity
- governance democracy
- revenue rights
- dividend rights

ATAMO is infrastructure software deployed on a public blockchain.

---

# 15. Risk Notice

Smart contracts, upgradeable systems, multisignature governance systems,
and blockchain infrastructure involve technical and operational risk.

Potential risks include:

- smart contract vulnerabilities
- governance compromise
- signer compromise
- operational failures
- upgrade-related failures
- blockchain-level failures
- dependency vulnerabilities
- infrastructure failures

Upgradeable proxy systems additionally introduce governance and upgrade risk.

Users, integrators, exchanges, and researchers should independently evaluate all technical, governance, and operational risks before interacting with the protocol.

---

# 16. Independent Verification

Users, exchanges, auditors, and researchers are strongly encouraged to independently verify:

- deployed bytecode
- verified source code
- signed Git tags
- signed release artifacts
- signed checksum manifests
- governance ownership chain
- timelock parameters
- proxy relationships
- implementation relationships
- deployment manifests
- deployment statements

Reference documentation:

```text
docs/VERIFYING.md
docs/DEPLOYMENT.md
docs/REPRODUCIBLE_BUILD.md
docs/RELEASE_SIGNING.md
```

---

# 17. Final Principle

ATAMO is designed around one central principle:

> No single private key should directly control privileged token operations.

The protocol prioritizes:

- delayed authority
- governance transparency
- operational accountability
- upgrade discipline
- public verifiability
- independently auditable governance flow

through enforceable onchain governance constraints.