# ATAMO Security Policy

This document defines the responsible disclosure process for reporting
security vulnerabilities affecting the ATAMO protocol.

ATAMO is security-sensitive infrastructure software deployed on a public
blockchain. Vulnerabilities should be reported privately to allow time
for assessment, mitigation, and coordinated disclosure before public
publication.

For an overview of the protocol architecture and trust model see:

- `README.md`
- `docs/ARCHITECTURE.md`
- `docs/SECURITY_ARCHITECTURE.md`
- `docs/THREAT_MODEL.md`

---

# Security Contact

Primary security contact:

```text
security@atamo-atms.org
```

Recommended subject line:

```text
[ATAMO Security] <short description>
```

If possible, encrypt sensitive reports using the ATAMO release PGP key
published in this repository.

---

# Reporting Guidelines

Please include the following information in your report:

- Description of the vulnerability
- Affected contracts, scripts, infrastructure, or documentation
- Steps required to reproduce the issue
- Proof-of-concept (PoC), if available and safe to share
- Potential impact and attack scenario
- Suggested mitigation, if known

Clear and reproducible reports help reduce response time and improve
triage accuracy.

---

# Please Do Not

Do not:

- Open public GitHub issues describing vulnerabilities
- Publish exploit code before coordination
- Attempt exploitation against Ethereum mainnet deployments
- Perform phishing or social-engineering attacks
- Attempt denial-of-service attacks against public infrastructure
- Publicly disclose findings before coordinated disclosure

Responsible disclosure helps protect users and ecosystem participants.

---

# Response Process

After receiving a report we will attempt to:

1. Acknowledge receipt of the report
2. Evaluate severity and impact
3. Reproduce and validate the issue
4. Prepare mitigation or remediation if required
5. Coordinate disclosure timeline if applicable

Communication with the reporter will be maintained during the process
when possible.

Response times are not guaranteed.

---

# Scope

This policy applies to the following repository components:

## Smart Contracts

- `contracts/SecureToken.sol`
- `contracts/Timelock.sol`
- `contracts/ATMSParticipationVault.sol`
- `contracts/TokenActionRecorder.sol`

## Operational Components

- Governance and deployment scripts in `scripts/`
- Monitoring infrastructure and monitoring scripts
- Release signing and verification process
- Security-critical operational procedures
- Security-critical documentation

Third-party dependencies and external infrastructure are governed by
their respective maintainers and providers.

---

# Governance and Upgrade Security

ATAMO governance actions cannot execute instantly.

Privileged actions require:

- Safe multisig approval
- Timelock scheduling
- Timelock delay enforcement
- Public on-chain visibility before execution

The deployed governance chain is:

```text
Safe Multisig
        ↓
Timelock Proxy
        ↓
SecureToken Proxy
        ↓
SecureToken Implementation
```

The Participation Vault is a separate participation and registry layer.
It does not directly execute token governance actions.

---

# Upgrade Security

## SecureToken Upgrades

SecureToken upgrades require:

- Timelock-controlled execution
- Explicit upgrade approval
- Matching implementation approval
- Upgrade commit validation
- UUPS authorization

Upgrade flow:

```text
requestUpgrade(commitHash)
        ↓
mandatory delay
        ↓
approveUpgrade(newImplementation, secret, nonce)
        ↓
upgradeTo(newImplementation)
```

## Timelock Upgrades

Timelock upgrades must be executed through the timelock itself.

The timelock UUPS authorization logic only permits upgrades initiated
through successful timelock self-execution.

---

# Important Security Assumptions

The protocol security model assumes:

- Ethereum mainnet operates correctly
- Safe signer private keys remain secure
- Safe threshold configuration remains correct
- Timelock ownership remains assigned to the Safe
- Token ownership remains assigned to the timelock
- Deployment verification data remains accurate

Compromise of sufficient Safe signers may allow malicious governance
actions after the enforced timelock delay.

Users are expected to independently monitor governance activity.

---

# Bug Bounty

ATAMO does not currently operate a public bug bounty program unless
explicitly announced through official channels.

Submission of a vulnerability report does not guarantee compensation.

---

# Disclosure Policy

When practical and safe, validated vulnerabilities may be disclosed
publicly after mitigation or remediation is available.

Disclosure timing may vary depending on severity, exploitability,
ecosystem impact, and deployment status.

---

# Acknowledgements

Security researchers who responsibly disclose vulnerabilities may be
acknowledged publicly after coordinated disclosure.

Thank you for helping improve the security of the ATAMO protocol.
