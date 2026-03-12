# THREAT_MODEL.md — ATAMO (ATMS)

This document describes the threat model for ATAMO’s governance-controlled ERC-20 system.

---

## 1) System Overview

Control chain:

**2-of-3 Safe** → **Timelock (Deliberation Period)** → **ATAMO Token Proxy (UUPS)** → **Implementation**

Primary objectives:
- remove single-key admin control
- enforce time delay for privileged operations
- make governance actions observable before execution

---

## 2) Assets to Protect

- **Token supply integrity:** totalSupply must never exceed MAX_SUPPLY
- **Admin authority integrity:** token owner must remain the Timelock proxy
- **Timelock authority integrity:** timelock owner must remain the Safe
- **Upgrade integrity:** upgrades must follow the commit/approve policy and timelock delay
- **Operational integrity:** scheduled operations must be cancellable before execution

---

## 3) Trust Assumptions

- At least **2 of 3 Safe signers** remain honest and uncompromised.
- Safe signers follow operational security.
- The deployed code matches verified source and the proxy is correctly linked.

---

## 4) Adversary Model

Adversary capabilities may include:
- compromise of one Safe signer
- phishing / social engineering against signers
- malware on a signing device
- manipulation of operator procedures
- attempting to exploit contract bugs

---

## 5) Mitigations (Design-Level)

- **2-of-3 Safe:** prevents single compromised signer from acting alone
- **Timelock minDelay:** provides detection and response time
- **Cancelable scheduled ops:** Safe can cancel suspicious ops before execution
- **Supply cap enforced on-chain:** MAX_SUPPLY cannot be exceeded
- **Upgrade commit/approve window:** prevents instant upgrades without prior public request
- **Timelock self-call restrictions:** timelock parameter changes/upgrades require scheduled self-call
- **Upgrade validation:** operators can validate storage safety before upgrade execution

---

## 6) Catastrophic Failure Conditions (Explicit)

- **Two Safe signers compromised simultaneously**
- **Critical smart contract vulnerability**
- **Operator error** (wrong calldata/target)

---

## 7) Non-Goals (Security)

ATAMO does **not** claim:
- decentralization guarantee
- censorship resistance guarantee
- price stability
- investment return expectation
