# ATAMO Security Policy

This document defines the responsible disclosure process for reporting
security vulnerabilities in the ATAMO protocol.

ATAMO is security‑sensitive infrastructure software deployed on a public
blockchain. Vulnerabilities should be reported privately to allow time
for assessment and mitigation before public disclosure.

For an overview of the protocol security architecture see:

docs/SECURITY.md

---

## Security Contact

Primary contact:

security@atamo-atms.org

Subject line:

[ATAMO Security] <short description>

If possible, encrypt sensitive reports using the ATAMO release PGP key
published in this repository.

---

## Reporting Guidelines

Please include the following information in your report:

• Description of the vulnerability  
• Affected contracts, scripts, or documentation  
• Steps required to reproduce the issue  
• Proof‑of‑concept (PoC) if available and safe to share  
• Potential impact and attack scenario  
• Suggested mitigation if known  

Clear and reproducible reports help reduce response time.

---

## Please Do Not

• Open public GitHub issues describing vulnerabilities  
• Publish exploit code before coordination  
• Attempt to exploit vulnerabilities on mainnet  
• Publicly disclose findings before a fix is available

Responsible disclosure helps protect users and ecosystem participants.

---

## Response Process

After receiving a report we will:

1. Acknowledge receipt of the report
2. Evaluate severity and impact
3. Reproduce and validate the vulnerability
4. Prepare mitigation or fix if required
5. Coordinate responsible disclosure timeline

Communication with the reporter will be maintained during the process.

---

## Scope

This policy applies to the following repository components:

• Solidity contracts in `contracts/`
• Governance and deployment scripts in `scripts/`
• Monitoring and operational procedures
• Security‑critical documentation

Third‑party dependencies are covered by their respective projects.

---

## Upgrade Governance Security

Protocol upgrades cannot be executed instantly.

Upgrades require:

• 2‑of‑3 Safe multisig approval  
• Timelock scheduling and delay  
• On‑chain execution after delay  
• Storage‑layout validation prior to upgrade  

Production control chain:

Safe Multisig → Timelock → Token Proxy → Implementation

---

## Acknowledgements

Responsible security researchers who disclose vulnerabilities may be
acknowledged publicly after coordinated disclosure.

Thank you for helping improve the security of the ATAMO protocol.