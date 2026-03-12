# ATAMO — Signer Compromise Emergency Playbook

## Purpose

This document defines the emergency response procedure if a Safe signer key, hardware wallet, recovery phrase, or signing environment is suspected to be compromised.

Goals:

- prevent malicious execution of privileged operations
- preserve user trust through fast containment and transparency
- recover governance control safely

Assumed control model:

**2-of-3 Safe** → **Timelock** → **ATAMO Token Proxy**

---

## What Counts as a Compromise

Trigger emergency mode immediately if any of the following occur:

- hardware wallet lost or stolen
- seed phrase exposed, photographed, copied, or typed into any device
- malware detected on a signing device
- unexpected Safe transaction appears
- any transaction requested signature that the signer did not initiate
- wallet suddenly disconnects/reconnects in suspicious ways
- the signer was phished or entered seed words anywhere
- remote access software was installed on the signing machine

**Rule:** suspicion alone is sufficient. Proof is not required.

---

## Immediate Response (First 10 Minutes)

The compromised signer must **not investigate first**.

1. Disconnect signing device from the internet
2. Power off the device
3. Do **not** reconnect the hardware wallet
4. Contact the other signers immediately (**voice / phone preferred**)

Reason: an attacker may already have remote access.

---

## Emergency Mode Activation

Any signer may declare **Emergency Mode**.

Once declared:

- stop normal operations
- do not schedule routine proposals
- focus only on containment and signer replacement

---

## Why This Works

ATAMO’s security assumes mistakes happen.

The combination of:

- **multisig threshold**
- **timelock delay**
- **timelock cancel function**

creates response time to stop malicious schedules before execution.

---

## Step 1 — Check Timelock Activity

Inspect the Timelock proxy:

`0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`

On Etherscan:

- **Contract → Events**
- Look for:
  - `OperationScheduled`
  - `OperationExecuted`
  - `OperationCancelled`

If an unknown operation is scheduled, treat it as a live attack.

---

## Step 2 — Cancel Suspicious Operations

Using the Safe (2-of-3):

Call:

`Timelock.cancel(operationId)`

Where `operationId` is taken from the `OperationScheduled` event.

This is the primary containment mechanism.

---

## Step 3 — Freeze Governance

After cancellation:

- do not execute unrelated queued operations
- do not schedule new actions until signers are re-secured
- assume the attacker may keep attempting new schedules

---

## Step 4 — Replace the Compromised Signer

Using the Safe:

- remove the compromised signer address
- add a fresh replacement signer address

Requirements for new signer device:

- new hardware wallet recommended
- seed generated offline
- seed never typed, stored, photographed, or transmitted

After execution:

- verify owner list is correct
- verify threshold remains **2-of-3** (or planned threshold)

---

## Step 5 — Re-Establish Control (Verification Checklist)

Confirm onchain:

### Token

- `owner()` == `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`
- `timelock()` == `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`

### Timelock

- `owner()` == `0xe3b72bdb899364ce86949746D31CCba5f384b949`
- `guardian()` == `0x0000000000000000000000000000000000000000`

---

## Step 6 — Public Disclosure

Within 24 hours publish:

- what happened (high-level)
- whether any malicious operation was scheduled
- whether any execution occurred
- whether any tokens were minted or upgrades executed

Transparency prevents panic and rumor-based market damage.

---

## Step 7 — Recovery Rules for Compromised Signer

The compromised signer must:

- never reuse the old wallet
- never restore the old seed phrase
- never reconnect the old ledger to a signing environment
- treat the old keys as permanently unsafe

---

## Preventive Rules (Mandatory)

Each signer should:

- use a dedicated signing computer (not daily browsing)
- keep browser extensions minimal
- never store seed phrases digitally
- never photograph seed phrases
- never type seed phrases into a computer
- never sign what they do not fully understand

---

## Worst-Case Scenario

If **two signers** are compromised simultaneously, governance control can be lost.

This is why signer operational security and monitoring are critical.

---

## Final Principle

The blockchain cannot prevent human mistakes.

The timelock provides time to correct them.

This playbook ensures that time is used correctly.
