# ATAMO — Signer Compromise Emergency Playbook

# Purpose

This document defines the emergency response procedure if a Safe signer
key, hardware wallet, seed phrase, signing workstation, browser
environment, or signing session is suspected to be compromised.

Goals:

- prevent malicious governance execution
- contain attacker access rapidly
- preserve governance integrity
- preserve public trust through transparency
- safely restore operational control

ATAMO governance control chain:

2-of-3 Safe
↓
Timelock Proxy
↓
ATAMO Token Proxy
↓
Token Implementation

Mainnet governance addresses:

Safe:
0xe3b72bdb899364ce86949746D31CCba5f384b949

Timelock Proxy:
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8

ATAMO Token Proxy:
0x38604c42c16e29BbFbc5479668453f18cB6cf335

---

# What Counts as a Compromise

Trigger emergency procedures immediately if any of the following occur:

- hardware wallet lost or stolen
- seed phrase exposed, photographed, copied, or typed anywhere
- malware detected on signing machine
- unexpected Safe transaction appears
- unexplained signing prompt appears
- wallet reconnects or disconnects unexpectedly
- remote access software installed
- browser extension compromise suspected
- clipboard hijacking suspected
- phishing attempt succeeded
- seed phrase entered into any website or software
- unauthorized transaction signature suspected
- Safe transaction queue contains unexplained operations

Suspicion alone is sufficient.

Do not wait for proof.

---

# Immediate Response (First 10 Minutes)

The compromised signer must NOT begin technical investigation first.

Immediately:

1. Disconnect the device from the internet
2. Power off the machine if compromise is suspected
3. Disconnect hardware wallet
4. Stop all signing activity
5. Contact other signers immediately
6. Use voice or direct phone communication when possible

Reason:

An attacker may already possess remote access or session control.

---

# Emergency Mode Activation

Any signer may declare Emergency Mode.

Once Emergency Mode is declared:

- stop all non-emergency governance actions
- suspend upgrades
- suspend mint operations
- suspend treasury operations
- focus exclusively on containment and signer replacement

Normal governance should not resume until containment is complete.

---

# Why the Architecture Provides Response Time

ATAMO intentionally uses layered governance controls.

The combination of:

- multisig approval requirements
- timelock delay enforcement
- public operation scheduling
- timelock cancellation

creates time to detect and stop malicious governance actions before
execution.

This delay window is a critical security property.

---

# Step 1 — Inspect Timelock Activity

Inspect the Timelock Proxy:

0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8

Review:

- queued operations
- scheduled operations
- recent executions
- suspicious calldata
- unexpected upgrade actions
- ownership-transfer attempts
- delay-reduction attempts

Important events:

- OperationScheduled
- OperationExecuted
- OperationCancelled

If any unknown operation exists, assume active attack conditions.

---

# Step 2 — Cancel Suspicious Operations

Using the Safe multisig:

Call:

Timelock.cancel(operationId)

The operationId is obtained from the OperationScheduled event.

Priority targets for cancellation:

- upgrade operations
- ownership changes
- delay reductions
- treasury transfers
- mint operations
- role grants
- rescue operations
- arbitrary external calls

Cancellation is the primary containment mechanism.

---

# Step 3 — Freeze Governance Activity

After suspicious operations are cancelled:

- stop all normal governance actions
- avoid unrelated executions
- avoid introducing additional state changes
- assume attacker persistence attempts may continue

Continue monitoring until signer replacement is complete.

---

# Step 4 — Replace the Compromised Signer

Using Safe governance:

- remove compromised signer
- add replacement signer
- verify threshold configuration
- verify owner list

Replacement signer requirements:

- fresh hardware wallet strongly recommended
- new seed phrase generated offline
- seed phrase never photographed
- seed phrase never stored digitally
- dedicated signing environment preferred

After replacement:

- verify Safe owners
- verify threshold remains correct
- verify compromised signer removed permanently

---

# Step 5 — Re-Establish Governance Integrity

Verify critical on-chain ownership values.

## Token Verification

owner() ==
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8

timelock() ==
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8

## Timelock Verification

owner() ==
0xe3b72bdb899364ce86949746D31CCba5f384b949

guardian() ==
0x0000000000000000000000000000000000000000

## Additional Verification

Confirm:

- no unexpected implementation upgrade occurred
- no unauthorized mint occurred
- no timelock delay reduction occurred
- no treasury drain occurred
- no ownership transfer occurred

---

# Step 6 — Public Disclosure

Within a reasonable timeframe after containment:

Publish:

- high-level incident summary
- whether governance actions were attempted
- whether malicious scheduling occurred
- whether execution occurred
- whether minting or upgrades occurred
- whether treasury assets moved
- confirmation of signer replacement

Transparency reduces panic and misinformation.

Do not disclose sensitive operational details that could help attackers.

---

# Step 7 — Recovery Rules for Compromised Signer

The compromised signer must NEVER:

- reuse the compromised wallet
- restore the compromised seed
- reconnect compromised signing devices
- continue using compromised browser environments
- trust the previous environment again

Treat compromised keys as permanently unsafe.

---

# Preventive Operational Rules

Each signer should:

- use dedicated signing hardware
- avoid daily browsing on signing devices
- minimize installed browser extensions
- keep systems updated
- use hardware-wallet verification screens
- verify transaction calldata carefully
- maintain offline backups securely
- never type seed phrases into computers
- never sign transactions they do not fully understand

Operational discipline is part of protocol security.

---

# Worst-Case Scenario

If two Safe signers are simultaneously compromised or collude
maliciously, governance control can be lost.

The timelock still provides a delay window, but cannot guarantee
recovery in all cases.

This is the primary governance trust assumption of the protocol.

---

# Related Documentation

docs/SECURITY_MODEL.md
docs/SECURITY_ARCHITECTURE.md
docs/MONITORING.md
docs/OPERATIONS.md
docs/RUNBOOK.md
docs/THREAT_MODEL.md

---

# Final Principle

The blockchain cannot prevent human mistakes.

The timelock exists to provide time to detect, review, and respond.

This playbook exists to ensure that time is used effectively.
