# ATAMO Security Architecture

This document describes the security design of the ATAMO protocol and
the mechanisms used to protect governance authority, token supply, and
upgrade safety.

ATAMO replaces the traditional single-administrator model used by many
ERC-20 tokens with layered governance controls enforced onchain.

---

# Security Objectives

The protocol security model focuses on protecting:

- **token supply integrity**
- **governance authority integrity**
- **upgrade integrity**
- **operational transparency**

Primary design goal:

**No single private key can control the ATAMO token.**

---

# Governance Control Chain

Administrative authority follows a strict execution chain.


Safe Multisig (2-of-3)
↓
Timelock Proxy
↓
ATAMO Token Proxy
↓
Token Implementation


Each layer enforces additional constraints on the layer above it.

---

# Layer 1 — Multisig Governance

The Safe multisig acts as the root governance authority.

Properties:

- threshold: **2-of-3 signers**
- prevents unilateral signer control
- all governance actions require multisig approval

Even after multisig approval, actions cannot execute immediately.

---

# Layer 2 — Timelock Enforcement

The timelock contract enforces a mandatory waiting period between
proposal and execution.

Parameters:


minDelay: 2 days
gracePeriod: 14 days
guardian: disabled


Timelock guarantees:

- governance actions must be scheduled before execution
- scheduled operations are visible onchain
- suspicious operations can be cancelled before execution

The delay provides a monitoring window for users and observers.

---

# Layer 3 — Token Access Control

The token contract itself enforces strict permission rules.

Restrictions:

- only the timelock may mint tokens
- only the timelock may pause or unpause transfers
- only the timelock may authorize upgrades

The token owner is permanently set to the timelock proxy.

This eliminates direct administrative control from externally owned
accounts.

---

# Supply Protection

ATAMO supply is protected by contract-level constraints.

Rules:

- `MAX_SUPPLY` enforced in the token contract
- minting only through timelock governance
- minting disabled while token is paused

Maximum mintable supply:


200,000,000 ATAMO


---

# Upgrade Security

ATAMO uses the **UUPS upgradeable proxy architecture**.

Upgrades follow a protected pipeline implemented in the token contract.


requestUpgrade(commitHash)
↓
mandatory delay
↓
approveUpgrade(newImplementation, secret, nonce)
↓
upgradeTo / upgradeToAndCall


Additional protections:

- upgrades require multisig approval
- upgrades must be scheduled through the timelock
- storage layout compatibility must be validated

Validation commands:


npm run validate:token
npm run validate:timelock


---

# Governance Monitoring

Governance activity should be monitored continuously.

Important events include:

### Timelock Events

- `OperationScheduled`
- `OperationExecuted`
- `OperationCancelled`

### Token Events

- `Upgraded`
- `Paused`
- `Unpaused`
- `Transfer` (mint events)

Monitoring tools may include:

- Etherscan alerts
- OpenZeppelin Defender
- custom monitoring scripts
- external indexers

---

# Catastrophic Risk Conditions

The following scenarios represent protocol-level risk:

- compromise of two Safe signers
- critical smart contract vulnerability
- severe operational error

The timelock provides a detection window but cannot fully eliminate
these risks.

---

# Security Model Summary

Security is enforced through layered constraints:


multisig consensus
+
timelock delay
+
permissioned token controls
+
upgrade validation


Together these mechanisms significantly reduce traditional ERC-20
administrative risks.

---

# Related Security Documents


docs/SECURITY_MODEL.md
docs/THREAT_MODEL.md
docs/RISK_DISCLOSURES.md
docs/SIGNER-COMPROMISE-PLAYBOOK.md
docs/UPGRADE_POLICY.md


These documents provide deeper analysis of threats, assumptions, and
operational response procedures.