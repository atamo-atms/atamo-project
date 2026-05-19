# ATAMO Security Assumptions

This document describes the external assumptions required for the ATAMO
protocol security guarantees to hold.

These assumptions define the conditions under which the deployed smart
contracts, governance system, participation layer, operational processes,
and release-verification procedures are expected to operate securely.

ATAMO enforces significant on-chain protections, but no blockchain system
can eliminate all trust assumptions.

> Note:
>
> The canonical documentation filename in the repository structure is:
>
> ```text
> docs/ASSUMPTIONS.md
> ```
>
> Ensure references throughout the repository consistently use
> `ASSUMPTIONS.md`.

---

# Ethereum Network Security

ATAMO relies on the security and availability of Ethereum mainnet.

The protocol assumes:

- Ethereum consensus remains secure
- canonical chain finality behaves normally
- transactions are processed by the network
- blocks continue to be produced normally
- chain reorganizations remain within expected conditions
- Ethereum cryptographic primitives remain secure

Extreme Ethereum-level failures may impact governance execution,
monitoring, or token operation.

---

# Safe Signer Integrity

The governance system assumes that fewer than two Safe signers are
simultaneously compromised.

The deployed Safe uses a:

```text
2-of-3 threshold
```

If enough signers collude or become compromised, they may authorize
malicious governance actions.

However:

- governance actions still require timelock scheduling
- actions remain publicly visible before execution
- execution delay provides time for detection and response

---

# Timelock Integrity

The protocol assumes the Timelock proxy and implementation behave
according to their verified source code and deployed bytecode.

Security assumptions include:

- scheduled operations cannot bypass delay enforcement
- unauthorized execution is prevented
- timelock ownership remains assigned to the Safe
- timelock upgrades remain self-governed
- timelock storage integrity remains preserved across upgrades

If the timelock becomes compromised, governance protections may fail.

---

# SecureToken Integrity

The protocol assumes the SecureToken proxy and implementation behave
according to their verified source code.

Security assumptions include:

- supply cap enforcement remains intact
- minting remains timelock-restricted
- pause control remains timelock-restricted
- upgrade authorization remains enforced
- proxy storage layout remains compatible across upgrades

Unauthorized or unsafe upgrades could compromise protocol security.

---

# Participation Vault Integrity

The protocol assumes the `ATMSParticipationVault` behaves according to
its verified source code.

Security assumptions include:

- staking accounting remains correct
- reward accounting remains internally consistent
- proposal tracking remains accurate
- support-weight accounting remains consistent
- participation-right calculations remain correct

The Participation Vault does not directly execute token governance
actions.

However, incorrect vault behavior may affect participation signaling,
proposal coordination, or reward accounting.

---

# TokenActionRecorder Integrity

The protocol assumes the `TokenActionRecorder` correctly stores proposal
metadata and timelock execution parameters.

Security assumptions include:

- stored governance-action records remain accurate
- operation identifiers are computed correctly
- timelock execution arguments remain unchanged after recording
- only the Safe can create governance proposals

The recorder is not itself a governance executor.

---

# Smart Contract Correctness

Security guarantees assume:

- deployed contracts are free from critical vulnerabilities
- deployed bytecode matches published source code
- storage layouts remain upgrade-compatible
- upgrade validation is performed before deployment
- deployment parameters are correct

Independent audits, reproducible builds, and public verification help
reduce risk but cannot guarantee absence of vulnerabilities.

---

# Upgrade Governance Process

The protocol assumes upgrades follow the defined governance pipeline.

SecureToken upgrades require:

```text
Safe approval
        ↓
Timelock scheduling
        ↓
Mandatory delay
        ↓
approveUpgrade(...)
        ↓
upgradeTo(...)
```

Timelock upgrades require successful timelock self-execution.

The protocol assumes:

- upgrade validation is performed before deployment
- implementation bytecode is reviewed before approval
- storage-layout compatibility is verified
- upgrade manifests accurately describe deployed code

---

# Governance Monitoring

Operational safety assumes governance activity is actively monitored.

Monitoring may include:

- Safe transaction monitoring
- timelock operation monitoring
- mint-event monitoring
- upgrade-event monitoring
- custom monitoring scripts
- blockchain explorers
- event-indexing systems

The timelock delay is only effective if suspicious actions are detected
before execution.

---

# Release Signing and Manifest Integrity

The protocol assumes official releases are authenticated through:

- signed Git tags
- PGP-signed manifests
- SHA256 checksums
- reproducible builds
- published deployment records

Users are expected to independently verify:

- signatures
- manifests
- release artifacts
- contract addresses
- deployment authenticity

before relying on the protocol.

---

# Key Management Assumptions

The protocol assumes Safe signers follow strong operational security
practices.

Expected practices include:

- hardware-wallet usage
- offline seed backups
- phishing resistance
- malware-resistant systems
- secure transaction review
- Safe transaction simulation before signing

Compromise of signer devices or signing workflows may compromise
governance integrity.

Operational guidance is described in:

```text
docs/RUNBOOK.md
```

---

# Monitoring Infrastructure Assumptions

Operational monitoring assumes:

- RPC providers remain available
- monitoring infrastructure remains operational
- event subscriptions remain functional
- monitoring alerts are reviewed promptly

Monitoring failures may delay detection of suspicious governance
activity.

---

# Public Verification Assumptions

The protocol assumes users independently verify:

- contract addresses
- verified source code
- deployment manifests
- signed release artifacts
- governance activity

Users who rely solely on third-party websites, social media posts,
or unofficial interfaces may be exposed to phishing or misinformation.

---

# Repository Integrity

The protocol assumes the official repository remains under legitimate
maintainer control.

Users are expected to verify:

- signed release manifests
- release checksums
- deployment statements
- Git tag authenticity

before trusting repository contents.

---

# Operational Security Assumptions

ATAMO security also depends on operational discipline.

This includes:

- secure deployment procedures
- secure release-signing procedures
- careful upgrade review
- governance transparency
- continuous monitoring
- secure infrastructure management

Human operational failures may weaken otherwise-correct smart-contract
security guarantees.

---

# Summary

The ATAMO protocol enforces strong on-chain protections through:

- multisig governance
- timelock enforcement
- upgrade authorization controls
- participation-layer separation
- public governance visibility
- deterministic release verification

However, the security model ultimately depends on:

- Ethereum network security
- Safe signer integrity
- correct smart-contract behavior
- secure operational procedures
- active governance monitoring
- correct release verification practices

Users should independently verify all critical governance and deployment
information before relying on the protocol.
