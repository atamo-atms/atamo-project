# ATAMO Security Overview

This document describes the security architecture and operational
security model of the ATAMO protocol.

For vulnerability reporting procedures see the repository SECURITY.md.

ATAMO is designed around a single core rule:

**No single private key can control the token.**

Administrative authority is separated across governance layers to reduce
the risks commonly associated with centralized ERC‑20 tokens.

---

## Governance Security Model

Privileged operations require the following sequence:

1. Multisig approval (2‑of‑3 Safe)
2. Scheduling through the Timelock contract
3. Mandatory delay period
4. Public execution onchain

This architecture ensures administrative actions are visible before
execution.

Control chain:

Safe Multisig → Timelock → Token Proxy → Implementation

---

## Privileged Actions

The following operations are restricted to governance:

• Minting new tokens  
• Contract upgrades  
• Protocol configuration changes  
• Emergency administrative actions

All such operations must pass through the multisig + timelock pipeline.

---

## Upgradeability Risk

ATAMO uses a UUPS upgradeable proxy architecture.

While upgradeability enables maintenance and security fixes, it
introduces governance risk.

Mitigations:

• Multisig approval requirement  
• Mandatory timelock delay  
• Publicly visible governance scheduling  
• Storage‑layout compatibility validation before execution

Upgrade validation commands:

npm run validate:token  
npm run validate:timelock

See: `UPGRADE_POLICY.md`

---

## Supply Protection

Token supply rules:

• Only the Timelock contract may mint
• Minting requires multisig approval and timelock delay
• Total supply cannot exceed the defined maximum

Maximum supply:

200,000,000 ATAMO

---

## Key Compromise Scenarios

Compromise of one signer:

Insufficient for governance control.

Compromise of two signers:

Governance control could be lost.

The timelock delay provides time for detection and response but does not
fully eliminate governance risk.

---

## Operational Monitoring

Operators should monitor:

• Safe multisig transaction queue  
• Timelock `OperationScheduled` events  
• Timelock execution events  
• Token mint events  
• Token upgrade events  

See:

MONITORING.md

---

## Operational Security Documents

Additional operational security procedures are described in:

• SIGNER-COMPROMISE-PLAYBOOK.md  
• OPERATIONS.md  
• RUNBOOK.md

These documents define response procedures for governance and signer
incidents.