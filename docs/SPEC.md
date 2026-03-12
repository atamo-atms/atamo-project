# ATAMO (ATMS) — Technical Specification

## Contract Set
- Timelock (Deliberation Period): UUPS proxy + implementation
- SecureToken (ATAMO): UUPS proxy + implementation
- SecureTokenGovernance: non-upgradeable helper contract (proposal recorder)

## ERC-20 Compliance
Implements OpenZeppelin ERC20Upgradeable.

## Decimals / Unit
- `decimals()` = 18
- Human unit: ATAMO
- Base unit: STILL (10^-18 ATAMO)

## Supply Cap
- `MAX_SUPPLY = 200,000,000` (human units)
- Enforced as: `MAX_SUPPLY * 10**decimals()` base units

## Mint
Function:
- `mintByTimelock(address to, uint256 amountBaseUnits)`
Rules:
- only timelock may call
- reverts if paused
- reverts if cap exceeded

## Pause
Functions:
- `pause()`, `unpause()`
Rules:
- only timelock may call

## Upgrade Pipeline
State variables:
- `lastUpgradeCommitHash`
- `lastUpgradeRequestTimestamp`
- `upgradeNonce`

Process:
1) `requestUpgrade(commitHash)` only timelock, only if no upgrade pending
2) after `PROPOSAL_DELAY` and before `PROPOSAL_EXPIRY`: `approveUpgrade(newImpl, secret, nonce)`
3) UUPS upgrade is allowed only if commit hash has been cleared

## Timelock Scheduling
Timelock stores operations:
- executeAfter / executeBefore (grace window)
- executed / cancelled

Parameters:
- minDelay floor: 2 days
- grace floor: 14 days

Owner:
- Safe multisig is owner

Guardian:
- can be disabled (`address(0)`)

Self-call restrictions:
- Timelock upgrades and param changes require timelock calling itself (scheduled execution).

## Proposal Recorder (SecureTokenGovernance)
- stores proposed actions and emits events
- gated by `onlySafe`
- validates target, salt, delay >= timelock.minDelay()
