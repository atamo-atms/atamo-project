# ATAMO Runbook (Quick Operational Reference)

This document is a concise execution checklist for Safe signers. It
complements `OPERATIONS.md` but does not replace it.

Use this file during live governance actions.

------------------------------------------------------------------------

## Critical Addresses

- **Safe (2-of-3):** `0xe3b72bdb899364ce86949746D31CCba5f384b949`
- **Timelock Proxy:** `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`
- **Token Proxy:** `0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`
- **ATAMO Treasury Safe:** `0x2FF21b8ad25d43B126f98Df62DBD571ab760463C`
- **Governance Helper (optional):** `0x90a8215E7c9a7993927C7e9f1De48808548ac491`

Always verify addresses before signing.

------------------------------------------------------------------------

# Standard Execution Pattern

All privileged actions follow:

1. Generate calldata
2. Safe → `Timelock.schedule(...)`
3. Wait ≥ `minDelay` (minimum 2 days)
4. Safe → `Timelock.execute(...)`
5. Verify result onchain

Never execute without confirming target + calldata.

------------------------------------------------------------------------

## Mint (Example)

1. Generate: `mintByTimelock(to, amount)`
2. Schedule via Timelock
3. Wait delay
4. Execute
5. Verify:
   - `totalSupply()`
   - recipient balance

Confirm cap not exceeded before scheduling.

------------------------------------------------------------------------

## Pause / Unpause

1. Generate `pause()` or `unpause()`
2. Schedule
3. Wait delay
4. Execute
5. Verify `paused()` state

------------------------------------------------------------------------

## Upgrade (High-Level Checklist)

1. Confirm new implementation address
2. Verify storage compatibility
3. Run the correct validation command:
   - `npm run validate:token`
   - `npm run validate:timelock`
4. Confirm commit hash correctness
5. Schedule `requestUpgrade(...)`
6. Wait delay
7. Schedule `approveUpgrade(...)`
8. Schedule `upgradeTo(...)`
9. Verify implementation changed

Never rush upgrade steps.

------------------------------------------------------------------------

## Timelock Parameter Change

Must be a self-call:

- Target = Timelock Proxy
- Data = `setMinDelay(...)`, `setGracePeriod(...)`, or
  `setGuardian(...)`

Schedule → Wait → Execute.

Floors cannot be reduced below enforced minimums.

------------------------------------------------------------------------

## Emergency Response

If suspicious operation detected:

1. Identify `operationId`
2. Safe calls `Timelock.cancel(operationId)`
3. Confirm cancellation event emitted

Do NOT execute unknown operations.

------------------------------------------------------------------------

## Signer Safety Checklist

Before signing any transaction:

- Confirm correct contract address
- Confirm function signature
- Confirm parameters
- Confirm delay value
- Confirm no unexpected ETH value attached

Security discipline prevents governance failure.
