# ATAMO Runbook (Operational Governance Reference)

This document is a concise operational checklist for ATAMO Safe signers
and governance operators.

It is intended for live governance execution and complements:

```text
docs/OPERATIONS.md
docs/MONITORING.md
docs/UPGRADE_POLICY.md
```

This document does not replace full operational procedures.

---

# Mainnet Governance Addresses

## ATAMO Custodian Safe

```text
0xe3b72bdb899364ce86949746D31CCba5f384b949
```

Safe interface:

```text
https://app.safe.global/home?safe=eth:0xe3b72bdb899364ce86949746D31CCba5f384b949
```

---

## Timelock Proxy

```text
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
```

This is the deployed Timelock proxy.

---

## SecureToken Proxy (ATMS)

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

This is the official user-facing ATMS ERC-20 token address.

---

## TokenActionRecorder

```text
0xAA7152784479Ed53147A12514602968327c9965E
```

---

## ATMSParticipationVault

```text
0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4
```

---

# Critical Operational Principle

No externally owned account directly controls token administration.

All privileged actions must follow:

```text
Safe → Timelock → Target Contract
```

Direct execution against privileged token functions must never occur.

---

# Standard Governance Execution Pattern

Every privileged governance action follows this sequence:

1. Generate calldata
2. Review target address
3. Review function selector
4. Review parameters carefully
5. Safe submits `Timelock.schedule(...)`
6. Wait at least `minDelay`
7. Review scheduled operation again
8. Safe submits `Timelock.execute(...)`
9. Verify on-chain result

Never execute without verifying calldata.

---

# Current Timelock Parameters

## Minimum Delay

```text
172800 seconds (48 hours)
```

## Grace Period Floor

```text
5184000 seconds (60 days)
```

## Guardian

```text
address(0) unless changed through governance
```

---

# Mint Procedure

## Purpose

Mint new ATMS supply through timelock-controlled governance.

## Steps

1. Generate calldata:

```solidity
mintByTimelock(address to, uint256 amount)
```

2. Verify:

- recipient address
- amount
- resulting total supply
- supply cap safety

3. Schedule operation via:

```solidity
Timelock.schedule(...)
```

4. Wait minimum delay

5. Execute operation via:

```solidity
Timelock.execute(...)
```

6. Verify:

- `totalSupply()`
- recipient balance
- emitted mint event

---

# Supply Cap Verification

Maximum supply invariant:

```text
200,000,000 ATMS
```

Before scheduling mint operations confirm:

```text
currentSupply + mintAmount <= MAX_SUPPLY
```

Never approve mint operations that violate the cap.

---

# Pause / Unpause Procedure

## Pause

Generate:

```solidity
pause()
```

## Unpause

Generate:

```solidity
unpause()
```

## Execution Flow

1. Schedule
2. Wait delay
3. Execute
4. Verify:

```solidity
paused()
```

Pausing is intended only for emergency operational protection.

---

# Upgrade Procedure

Upgrades are high-risk governance actions.

Do not rush upgrade execution.

---

## Upgrade Preparation Checklist

Before scheduling any upgrade:

- verify implementation source code
- verify compiler settings
- verify bytecode
- review storage layout
- review upgrade diff
- review initializer logic
- confirm implementation address
- confirm no accidental ownership changes
- confirm no hidden admin logic

---

## Validation Commands

### Token Upgrade

```bash
npm run validate:token
```

### Timelock Upgrade

```bash
npm run validate:timelock
```

Do not continue if validation fails.

---

# Token Upgrade Pipeline

ATAMO token upgrades follow:

```text
requestUpgrade(commitHash)
↓
wait delay
↓
approveUpgrade(newImplementation, secret, nonce)
↓
upgradeTo(newImplementation)
or
upgradeToAndCall(newImplementation, data)
```

Each step requires:

- Safe approval
- timelock scheduling
- delay enforcement
- on-chain execution

---

# Upgrade Verification

After execution verify:

- implementation address changed correctly
- proxy address remained unchanged
- ownership unchanged
- timelock ownership preserved
- storage remained intact
- balances unaffected
- events emitted correctly

---

# Timelock Upgrade Procedure

Timelock upgrades are self-governed.

Flow:

1. Deploy new implementation
2. Validate storage compatibility
3. Schedule timelock upgrade
4. Wait delay
5. Execute via timelock

Verify:

- Safe still owns timelock
- delay parameters preserved
- scheduling still works

---

# Timelock Parameter Changes

Changing timelock configuration requires a timelock self-call.

Target must equal:

```text
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
```

Functions:

```solidity
setMinDelay(...)
setGracePeriod(...)
setGuardian(...)
```

---

# Emergency Cancellation Procedure

If a malicious, suspicious, or incorrect operation is detected:

1. Identify `operationId`
2. Review scheduled target and calldata
3. Safe calls:

```solidity
Timelock.cancel(operationId)
```

4. Confirm cancellation event emitted
5. Confirm operation can no longer execute

Never execute unknown operations.

---

# High-Risk Operations

Treat these operations as critical-risk actions:

- upgrades
- ownership changes
- delay reductions
- guardian changes
- minting
- pausing
- unpausing
- proxy admin changes
- upgrade initializers

Require full manual review before signing.

---

# Signer Safety Checklist

Before signing any Safe transaction:

- verify target address
- verify calldata
- verify function selector
- verify proxy vs implementation address
- verify ETH value
- verify operation delay
- verify operation purpose
- verify expected events
- verify no hidden multicall payloads
- verify no unexpected nested calldata

If uncertain:

```text
DO NOT SIGN.
```

---

# Monitoring Checklist

Operators should continuously monitor:

- `OperationScheduled`
- `OperationExecuted`
- `OperationCancelled`
- `OperationRescheduled`
- `Upgraded`
- `Paused`
- `Unpaused`
- token mint `Transfer` events from zero address
- vault proposal/support events

Review:

```text
docs/MONITORING.md
```

---

# Operational Discipline Rules

Never:

- sign rushed transactions
- approve unread calldata
- bypass review procedures
- reuse old governance payloads blindly
- execute without verifying operationId
- skip validation commands
- rely only on frontend summaries

Always verify independently.

---

# Governance Ledger Recommendation

Maintain a governance ledger recording:

- operationId
- calldata hash
- salt
- predecessor
- Safe transaction hash
- execution date
- signer approvals

This helps prevent:

- accidental replay
- salt reuse
- execution confusion
- operational mistakes

---

# Final Principle

Security is enforced partly by smart contracts and partly by operator
discipline.

The timelock protects against instant execution.

The Safe protects against unilateral control.

Operational review protects against human error.


---

# Recommended Governance Verification Commands

## Verify Token Ownership

```bash
cast call 0x38604c42c16e29BbFbc5479668453f18cB6cf335 \
"owner()(address)"
```

Expected result:

```text
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
```

---

## Verify Timelock Ownership

```bash
cast call 0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8 \
"owner()(address)"
```

Expected result:

```text
0xe3b72bdb899364ce86949746D31CCba5f384b949
```

---

## Verify Timelock Delay

```bash
cast call 0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8 \
"minDelay()(uint64)"
```

Expected result:

```text
172800
```

---

# Release Verification Checklist

Before approving or publishing an official ATAMO release, verify the following:

- signed Git tag validity
- signed Git commit validity
- repository clean state
- deterministic dependency installation success
- clean reproducible build success
- successful compilation
- successful test execution
- successful upgrade validation
- release checksum generation correctness
- detached signature validity
- deployment manifest correctness
- deployment-record correctness
- canonical token proxy address correctness
- proxy → implementation relationships
- governance ownership-chain correctness
- Safe threshold correctness
- verified source-code publication on Etherscan
- release artifact checksum verification
- release signing fingerprint correctness

---

# Required Repository State

Verify repository state before tagging:

```bash
git status
```

Expected result:

```text
nothing to commit, working tree clean
```

---

# Verify Signed Git Tag

Verify the release tag:

```bash
git tag -v vX.Y.Z
```

Expected result should include:

```text
gpg: Good signature from "ATAMO Security (Main Release Signing Authority) <security@atamo-atms.org>"
```

Verify the commit anchored by the tag:

```bash
git rev-list -n 1 vX.Y.Z
```

---

# Deterministic Build Verification

Install pinned dependencies:

```bash
npm ci
```

Clean build artifacts:

```bash
npx hardhat clean
```

Compile contracts:

```bash
npx hardhat compile
```

Run full test suite:

```bash
npx hardhat test
```

Optional coverage verification:

```bash
npx hardhat coverage
```

---

# Upgrade Validation

Validate upgradeable contracts:

```bash
npm run validate:token
npm run validate:timelock
```

Review storage layout changes before approving upgrades.

---

# Release Artifact Verification

Verify release checksum signature:

```bash
gpg --verify releases/vX.Y.Z/SHA256SUMS.asc releases/vX.Y.Z/SHA256SUMS
```

Expected result:

```text
gpg: Good signature from "ATAMO Security (Main Release Signing Authority) <security@atamo-atms.org>"
```

Verify artifact hashes:

```bash
sha256sum -c releases/vX.Y.Z/SHA256SUMS
```

Expected result:

```text
OK
```

for all listed release artifacts.

---

# Deployment Verification

Verify official deployment records:

```text
Safe:
0xe3b72bdb899364ce86949746D31CCba5f384b949

Timelock Proxy:
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8

SecureToken Proxy:
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

Verify:

- Timelock owner = Safe
- SecureToken owner = Timelock proxy
- Safe threshold = expected multisig threshold
- verified source code exists on Etherscan
- optimizer settings match release records
- deployed bytecode matches compiled artifacts

---

# Canonical Token Verification

Verify that all public documentation references the canonical token proxy:

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

Implementation contracts must not be presented as user-facing token contracts.

---

# Final Approval Principle

A release should not be considered canonical unless:

- the signed Git tag verifies successfully
- the signed checksum manifest verifies successfully
- release hashes verify successfully
- deployment records are internally consistent
- governance ownership is correct
- verified source code matches deployed bytecode
- the canonical token proxy address is correct

---

# Recommended Governance Logging Fields

Recommended governance ledger fields:

```json
{
  "nonce": 0,
  "action": "UPGRADE",
  "target": "0x...",
  "salt": "0x...",
  "operationId": "0x...",
  "predecessor": "0x...",
  "scheduledAt": 0,
  "executeAfter": 0,
  "safeTxHash": "0x..."
}
```

Recommended operational rules:

- never reuse governance salts
- archive executed governance records
- verify predecessor relationships
- verify executeAfter timestamps
- preserve Safe transaction history

---

# Suggested Production Monitoring Targets

Recommended continuously monitored contracts:

```text
Safe Multisig
Timelock Proxy
SecureToken Proxy
ATMSParticipationVault
TokenActionRecorder
```

Recommended high-priority alerts:

- upgrade scheduling
- ownership transfer scheduling
- mint scheduling
- delay reduction scheduling
- guardian configuration changes
- unusual governance cancellation patterns

---

# Related Documentation

Additional operational references:

```text
docs/ARCHITECTURE.md
docs/DEPLOYMENT.md
docs/GOVERNANCE.md
docs/MONITORING.md
docs/OPERATIONS.md
docs/PROTOCOL_INVARIANTS.md
docs/SECURITY_MODEL.md
docs/TIMELOCK.md
docs/UPGRADE_POLICY.md
```
