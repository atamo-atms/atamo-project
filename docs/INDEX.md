# ATAMO Documentation Index

This index lists the canonical technical documentation for the
ATAMO (ATMS) protocol, including architecture design, governance
procedures, security model, and operational guidelines.

---

## Getting Started

For a high-level overview of the protocol, start with:

**Architecture Overview →** [`ARCHITECTURE.md`](ARCHITECTURE.md)


- **Quickstart:** [`QUICKSTART.md`](QUICKSTART.md)
- **Repository Structure Map:** [`REPO_MAP.md`](REPO_MAP.md)
- **Project Overview:** [`../README.md`](../README.md)
- **Security Release Process:** [`../SECURITY_RELEASE_PROCESS.md`](../SECURITY_RELEASE_PROCESS.md)
- **Public Verification Guide:** [`VERIFYING.md`](VERIFYING.md)
- **Canonical Deployment Record:** [`DEPLOYMENT.md`](DEPLOYMENT.md)
- **Changelog / Releases:** [`../CHANGELOG.md`](../CHANGELOG.md)

---

## Security

Security contact: **security@atamo-atms.org** (see repository security policy)

- **Security Overview:** [`SECURITY.md`](SECURITY.md)
- **Security Architecture:** [`SECURITY_ARCHITECTURE.md`](SECURITY_ARCHITECTURE.md)
- **Security Contact:** [`../security/SECURITY_CONTACT.md`](../security/SECURITY_CONTACT.md)
- **Security Model:** [`SECURITY_MODEL.md`](SECURITY_MODEL.md)
- **Threat Model:** [`THREAT_MODEL.md`](THREAT_MODEL.md)
- **Security Assumptions:** [`ASSUMPTIONS.md`](ASSUMPTIONS.md)
- **Protocol Invariants:** [`PROTOCOL_INVARIANTS.md`](PROTOCOL_INVARIANTS.md)
- **Audit Preparation:** [`AUDIT_PREPARATION.md`](AUDIT_PREPARATION.md)
- **Monitoring Guide:** [`MONITORING.md`](MONITORING.md)
- **Signer Compromise Emergency Playbook:** [`SIGNER-COMPROMISE-PLAYBOOK.md`](SIGNER-COMPROMISE-PLAYBOOK.md)
- **Risk Disclosures:** [`RISK_DISCLOSURES.md`](RISK_DISCLOSURES.md)
- **Security Policy:** [`../SECURITY.md`](../SECURITY.md)
- **Trust Verification Checklist:** [`TRUST_VERIFICATION_CHECKLIST.md`](TRUST_VERIFICATION_CHECKLIST.md)

---

## Release Integrity

- **Contract Authenticity & Deployment Statement:** [`CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md`](CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md)
- **PGP Key & Signing Step‑by‑Step:** [`PGP_KEY_AND_SIGNING_STEP_BY_STEP.md`](PGP_KEY_AND_SIGNING_STEP_BY_STEP.md)
- **Release Signing Workflow:** [`RELEASE_SIGNING.md`](RELEASE_SIGNING.md)
- **Reproducible Builds & Release Verification:** [`REPRODUCIBLE_BUILD.md`](REPRODUCIBLE_BUILD.md)

---

## Architecture & Specification

- **Architecture Overview:** [`ARCHITECTURE.md`](ARCHITECTURE.md)
- **Technical Specification:** [`SPEC.md`](SPEC.md)
- **Why Timelocks Matter:** [`TIMELOCK.md`](TIMELOCK.md)
- **Upgrade Policy:** [`UPGRADE_POLICY.md`](UPGRADE_POLICY.md)

---

## Architecture Diagrams

These diagrams illustrate the governance control chain and security
boundaries of the ATAMO protocol.

- **Governance Architecture:** [`architecture_diagram.svg`](architecture_diagram.svg)
- **Authority Boundaries:** [`authority_boundaries_diagram.svg`](authority_boundaries_diagram.svg)
- **Upgrade Governance Flow:** [`upgrade_flow_diagram.svg`](upgrade_flow_diagram.svg)

---

## Governance & Operations

- **Governance Model:** [`GOVERNANCE.md`](GOVERNANCE.md)
- **Operational Procedures:** [`OPERATIONS.md`](OPERATIONS.md)
- **Signer Runbook (Quick Reference):** [`RUNBOOK.md`](RUNBOOK.md)

---

## Integrations

- **Exchange Integration Overview:** [`EXCHANGE-INTEGRATION.md`](EXCHANGE-INTEGRATION.md)

---

## Build, Testing & Reproducibility

- **Build Guide:** [`BUILD.md`](BUILD.md)
- **Testing Guide:** [`../TESTING.md`](../TESTING.md)
- **Package Lock Explanation:** [`PACKAGE_LOCK.md`](PACKAGE_LOCK.md)

---

## Release Scripts

Scripts used to create and verify signed releases:

- `scripts/sign-release-example.sh`
- `scripts/verify-release-example.sh`

Release templates used during publication:

- `templates/ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-03-14.txt`
- `templates/deployment-manifest.json`
- `templates/deployment-records-full.json`

---

## Extended Documentation

- **Whitepaper:** [`WHITEPAPER.md`](WHITEPAPER.md)
