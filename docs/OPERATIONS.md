# ATAMO Operational Procedures

This document describes how administrative actions are performed within
the ATAMO governance model.

All privileged actions follow the same core enforcement pattern:

Safe (2-of-3) → Timelock → Token

------------------------------------------------------------------------

## General Rule

No externally owned account (EOA) interacts directly with administrative
token functions.

All privileged operations must:

1. Be approved by the Safe multisig
2. Be scheduled through the Timelock
3. Wait the required minimum delay
4. Be executed onchain via the Timelock

Direct token administration is not possible.

------------------------------------------------------------------------

## Minting Tokens

Procedure:

1. Generate calldata for `mintByTimelock(address to, uint256 amount)`
2. Safe schedules operation via `Timelock.schedule(...)`
3. Wait at least `minDelay` (minimum 2 days)
4. Safe executes via `Timelock.execute(...)`
5. Verify updated total supply and recipient balance

Minting cannot exceed the hard-coded maximum supply.

------------------------------------------------------------------------

## Pausing / Unpausing Transfers

Procedure:

1. Generate calldata for `pause()` or `unpause()`
2. Schedule through Timelock
3. Wait minimum delay
4. Execute via Timelock

Pausing is intended as an emergency safety mechanism.

------------------------------------------------------------------------

## Upgrading the Token Contract

Upgrades follow a commit → approve → execute pipeline.

Procedure:

1. Deploy new implementation contract
2. Run `npm run validate:token`
3. Generate commit hash
4. Schedule and execute `requestUpgrade(commitHash)` via Timelock
5. Wait required delay
6. Schedule and execute
   `approveUpgrade(newImplementation, secret, nonce)`
7. Schedule and execute `upgradeTo(newImplementation)`

All upgrade steps require Safe approval and Timelock delay.

Instant upgrades are technically impossible.

------------------------------------------------------------------------

## Upgrading the Timelock Contract

Procedure:

1. Deploy new timelock implementation
2. Run `npm run validate:timelock`
3. Schedule the upgrade through the timelock itself
4. Wait required delay
5. Execute the scheduled timelock upgrade

Do not proceed if validation fails.

------------------------------------------------------------------------

## Timelock Parameter Changes

Changing timelock parameters (minDelay, gracePeriod, guardian) requires:

1. Scheduling a self-call (target = Timelock proxy)
2. Waiting the required delay
3. Executing via Timelock

Timelock floors prevent unsafe parameter reductions.

------------------------------------------------------------------------

## Emergency Cancel Procedure

If a malicious or incorrect operation is detected:

1. Identify the `operationId`
2. Safe calls `Timelock.cancel(operationId)`
3. Operation is permanently prevented from execution

Because of the enforced delay, cancellation can occur before execution.

------------------------------------------------------------------------

## Operational Discipline

Signers must:

- Verify calldata before approval
- Confirm target address and function signature
- Monitor scheduled operations
- Avoid rushing governance actions

Security is enforced by code, but discipline is enforced by operators.
