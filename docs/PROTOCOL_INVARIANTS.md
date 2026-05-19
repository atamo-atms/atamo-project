# ATAMO Protocol Invariants

This document defines the core invariants of the ATAMO protocol.

An invariant is a property that must always remain true regardless of:

- upgrades
- governance operations
- deployment procedures
- administrative actions
- operational workflows

Violation of a protocol invariant should be treated as a critical
security failure.

---

# Purpose

These invariants define the non-negotiable security guarantees enforced
by the ATAMO governance architecture.

Auditors, operators, integrators, and governance signers should verify
that all future upgrades and operational changes preserve these
properties.

---

# Invariant 1 — Maximum Supply Enforcement

The total ATMS supply must never exceed the hard-coded maximum supply.

Maximum supply:

```text
200,000,000 ATMS
```

Enforcement mechanism:

- `MAX_SUPPLY` constant in `SecureToken.sol`
- `mintByTimelock(...)` reverts if minting exceeds cap

Formal condition:

```text
totalSupply() <= MAX_SUPPLY
```

Any state violating this condition is invalid.

---

# Invariant 2 — Timelock Controls Token Administration

All privileged token administration must remain restricted to the
timelock governance layer.

Expected:

```text
SecureToken.owner() == Timelock Proxy
```

Current mainnet value:

```text
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
```

This prevents direct administrative control by an externally owned
account (EOA).

---

# Invariant 3 — Safe Controls Timelock Governance

The Timelock contract must remain controlled by the ATAMO Custodian
Safe multisig.

Expected:

```text
Timelock.owner() == Safe
```

Current mainnet value:

```text
0xe3b72bdb899364ce86949746D31CCba5f384b949
```

This ensures governance actions require multisig consensus.

---

# Invariant 4 — Governance Chain Integrity

The governance chain must always remain:

```text
Safe → Timelock → Token Proxy
```

No EOA may directly control the token.

Any configuration bypassing the governance chain represents a critical
security failure.

---

# Invariant 5 — Timelock Delay Enforcement

Privileged operations must remain subject to an enforced governance
delay.

Current configuration:

```text
minDelay = 172800 seconds (48 hours)
```

The delay provides:

- public visibility
- review time
- cancellation opportunity
- monitoring window

A zero-delay configuration would invalidate the governance security
model.

---

# Invariant 6 — Timelock Scheduling Required

Privileged actions must require timelock scheduling before execution.

Protected operations include:

- minting
- pausing
- unpausing
- upgrades
- timelock parameter changes

Direct privileged execution without scheduling must remain impossible.

---

# Invariant 7 — Upgrade Authorization Pipeline

Token upgrades must follow the protected authorization pipeline.

Required sequence:

```text
requestUpgrade(commitHash)
        ↓
timelock delay
        ↓
approveUpgrade(newImplementation, secret, nonce)
        ↓
upgradeToAndCall(newImplementation, data)
```

Bypassing this sequence invalidates the upgrade model.

---

# Invariant 8 — Storage Layout Compatibility

Upgradeable contracts must preserve storage compatibility.

Forbidden actions:

- reordering storage variables
- changing variable types
- deleting existing storage
- shrinking reserved storage safety gaps incorrectly

Allowed pattern:

- append-only storage extension

Validation commands:

```bash
npm run validate:token
npm run validate:timelock
```

Validation must pass before upgrades.

---

# Invariant 9 — Governance Transparency

Privileged governance actions must remain publicly observable on-chain
before execution.

Observable timelock events include:

- `OperationScheduled`
- `OperationExecuted`
- `OperationCancelled`

Observable token events include:

- `Upgraded`
- `Paused`
- `Unpaused`
- `Transfer`

This transparency is a core part of the governance security model.

---

# Invariant 10 — Guardian Disabled in Production

The guardian role is intentionally disabled on production mainnet.

Expected value:

```text
guardian() == address(0)
```

This removes single-party emergency override authority.

Guardian logic may still exist in code and local tests, but production
mainnet governance keeps it disabled.

---

# Invariant 11 — No Unlimited Mint Authority

No contract, signer, or governance path may bypass the hard supply cap.

Even successful governance execution must remain bounded by:

```text
MAX_SUPPLY
```

Governance cannot mint beyond the cap.

---

# Invariant 12 — Proxy Address Stability

The user-facing ATMS token address must remain the proxy address.

Official ATMS proxy:

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

Users and exchanges must never interact with implementation contracts
directly.

Upgrades must preserve proxy continuity.

---

# Invariant 13 — No Hidden Administrative Path

There must never exist a hidden or undocumented administrative control
path outside the declared governance architecture.

Privileged actions must remain restricted to:

```text
Safe → Timelock → Proxy
```

Undocumented backdoors or privileged bypasses violate protocol
integrity.

---

# Operational Verification Checklist

Operators should periodically verify:

```text
SecureToken.owner()
SecureToken.timelock()
Timelock.owner()
Timelock.minDelay()
Timelock.guardian()
SecureToken.totalSupply()
```

Values should match:

```text
docs/DEPLOYMENT.md
```

---

# Recommended Verification Frequency

Recommended checks:

- after deployments
- after upgrades
- after governance changes
- periodically during operation

Monitoring systems should also track:

- scheduled governance operations
- upgrade scheduling
- ownership changes
- delay parameter changes

---

# Related Documentation

Additional documentation:

```text
docs/ARCHITECTURE.md
docs/SECURITY_ARCHITECTURE.md
docs/SECURITY_MODEL.md
docs/THREAT_MODEL.md
docs/UPGRADE_POLICY.md
docs/MONITORING.md
docs/RISK_DISCLOSURES.md
```

---

# Final Principle

Protocol invariants define the permanent security boundaries of ATAMO.

All upgrades, governance operations, deployment procedures, and
operational processes must preserve these invariants at all times.
