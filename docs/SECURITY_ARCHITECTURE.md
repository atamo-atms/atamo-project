# SECURITY_ARCHITECTURE.md --- ATAMO

This document summarizes the security architecture of the ATAMO protocol
and links together the core security components of the system.

ATAMO is designed to eliminate the traditional single-admin-key model
used by many ERC‑20 tokens and replace it with layered governance
controls.

------------------------------------------------------------------------

# Security Objectives

The security design focuses on protecting:

• token supply integrity\
• governance authority integrity\
• upgrade integrity\
• operational integrity

Primary design goal:

**No single private key can control the token.**

------------------------------------------------------------------------

# Control Chain

Administrative control follows a strict chain:

Safe Multisig (2-of-3)\
↓\
Timelock (Deliberation Period)\
↓\
ATAMO Token Proxy (UUPS)\
↓\
Token Implementation

This layered structure separates authority across multiple enforcement
layers.

------------------------------------------------------------------------

# Layer 1 --- Multisig Governance

The Safe multisig acts as the root governance authority.

Properties:

• threshold: 2-of-3\
• prevents unilateral signer control\
• every administrative action requires multisig consensus

Even with multisig approval, actions cannot execute immediately.

------------------------------------------------------------------------

# Layer 2 --- Timelock Enforcement

The Timelock contract enforces a mandatory waiting period before
privileged actions execute.

Parameters:

• minDelay: 2 days\
• gracePeriod: 14 days\
• guardian: disabled

Timelock guarantees:

• actions must be scheduled before execution\
• actions are publicly visible before execution\
• suspicious actions can be cancelled before execution

------------------------------------------------------------------------

# Layer 3 --- Token Access Control

The token contract itself has strict permission controls.

Restrictions:

• only the timelock may mint\
• only the timelock may pause/unpause\
• only the timelock may authorize upgrades

The token owner is permanently set to the Timelock proxy.

------------------------------------------------------------------------

# Supply Protection

Supply is protected by hard‑coded rules:

• MAX_SUPPLY enforced in contract\
• minting only through timelock governance\
• minting blocked while paused

Maximum mintable supply:

200,000,000 ATAMO

------------------------------------------------------------------------

# Upgrade Security

ATAMO uses a **UUPS upgradeable proxy architecture**.

Upgrades follow a protected pipeline:

requestUpgrade(commitHash)\
↓\
wait delay\
↓\
approveUpgrade(newImplementation, secret, nonce)\
↓\
upgradeToAndCall(newImplementation)

Additional protections:

• upgrades require multisig approval\
• upgrades require timelock scheduling\
• storage layout compatibility must be validated before upgrades

Validation commands:

npm run validate:token\
npm run validate:timelock

------------------------------------------------------------------------

# Operational Monitoring

Governance activity should be monitored continuously.

Key events:

Timelock: • OperationScheduled\
• OperationExecuted\
• OperationCancelled

Token: • Upgraded\
• Paused\
• Unpaused\
• Transfer (mint events)

Monitoring tools may include:

• Etherscan alerts\
• OpenZeppelin Defender\
• custom indexers

------------------------------------------------------------------------

# Catastrophic Risk Conditions

The following scenarios represent system-level risk:

• compromise of two Safe signers\
• critical smart contract vulnerability\
• severe operational error

The timelock provides a detection window but cannot eliminate these
risks.

------------------------------------------------------------------------

# Related Security Documents

See also:

docs/SECURITY_MODEL.md\
docs/THREAT_MODEL.md\
docs/RISK_DISCLOSURES.md\
docs/SIGNER-COMPROMISE-PLAYBOOK.md\
docs/UPGRADE_POLICY.md

------------------------------------------------------------------------

# Final Principle

Security is enforced through layered constraints:

multisig consensus\
+ timelock delay\
+ permissioned token controls\
+ upgrade validation

Together these mechanisms significantly reduce traditional ERC‑20
administrative risks.
