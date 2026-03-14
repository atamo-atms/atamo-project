# Changelog

All notable changes to this repository will be documented in this file.

This project follows semantic versioning: `MAJOR.MINOR.PATCH`.

---

## v1.0.0 — Initial Mainnet Release

### Added
- **ATAMO (ATMS)** ERC-20 token using **UUPS proxy** architecture.
- **Deliberation Period Timelock** (UUPS proxy) enforcing:
  - minimum delay: **2 days**
  - grace period: **14 days**
  - guardian: **disabled** (`address(0)`)
- **Safe (2-of-3) ownership chain**:
  - ATAMO Custodian Safe → Timelock Proxy → Token Proxy
- **SecureTokenGovernance helper** contract for proposal recording and read helpers.
- Full operator and integrator documentation set:
  - deployment record, verification guide, architecture, spec, security model
  - threat model, monitoring, runbook, upgrade policy
  - signer compromise emergency playbook
  - exchange integration overview
  - documentation index

### Security Model
- No single EOA controls the token.
- Privileged actions require **multisig approval + timelock delay + onchain transparency**.
- Minting is capped at **200,000,000 ATAMO** by contract.
- Upgradeable contracts are validated with:
  - `npm run validate:token`
  - `npm run validate:timelock`

### Mainnet Addresses
- **ATAMO Custodian Safe:** `0xe3b72bdb899364ce86949746D31CCba5f384b949`
- **Timelock Proxy:** `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`
- **Timelock Implementation:** `0xaa6aC50f21fFA895C0F1e5446E41f34Bb3c7FE5c`
- **Token Proxy:** `0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`
- **Token Implementation:** `0x8d7896bf6326cf1A17496136D13a3C8C916d07f9`

---

### Release Integrity

Release manifest:

`releases/manifest-2026-03-14.txt`

Manifest SHA256:

`8e6ede2771aca222d7f6776038cae17b142ab27f7905e1e575b9c1a36df85403`

This manifest cryptographically defines the ATAMO v1.0.0 release.
All release artifacts are verified against this signed checksum manifest.