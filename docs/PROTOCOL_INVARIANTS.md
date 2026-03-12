# PROTOCOL_INVARIANTS.md --- ATAMO

This document defines the core invariants of the ATAMO protocol.

An invariant is a property that **must always remain true**, regardless
of upgrades, governance actions, or operational procedures.

Auditors, developers, and operators should treat violations of these
invariants as **critical failures**.

------------------------------------------------------------------------

# Invariant 1 --- Supply Cap

The total supply of ATAMO must **never exceed the hard-coded maximum
supply**.

Maximum supply:

200,000,000 ATAMO

Enforcement:

• `MAX_SUPPLY` constant in `SecureToken.sol`\
• `mintByTimelock` reverts if mint would exceed cap

Formal condition:

totalSupply() ≤ MAX_SUPPLY

------------------------------------------------------------------------

# Invariant 2 --- Token Owner Must Be Timelock

The token contract must always remain owned by the Timelock proxy.

Expected:

SecureToken.owner() == Timelock Proxy

Current mainnet value:

0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e

This prevents direct admin control by any externally owned account.

------------------------------------------------------------------------

# Invariant 3 --- Timelock Owner Must Be Safe

The Timelock contract must always remain owned by the Safe multisig.

Expected:

Timelock.owner() == Safe

Current mainnet value:

0xe3b72bdb899364ce86949746D31CCba5f384b949

This ensures governance actions require multisig consensus.

------------------------------------------------------------------------

# Invariant 4 --- No Direct EOA Control

No externally owned account (EOA) must directly control the token
contract.

The governance chain must always remain:

Safe → Timelock → Token

Any configuration that breaks this chain represents a critical
governance failure.

------------------------------------------------------------------------

# Invariant 5 --- Timelock Delay Cannot Be Zero

Timelock minimum delay must never be reduced to zero.

Current configuration:

minDelay = 172800 seconds (2 days)

Timelock delay ensures governance transparency and allows cancellation
of malicious operations.

------------------------------------------------------------------------

# Invariant 6 --- Storage Layout Safety

Upgradeable contracts must preserve storage layout compatibility.

Rules:

• existing storage variables must not be reordered\
• existing variable types must not change\
• storage gaps must not increase

Before any upgrade, storage compatibility must pass validation:

npm run validate:token\
npm run validate:timelock

------------------------------------------------------------------------

# Invariant 7 --- Upgrade Authorization Pipeline

Token upgrades must always follow the protected pipeline:

requestUpgrade(commitHash) ↓ wait delay ↓
approveUpgrade(newImplementation, secret, nonce) ↓
upgradeToAndCall(newImplementation)

Upgrades that bypass this pipeline must be considered invalid.

------------------------------------------------------------------------

# Invariant 8 --- Timelock Scheduling Required

All privileged actions must be scheduled through the Timelock.

Examples:

• minting tokens\
• pausing transfers\
• unpausing transfers\
• upgrading contracts

Direct execution without scheduling must be impossible.

------------------------------------------------------------------------

# Invariant 9 --- Governance Transparency

All privileged operations must be visible onchain before execution.

Observable events:

Timelock: • OperationScheduled • OperationExecuted • OperationCancelled

Token: • Upgraded • Paused • Unpaused • Transfer (mint events)

------------------------------------------------------------------------

# Invariant 10 --- Guardian Disabled

The guardian role is intentionally disabled.

Expected value:

guardian() == address(0)

This removes the possibility of a single emergency authority overriding
governance.

------------------------------------------------------------------------

# Verification Checklist

Operators should periodically verify:

SecureToken.owner() SecureToken.timelock() Timelock.owner()
Timelock.minDelay() Timelock.guardian() SecureToken.totalSupply()

Values must match the deployment record in:

docs/DEPLOYMENT.md

------------------------------------------------------------------------

# Related Documentation

See:

docs/SECURITY_ARCHITECTURE.md\
docs/SECURITY_MODEL.md\
docs/THREAT_MODEL.md\
docs/UPGRADE_POLICY.md\
docs/RISK_DISCLOSURES.md

------------------------------------------------------------------------

# Final Principle

Protocol invariants define the **non-negotiable security guarantees** of
ATAMO.

All upgrades, governance decisions, and operational procedures must
preserve these invariants.
