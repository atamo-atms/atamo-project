# Changelog

All notable changes to this repository will be documented in this file.

This project follows semantic versioning: `MAJOR.MINOR.PATCH`.

---

## v1.0.0 — Initial Mainnet Release

### Added

- **ATAMO (ATMS)** ERC-20 token using **UUPS proxy** architecture.
- **Deliberation Period Timelock** using **UUPS proxy** architecture, enforcing:
  - minimum delay: **48 hours**
  - grace period: **60 days**
  - guardian: **disabled** (`address(0)`) unless changed through governance
- **Safe (2-of-3) governance ownership chain**:
  - ATAMO Custodian Safe → Timelock Proxy → SecureToken Proxy
- **TokenActionRecorder** contract for Safe-approved governance action metadata and timelock execution parameter recording.
- **ATMSParticipationVault** contract for:
  - staking
  - staking lots
  - proposal registry
  - proposal support
  - signal submission
  - penalty-funded rewards
  - execution-link tracking
- Full operator, auditor, reviewer, and integrator documentation set:
  - deployment record
  - public verification guide
  - architecture documentation
  - technical specification
  - security model
  - threat model
  - monitoring guide
  - operational runbook
  - upgrade policy
  - signer compromise emergency playbook
  - exchange integration overview
  - documentation index
  - reproducible build guide
  - release signing workflow

---

### Security Model

- No single externally owned account directly controls the token.
- Privileged token actions require:
  - Safe multisig approval
  - Timelock scheduling
  - mandatory delay enforcement
  - public on-chain visibility before execution
- Minting is restricted to the Timelock-controlled path.
- Minting is capped at **200,000,000 ATMS** by contract logic.
- Pause and unpause authority is Timelock-controlled.
- SecureToken upgrades require the protected upgrade flow:
  - `requestUpgrade(commitHash)`
  - mandatory delay
  - `approveUpgrade(newImplementation, secret, nonce)`
  - `upgradeTo(...)` or `upgradeToAndCall(...)`
- Timelock upgrades require successful Timelock self-execution.
- Upgradeable contracts are validated with:
  - `npm run validate:token`
  - `npm run validate:timelock`

---

### Mainnet Addresses

- **ATAMO Custodian Safe:** `0xe3b72bdb899364ce86949746D31CCba5f384b949`
- **Timelock Proxy:** `0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8`
- **Timelock Implementation:** `0xb0d8dc6a08Cb4F93a795c53867ac990C8ce4B0E0`
- **SecureToken Proxy (ATMS):** `0x38604c42c16e29BbFbc5479668453f18cB6cf335`
- **SecureToken Implementation:** `0xD0E06380aF1927c5d929625406d7E9896a80C09c`
- **ATMSParticipationVault:** `0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4`
- **TokenActionRecorder:** `0xAA7152784479Ed53147A12514602968327c9965E`

---

### Release Signing

Official ATAMO release signing key fingerprint:

```text
7FF6 8D4A 2A54 F8CC 8641 E880 A4C7 575F 79C4 E1AC
```

Compact fingerprint:

```text
7FF68D4A2A54F8CC8641E880A4C7575F79C4E1AC
```

Long key ID:

```text
A4C7575F79C4E1AC
```

Official signing identity:

```text
ATAMO Security <security@atamo-atms.org>
```

---

### Release Integrity

The v1.0.0 release is defined by the signed Git tag and the signed checksum manifest stored under:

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
```

`SHA256SUMS` contains the SHA256 hashes of the release artifacts.

`SHA256SUMS.asc` is the ASCII-armored detached GPG signature for the `SHA256SUMS` file.

The signed Git tag anchors the final repository commit for the v1.0.0 release.

Verification commands:

```bash
git tag -v v1.0.0
```

```bash
gpg --verify releases/v1.0.0/SHA256SUMS.asc releases/v1.0.0/SHA256SUMS
```

```bash
sha256sum -c releases/v1.0.0/SHA256SUMS
```

Expected checksum verification output:

```text
releases/v1.0.0/deployment-manifest.mainnet.json: OK
releases/v1.0.0/deployment-records-full.mainnet.json: OK
releases/v1.0.0/ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-05-16.txt: OK
```

The signed Git tag and signed checksum manifest together define the ATAMO v1.0.0 Ethereum Mainnet deployment release.


---

### Notes

- The official user-facing ATMS token address is the **SecureToken proxy**:
  - `0x38604c42c16e29BbFbc5479668453f18cB6cf335`
- Implementation contracts are not user-facing token contracts.
- The Participation Vault does not execute privileged token governance actions.
- TokenActionRecorder records governance metadata but does not execute Timelock operations.
- Any stale references to previous deployment addresses or previous PGP fingerprints should be removed before release publication.
