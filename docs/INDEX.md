# ATAMO Documentation Index

This index lists the canonical technical and operational documentation
for the ATAMO (ATMS) protocol.

The documentation set covers:

- architecture
- governance
- security assumptions
- deployment verification
- release integrity
- participation systems
- monitoring procedures
- operational workflows
- reproducible builds

---

# Getting Started

Recommended reading order for new reviewers:

1. `../README.md`
2. `ARCHITECTURE.md`
3. `GOVERNANCE.md`
4. `DEPLOYMENT.md`
5. `SECURITY_MODEL.md`
6. `THREAT_MODEL.md`

Additional onboarding documentation:

- **Quickstart:** [`QUICKSTART.md`](QUICKSTART.md)
- **Repository Structure Map:** [`REPO_MAP.md`](REPO_MAP.md)
- **Project Overview:** [`../README.md`](../README.md)
- **Canonical Deployment Record:** [`DEPLOYMENT.md`](DEPLOYMENT.md)
- **Public Verification Guide:** [`VERIFYING.md`](VERIFYING.md)
- **Release Integrity Process:** [`../SECURITY_RELEASE_PROCESS.md`](../SECURITY_RELEASE_PROCESS.md)

---

# Core Protocol Architecture

## Governance and System Architecture

- **Architecture Overview:** [`ARCHITECTURE.md`](ARCHITECTURE.md)
- **Governance Model:** [`GOVERNANCE.md`](GOVERNANCE.md)
- **Technical Specification:** [`SPEC.md`](SPEC.md)
- **Timelock Design:** [`TIMELOCK.md`](TIMELOCK.md)
- **Upgrade Policy:** [`UPGRADE_POLICY.md`](UPGRADE_POLICY.md)
- **Operational Procedures:** [`OPERATIONS.md`](OPERATIONS.md)
- **Signer Runbook:** [`RUNBOOK.md`](RUNBOOK.md)

---

# Governance Components

The production governance architecture includes:

```text
ATAMO Custodian Safe
        ↓
TokenActionRecorder
        ↓
Timelock Proxy
        ↓
SecureToken Proxy
        ↓
SecureToken Implementation
```

Participation coordination layer:

```text
Users
        ↓
ATMSParticipationVault
```

Production governance-related contracts:

| Component | Address |
|---|---|
| Safe Controller | `0xe3b72bdb899364ce86949746D31CCba5f384b949` |
| Timelock Proxy | `0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8` |
| Timelock Implementation | `0xb0d8dc6a08Cb4F93a795c53867ac990C8ce4B0E0` |
| SecureToken Proxy | `0x38604c42c16e29BbFbc5479668453f18cB6cf335` |
| SecureToken Implementation | `0xD0E06380aF1927c5d929625406d7E9896a80C09c` |
| ATMSParticipationVault | `0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4` |
| TokenActionRecorder | `0xAA7152784479Ed53147A12514602968327c9965E` |

---

# Security Documentation

Security contact:

```text
security@atamo-atms.org
```

Core security documents:

- **Security Overview:** [`SECURITY.md`](SECURITY.md)
- **Security Architecture:** [`SECURITY_ARCHITECTURE.md`](SECURITY_ARCHITECTURE.md)
- **Security Model:** [`SECURITY_MODEL.md`](SECURITY_MODEL.md)
- **Threat Model:** [`THREAT_MODEL.md`](THREAT_MODEL.md)
- **Security Assumptions:** [`ASSUMPTIONS.md`](ASSUMPTIONS.md)
- **Protocol Invariants:** [`PROTOCOL_INVARIANTS.md`](PROTOCOL_INVARIANTS.md)
- **Risk Disclosures:** [`RISK_DISCLOSURES.md`](RISK_DISCLOSURES.md)
- **Audit Preparation:** [`AUDIT_PREPARATION.md`](AUDIT_PREPARATION.md)
- **Signer Compromise Playbook:** [`SIGNER-COMPROMISE-PLAYBOOK.md`](SIGNER-COMPROMISE-PLAYBOOK.md)
- **Trust Verification Checklist:** [`TRUST_VERIFICATION_CHECKLIST.md`](TRUST_VERIFICATION_CHECKLIST.md)

Repository-level security policy:

- [`../SECURITY.md`](../SECURITY.md)

---

# Deployment and Verification

Deployment and authenticity documentation:

- **Deployment Record:** [`DEPLOYMENT.md`](DEPLOYMENT.md)
- **Contract Authenticity Statement:** [`CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md`](CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md)
- **Public Verification Guide:** [`VERIFYING.md`](VERIFYING.md)

Deployment architecture diagrams:

- **Governance Architecture:** [`architecture_diagram.svg`](architecture_diagram.svg)
- **Authority Boundaries:** [`authority_boundaries_diagram.svg`](authority_boundaries_diagram.svg)
- **Upgrade Governance Flow:** [`upgrade_flow_diagram.svg`](upgrade_flow_diagram.svg)

---

# Participation and Governance Coordination

Participation and governance coordination are implemented through the
ATMSParticipationVault contract.

Features include:

- staking
- participation rights
- mature stake tracking
- weighted support tracking
- governance signaling
- proposal lifecycle tracking
- penalty-funded rewards
- execution linkage tracking

Relevant governance documentation:

- [`GOVERNANCE.md`](GOVERNANCE.md)
- [`SPEC.md`](SPEC.md)
- [`PROTOCOL_INVARIANTS.md`](PROTOCOL_INVARIANTS.md)

---

# Monitoring and Operations

Operational monitoring documentation:

- **Monitoring Guide:** [`MONITORING.md`](MONITORING.md)
- **Operational Procedures:** [`OPERATIONS.md`](OPERATIONS.md)
- **Signer Runbook:** [`RUNBOOK.md`](RUNBOOK.md)

Recommended monitored events include:

```text
OperationScheduled
OperationExecuted
OperationCancelled
OperationRescheduled
Transfer(address(0), ...)
Upgraded(address)
```

---

# Release Integrity

Release-integrity documentation:

- **Release Signing Workflow:** [`RELEASE_SIGNING.md`](RELEASE_SIGNING.md)
- **Reproducible Builds:** [`REPRODUCIBLE_BUILD.md`](REPRODUCIBLE_BUILD.md)
- **Build Guide:** [`BUILD.md`](BUILD.md)

Repository-level release process:

- [`../SECURITY_RELEASE_PROCESS.md`](../SECURITY_RELEASE_PROCESS.md)
- [`../RELEASE_PROCESS.md`](../RELEASE_PROCESS.md)

---

# Build, Testing, and Reproducibility

Development and reproducibility documentation:

- **Build Guide:** [`BUILD.md`](BUILD.md)
- **Testing Guide:** [`../TESTING.md`](../TESTING.md)
- **Package Lock Explanation:** [`PACKAGE_LOCK.md`](PACKAGE_LOCK.md)

Core validation commands:

```bash
npm ci
npx hardhat compile
npx hardhat test
npm run validate:token
npm run validate:timelock
```

---

# Exchange and Integration Documentation

External integration documentation:

- **Exchange Integration Overview:** [`EXCHANGE-INTEGRATION.md`](EXCHANGE-INTEGRATION.md)

The production token integration address is the SecureToken proxy:

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

---

# Documentation Scope

The documentation covers:

- governance architecture
- participation systems
- deployment authenticity
- security assumptions
- operational procedures
- release verification
- upgrade governance
- monitoring workflows

Auxiliary deployment tooling and monitoring scripts are operational
infrastructure and are not part of the core protocol trust surface.

---

# Whitepaper

Extended conceptual documentation:

- **Whitepaper:** [`WHITEPAPER.md`](WHITEPAPER.md)

---

# Repository Documentation Map

## Repository Root

```text
README.md
SECURITY.md
TESTING.md
SECURITY_RELEASE_PROCESS.md
CHANGELOG.md
```

## Documentation Directory

```text
docs/
├── ARCHITECTURE.md
├── ASSUMPTIONS.md
├── AUDIT_PREPARATION.md
├── BUILD.md
├── CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md
├── DEPLOYMENT.md
├── EXCHANGE-INTEGRATION.md
├── GOVERNANCE.md
├── INDEX.md
├── MONITORING.md
├── OPERATIONS.md
├── PACKAGE_LOCK.md
├── PROTOCOL_INVARIANTS.md
├── QUICKSTART.md
├── REPO_MAP.md
├── REPRODUCIBLE_BUILD.md
├── RISK_DISCLOSURES.md
├── RUNBOOK.md
├── SECURITY.md
├── SECURITY_ARCHITECTURE.md
├── SECURITY_MODEL.md
├── SIGNER-COMPROMISE-PLAYBOOK.md
├── SPEC.md
├── THREAT_MODEL.md
├── TIMELOCK.md
├── TRUST_VERIFICATION_CHECKLIST.md
├── UPGRADE_POLICY.md
├── VERIFYING.md
├── WHITEPAPER.md
├── architecture_diagram.svg
├── authority_boundaries_diagram.svg
└── upgrade_flow_diagram.svg
```

---

# Notes

The documentation should always remain synchronized with:

- deployed contracts
- verified source code
- governance configuration
- operational procedures
- release manifests

Documentation inconsistencies may create operational or verification
risk and should be corrected immediately.
