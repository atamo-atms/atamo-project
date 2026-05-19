# ATAMO (ATMS)

Security-oriented ERC-20 governance infrastructure with multisig governance, enforced timelock control, participation staking, proposal tracking, and verifiable releases.

ATAMO is a governance-controlled ERC-20 token on Ethereum designed to reduce unilateral administrative control through Safe multisig governance and enforced timelock delays.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Solidity](https://img.shields.io/badge/solidity-0.8.22-blue)
![Network](https://img.shields.io/badge/network-Ethereum%20Mainnet-black)
![Standard](https://img.shields.io/badge/token-ERC--20-green)
![Governance](https://img.shields.io/badge/governance-multisig%202%2F3-orange)
![Timelock](https://img.shields.io/badge/timelock-48h-orange)
![Upgradeability](https://img.shields.io/badge/proxy-UUPS-yellow)
![Status](https://img.shields.io/badge/status-mainnet%20deployed-success)

**A time-delayed, multisig-controlled ERC-20 token with auditable governance, signed releases, participation staking, proposal support, and upgrade safety.**

---

## Canonical Token Address

The official ATMS token on Ethereum Mainnet is the **SecureToken proxy**:

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

Users should interact only with the proxy contract.

Implementation contracts are not user-facing token contracts.

Always verify the token proxy address before interacting with ATMS.

---

## Protocol Status

| Property | Value |
|---|---|
| Protocol | ATAMO |
| Token Symbol | ATMS |
| Network | Ethereum Mainnet |
| Token Standard | ERC-20 |
| Governance | Safe Multisig → Timelock |
| Upgradeability | UUPS Proxy |
| Timelock Minimum Delay | 48 hours |
| Timelock Grace Period | 60 days |
| Max Supply | 200,000,000 ATMS |
| Documentation | [`docs/INDEX.md`](docs/INDEX.md) |

---

## Quick Links

| Resource | Link |
|---|---|
| Official Website | https://www.atamo-atms.org |
| Contracts Page | https://www.atamo-atms.org/contracts.html |
| Verification Guide | https://www.atamo-atms.org/verify.html |
| GitHub Repository | https://github.com/atamo-atms/atamo-project |
| Documentation Index | [`docs/INDEX.md`](docs/INDEX.md) |
| Security Policy | [`SECURITY.md`](SECURITY.md) |
| Testing | [`TESTING.md`](TESTING.md) |
| Release Verification | [`docs/RELEASE_SIGNING.md`](docs/RELEASE_SIGNING.md) |
| Deployment Record | [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) |

---

## Overview

ATAMO is an Ethereum mainnet ERC-20 token designed around one core rule:

**No single person should have direct unilateral control over the token.**

Privileged administrative actions require:

1. **2-of-3 Safe multisig approval**
2. **An enforced on-chain timelock delay**
3. **Public visibility before execution**

The deployed system includes:

- `SecureToken.sol` — ERC-20 token logic
- `Timelock.sol` — enforced governance delay
- `ATMSParticipationVault.sol` — staking, participation, proposal registry, and support tracking
- `TokenActionRecorder.sol` — Safe-only proposal/action recording helper

---

## Security Summary

| Property | Design |
|---|---|
| Governance Root | 2-of-3 Safe Multisig |
| Execution Delay | Timelock |
| Token Upgrade Mechanism | UUPS Proxy |
| Timelock Upgrade Mechanism | UUPS Proxy |
| Direct Admin Key | None |
| Mint Authority | Timelock only |
| Supply Cap | 200,000,000 ATMS |
| Token Owner | Timelock |
| Timelock Owner | Safe |
| Release Integrity | PGP-signed releases |
| Build Reproducibility | Deterministic builds |

---

## Protocol Contract Scope

The ATAMO protocol consists of the following deployed contracts:

| Contract | Purpose |
|---|---|
| `contracts/SecureToken.sol` | ERC-20 token implementation with timelock-controlled minting, pausing, and upgrade approval |
| `contracts/Timelock.sol` | Governance delay enforcement and scheduled execution |
| `contracts/ATMSParticipationVault.sol` | Staking, penalty-funded rewards, proposal registry, and proposal support tracking |
| `contracts/TokenActionRecorder.sol` | Safe-only action recorder for mint, pause, unpause, and upgrade actions |

Auxiliary scripts, monitoring tools, and deployment utilities are not part of the protocol trust surface.

---

## Trust Model

ATAMO minimizes trust assumptions through enforced on-chain governance.

Users rely on:

- Ethereum mainnet execution
- Safe multisig authorization
- Timelock-enforced execution delay
- Public on-chain visibility of scheduled operations

No single actor can directly, instantly, or unilaterally:

- mint tokens
- pause token transfers
- upgrade the token implementation
- upgrade the timelock implementation
- change timelock governance parameters

Governance control chain:

```text
Safe Multisig → Timelock Proxy → SecureToken Proxy → SecureToken Implementation
```

Participation layer:

```text
Users → ATMSParticipationVault
```

Action recording layer:

```text
Safe Multisig → TokenActionRecorder
```

Execution layer:

```text
Safe Multisig → Timelock schedule/execute flow
```

---

## Security Guarantees

The protocol enforces:

- No private wallet directly controls the token
- Token owner is the timelock
- Timelock owner is the Safe multisig
- Minting can only be called by the timelock
- Pausing and unpausing can only be called by the timelock
- Token upgrades require timelock approval and UUPS authorization
- Timelock upgrades must be executed through the timelock itself
- Total token supply cannot exceed `200,000,000 ATMS`
- Participation Vault does not execute token governance actions directly

---

## Threat Model Summary

| Threat | Mitigation |
|---|---|
| Single admin key compromise | No single admin key controls the token |
| Instant mint | Minting requires timelock-controlled execution |
| Silent upgrade | Upgrade flow requires timelock-controlled approval |
| Governance bypass | Token privileged functions require the timelock |
| Immediate malicious action | Timelock delay before execution |
| Single signer compromise | Safe threshold requires 2-of-3 approval |
| Hidden governance activity | Timelock events and Safe transactions are public |
| Participation abuse | Vault requires mature stake for participation rights |

For full analysis see [`docs/THREAT_MODEL.md`](docs/THREAT_MODEL.md).

---

## What Users Can Do

Users can:

- hold ATMS in any Ethereum wallet
- transfer ATMS between addresses
- stake ATMS in the Participation Vault
- claim penalty-funded rewards when eligible
- submit signals
- create proposals after meeting participation requirements
- support proposals using eligible staking weight
- verify governance actions publicly on-chain

ATMS does **not** grant ownership, equity, dividends, profit share, or legal claims.

---

## Key Properties

| Property | Value |
|---|---|
| Token Name | ATAMO |
| Token Symbol | ATMS |
| Network | Ethereum Mainnet |
| Standard | ERC-20 |
| Decimals | 18 |
| Max Supply | 200,000,000 ATMS |
| Upgradeability | UUPS Proxy |
| Admin Control | Safe Multisig + Timelock |
| Guardian | Disabled / zero address unless later changed through governance |
| Participation Minimum Age | 30 days for participation rights and reward weight |
| Max Active Stake Lots | 5 |

---

## System Architecture

ATAMO uses layered governance architecture.

```text
ATAMO Custodian Safe
        ↓
Timelock Proxy
        ↓
SecureToken Proxy
        ↓
SecureToken Implementation
```

The Safe is the root governance authority.

The timelock enforces a mandatory delay before privileged actions execute.

The token proxy is the official ERC-20 contract users interact with.

The implementation contains the upgradeable token logic.

The Participation Vault is a separate staking and governance registry layer. It tracks participation, staking lots, rewards, proposals, and proposal support. It does **not** directly execute protocol actions.

For the complete architecture explanation, see [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## Official Mainnet Addresses

| Component | Address | Explorer |
|---|---|---|
| ATAMO Custodian Safe | `0xe3b72bdb899364ce86949746D31CCba5f384b949` | https://etherscan.io/address/0xe3b72bdb899364ce86949746D31CCba5f384b949 |
| Timelock Proxy | `0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8` | https://etherscan.io/address/0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8 |
| Timelock Implementation | `0xb0d8dc6a08Cb4F93a795c53867ac990C8ce4B0E0` | https://etherscan.io/address/0xb0d8dc6a08Cb4F93a795c53867ac990C8ce4B0E0 |
| SecureToken Proxy / ATMS Token | `0x38604c42c16e29BbFbc5479668453f18cB6cf335` | https://etherscan.io/address/0x38604c42c16e29BbFbc5479668453f18cB6cf335 |
| SecureToken Implementation | `0xD0E06380aF1927c5d929625406d7E9896a80C09c` | https://etherscan.io/address/0xD0E06380aF1927c5d929625406d7E9896a80C09c |
| ATMS Participation Vault | `0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4` | https://etherscan.io/address/0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4 |
| Token Action Recorder | `0xAA7152784479Ed53147A12514602968327c9965E` | https://etherscan.io/address/0xAA7152784479Ed53147A12514602968327c9965E |

---

## Protocol Invariants

The following must remain true:

- The token owner must be the timelock proxy
- The token internal timelock address must be the timelock proxy
- The timelock owner must be the Safe multisig
- Minting must only occur through the timelock governance path
- Token supply must never exceed `200,000,000 ATMS`
- Timelock upgrades must be executed by the timelock itself
- SecureToken upgrades must be approved through the token upgrade approval flow
- Participation Vault cannot mint tokens
- Participation Vault cannot upgrade the token
- Participation Vault cannot bypass the timelock

For the complete invariant specification see [`docs/PROTOCOL_INVARIANTS.md`](docs/PROTOCOL_INVARIANTS.md).

---

## Participation Vault

The deployed Participation Vault supports:

- staking ATMS
- staking lots
- cooldown-based unstaking
- early-unstake penalties
- penalty-funded reward distribution
- reward eligibility after mature stake age
- signal submission
- proposal creation
- weighted proposal support
- proposal finalization
- proposal execution linking

Important constants:

| Property | Value |
|---|---|
| Reward Eligibility Age | 30 days |
| Max Active Lots | 5 |
| Minimum Support Window | 1 day |
| Maximum Support Window | 180 days |
| Default Proposal Cooldown | 1 day |
| Under 10 Day Unstake Penalty | 8% |
| Under 20 Day Unstake Penalty | 5% |
| Under 30 Day Unstake Penalty | 2% |
| 30–365 Day Multiplier | 1.0x |
| 365+ Day Multiplier | 1.2x |

The vault is a participation and registry layer only. It does not directly execute protocol governance actions.

---

## Token Action Recorder

`TokenActionRecorder.sol` records Safe-approved governance action metadata for:

- mint proposals
- pause proposals
- unpause proposals
- upgrade request proposals
- upgrade approval proposals

The recorder stores:

- target contract
- calldata
- predecessor
- salt
- delay
- proposal type

Only the Safe can create recorder proposals.

The recorder does not execute actions itself. Execution still goes through the timelock.

---

## Signed Contract Registry

Official ATAMO contract addresses are published in a signed machine-readable registry.

Files:

- `contracts.json`
- `contracts.json.sha256`
- `contracts.json.sha256.asc`

This allows users to verify the contract registry independently of GitHub.

---

## Quick Verification

### Verify the signed contract registry

```bash
wget -q https://raw.githubusercontent.com/atamo-atms/atamo-project/main/contracts.json && \
wget -q https://raw.githubusercontent.com/atamo-atms/atamo-project/main/contracts.json.sha256 && \
wget -q https://raw.githubusercontent.com/atamo-atms/atamo-project/main/contracts.json.sha256.asc && \
gpg --verify contracts.json.sha256.asc contracts.json.sha256 && \
sha256sum -c contracts.json.sha256
```

Expected result:

```text
Good signature
contracts.json: OK
```

---

## Public Verification

### Step 1 — Verify the Token

Search on Etherscan:

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

Open **Contract → Read as Proxy**.

Expected:

| Function | Expected Result |
|---|---|
| `name()` | `ATAMO` |
| `symbol()` | `ATMS` |
| `decimals()` | `18` |
| `owner()` | `0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8` |
| `timelock()` | `0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8` |

### Step 2 — Verify Timelock Control

Search on Etherscan:

```text
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
```

Open **Contract → Read as Proxy**.

Expected:

| Function | Expected Result |
|---|---|
| `owner()` | `0xe3b72bdb899364ce86949746D31CCba5f384b949` |
| `minDelay()` | `172800` |
| `gracePeriod()` | `5184000` |
| `guardian()` | `0x0000000000000000000000000000000000000000` |

This proves:

- the token is owned by the timelock
- the timelock is owned by the Safe
- administrative actions require delay before execution

---

## Upgrade Safety

Token upgrade flow:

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

Timelock upgrade flow:

```text
Safe schedules timelock self-call
        ↓
mandatory delay
        ↓
Safe executes timelock operation
        ↓
Timelock calls itself
        ↓
UUPS upgrade authorization passes
```

Validation commands:

```bash
npm run validate:token
npm run validate:timelock
```

Validation scripts:

- `scripts/validateUpgradeToken.js`
- `scripts/validateUpgradeTimelock.js`

See also: [`docs/UPGRADE_POLICY.md`](docs/UPGRADE_POLICY.md).

---

## Deterministic Build Proof

The ATAMO repository uses deterministic builds with locked dependencies.

From a clean environment:

```bash
git clone https://github.com/atamo-atms/atamo-project.git
cd atamo-project
npm ci
npx hardhat compile
```

Users can compare compiled bytecode against deployed bytecode visible on Etherscan.

Detailed reproducible build instructions: [`docs/REPRODUCIBLE_BUILD.md`](docs/REPRODUCIBLE_BUILD.md).

---

## Audit Status

Currently unaudited.

An independent audit is recommended before large integrations, exchange onboarding, or high-value production use.

---

## Documentation

Full documentation is available in the `docs/` directory.

### Start Here

- [`docs/INDEX.md`](docs/INDEX.md)
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)
- [`docs/VERIFYING.md`](docs/VERIFYING.md)
- [`TESTING.md`](TESTING.md)

### Security

- [`SECURITY.md`](SECURITY.md)
- [`SECURITY_CONTACT.md`](SECURITY_CONTACT.md)
- [`docs/SECURITY_ARCHITECTURE.md`](docs/SECURITY_ARCHITECTURE.md)
- [`docs/SECURITY_MODEL.md`](docs/SECURITY_MODEL.md)
- [`docs/ASSUMPTIONS.md`](docs/ASSUMPTIONS.md)
- [`docs/THREAT_MODEL.md`](docs/THREAT_MODEL.md)
- [`docs/PROTOCOL_INVARIANTS.md`](docs/PROTOCOL_INVARIANTS.md)
- [`docs/RISK_DISCLOSURES.md`](docs/RISK_DISCLOSURES.md)
- [`docs/SIGNER-COMPROMISE-PLAYBOOK.md`](docs/SIGNER-COMPROMISE-PLAYBOOK.md)

### Governance, Operations, and Monitoring

- [`docs/GOVERNANCE.md`](docs/GOVERNANCE.md)
- [`docs/OPERATIONS.md`](docs/OPERATIONS.md)
- [`docs/RUNBOOK.md`](docs/RUNBOOK.md)
- [`docs/MONITORING.md`](docs/MONITORING.md)
- [`docs/UPGRADE_POLICY.md`](docs/UPGRADE_POLICY.md)
- [`docs/TIMELOCK.md`](docs/TIMELOCK.md)

### Build, Release, and Verification

- [`docs/BUILD.md`](docs/BUILD.md)
- [`docs/REPRODUCIBLE_BUILD.md`](docs/REPRODUCIBLE_BUILD.md)
- [`docs/RELEASE_SIGNING.md`](docs/RELEASE_SIGNING.md)
- [`docs/CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md`](docs/CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md)
- [`SECURITY_RELEASE_PROCESS.md`](SECURITY_RELEASE_PROCESS.md)
- [`RELEASE_PROCESS.md`](RELEASE_PROCESS.md)
- [`SECURITY_AUDIT_CHECKS.md`](SECURITY_AUDIT_CHECKS.md)
- [`CHANGELOG.md`](CHANGELOG.md)

---

## Transparency & Monitoring

ATAMO governance actions are observable on-chain.

Monitor:

- Safe transaction activity
- Timelock scheduled operations
- Timelock executions
- Timelock cancellations
- Token mint events
- Token pause/unpause events
- Token upgrade events
- Vault staking activity
- Vault proposal activity

Recommended targets:

- `OperationScheduled`
- `OperationExecuted`
- `OperationCancelled`
- `OperationRescheduled`
- `Transfer` from `0x0000000000000000000000000000000000000000`
- `Upgraded`
- `UpgradeRequested`
- `UpgradeApproved`
- `UpgradeConsumed`
- `Staked`
- `UnstakeRequested`
- `Withdrawn`
- `GovernanceProposalCreated`
- `ProposalSupportSubmitted`
- `ProposalFinalized`

Monitoring documentation: [`docs/MONITORING.md`](docs/MONITORING.md).

---

## Responsible Disclosure

Security researchers who discover a vulnerability are encouraged to report it privately before public disclosure.

Please include:

- description of the issue
- steps to reproduce
- potential impact
- suggested mitigation, if known

Reports can be submitted to:

```text
security@atamo-atms.org
```

For full disclosure policy see [`SECURITY_CONTACT.md`](SECURITY_CONTACT.md).

---

## Security Key

ATAMO releases and manifests are signed using the ATAMO release PGP key.

Release signing keys are listed in the `KEYS` file.

### Signing Identity

| Field | Value |
|---|---|
| Name | `ATAMO Security` |
| Email | `security@atamo-atms.org` |
| Comment | `Main Release Signing Authority` |

### PGP Key Fingerprint

```text
7FF6 8D4A 2A54 F8CC 8641 E880 A4C7 575F 79C4 E1AC
```

### Public Key

```text
atamo-release-key-public.asc
```

Import the key:

```bash
gpg --import atamo-release-key-public.asc
```

Verify the fingerprint:

```bash
gpg --fingerprint A4C7575F79C4E1AC
```

This key is used to sign:

- release manifests
- contract registries
- deployment authenticity statements
- signed release tags

---

## Official Links

- Website: `https://www.atamo-atms.org`
- Security contact: `security@atamo-atms.org`

---

## Repository Structure

```text
contracts/
  ATMSParticipationVault.sol
  SecureToken.sol
  Timelock.sol
  TokenActionRecorder.sol

docs/
  architecture_diagram.svg
  ARCHITECTURE.md
  ASSUMPTIONS.md
  AUDIT_PREPARATION.md
  authority_boundaries_diagram.svg
  BUILD.md
  CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md
  DEPLOYMENT.md
  EXCHANGE-INTEGRATION.md
  GOVERNANCE.md
  INDEX.md
  MONITORING.md
  OPERATIONS.md
  PACKAGE_LOCK.md
  PGP_KEY_AND_SIGNING_STEP_BY_STEP.md
  PROTOCOL_INVARIANTS.md
  QUICKSTART.md
  RELEASE_SIGNING.md
  REPO_MAP.md
  REPRODUCIBLE_BUILD.md
  RISK_DISCLOSURES.md
  RUNBOOK.md
  security/
  SECURITY.md
  SECURITY_ARCHITECTURE.md
  SECURITY_MODEL.md
  SIGNER-COMPROMISE-PLAYBOOK.md
  SPEC.md
  THREAT_MODEL.md
  TIMELOCK.md
  TRUST_VERIFICATION_CHECKLIST.md
  upgrade_flow_diagram_timelock.svg
  upgrade_flow_diagram_token.svg
  UPGRADE_POLICY.md
  VERIFYING.md
  WHITEPAPER.md

scripts/
  check-ATMSParticipationVault.js
  createGovernanceOperation.js
  deploy-ATMSParticipationVault.js
  deployTimelock.js
  deployToken.js
  deployTokenActionRecorder.js
  monitorTimelock.js
  sign-release-example.sh
  validateUpgradeTimelock.js
  validateUpgradeToken.js
  verify-release-example.sh

releases/
  v1.0.0/
    manifest.txt
    manifest.txt.asc
    atamo-v1.0.0-source.tar.gz
    atamo-v1.0.0-source.tar.gz.asc
    deployment-manifest.mainnet.json
    deployment-manifest.mainnet.json.asc
    ATAMO_DEPLOYMENT_STATEMENT_mainnet.txt
    ATAMO_DEPLOYMENT_STATEMENT_mainnet.txt.asc

test/
  ATAMO.attack.simulation.test.js
  ATAMO.economic.attack.test.js
  ATMSParticipationVault.edge.test.js
  ATMSParticipationVault.gas.test.js
  ATMSParticipationVault.invariant.test.js
  ATMSParticipationVault.max.test.js
  ATMSParticipationVault.support.fuzz.test.js
  governance.test.js
  SecureToken.test.js
  Timelock.advanced.test.js
  Timelock.branch.test.js
  Timelock.edge.test
  Timelock.flow.test.js
  Timelock.permissions.test.js
  Timelock.test.js
  TokenActionRecorder.branch.test.js
  TokenActionRecorder.edge.test.js
  TokenActionRecorder.test.js
  token.cap.test.js
  token.permissions.test.js
  token.test.js
  token.upgrade.test.js
```

---

## Release Verification

All official ATAMO releases are defined by:
- a signed Git release tag
- a signed SHA256 checksum manifest

Release artifacts are located in:

```text
releases/v1.0.0/
```

Release integrity files:

```text
deployment-manifest.mainnet.json
deployment-records-full.mainnet.json
ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt
SHA256SUMS
SHA256SUMS.asc
ATAMO_RELEASE_PGP_PUBLIC_KEY.asc
```

Import the ATAMO release signing key:

```bash
gpg --import releases/v1.0.0/ATAMO_RELEASE_PGP_PUBLIC_KEY.asc
```

Verify the signed Git release tag:

```bash
git tag -v v1.0.0
```

Verify the signed checksum manifest:

```bash
cd releases/v1.0.0

gpg --verify SHA256SUMS.asc SHA256SUMS
```

Verify release artifact hashes:

```bash
sha256sum -c SHA256SUMS
```

Expected verification results:

```text
gpg: Good signature from ...

deployment-manifest.mainnet.json: OK
deployment-records-full.mainnet.json: OK
ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt: OK
```

The signed Git tag and signed checksum manifest together define the canonical ATAMO v1.0.0 Ethereum Mainnet release.

---

## Disclaimer

ATAMO is open-source software deployed on a public blockchain.

No guarantees are provided regarding value, liquidity, market acceptance, integrations, exchange listings, or future development.

Users interact with the contracts at their own risk.

Always verify contract addresses, deployment records, signed manifests, and source code before relying on the protocol.
