# Timelock Monitoring

This watcher monitors the timelock in real time over WebSocket RPC, scans past events at startup, decodes governance calldata into a human-readable explanation, logs both plain text and JSONL, and automatically reconnects with failover to a second endpoint.

## Environment Configuration

Create or update `.env` in the project root.

Minimum required value:

```env
MAINNET_RPC_MONITORING_URL=wss://ethereum-rpc.publicnode.com
```

Recommended production configuration:

```env
TIMELOCK_ADDRESS=0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e
MAINNET_RPC_MONITORING_URL=wss://ethereum-rpc.publicnode.com
MAINNET_RPC_MONITORING_URL_2=wss://rpc.ankr.com/eth
HIGH_RISK_ALERT_MODE=true
PAST_SCAN_BLOCKS=50000
HEALTHCHECK_INTERVAL_MS=30000
RECONNECT_DELAY_MS=5000
MONITORING_LOG_DIR=monitoring-logs
```

Notes:

- `MAINNET_RPC_MONITORING_URL` is the primary WebSocket endpoint used by the monitoring process.
- `MAINNET_RPC_MONITORING_URL_2` is the secondary WebSocket endpoint used automatically during reconnect or failover.
- `HIGH_RISK_ALERT_MODE=true` upgrades important admin, upgrade, role, treasury, rescue, mint, and timelock-delay actions into stronger alerts.
- `PAST_SCAN_BLOCKS` controls how far back the startup scan goes.
- `HEALTHCHECK_INTERVAL_MS` controls the connection health probe frequency.
- `RECONNECT_DELAY_MS` controls the reconnect delay after failures.
- `MONITORING_LOG_DIR` controls where text and JSONL monitoring logs are written.

## What this watcher does

- Watches the timelock address over WebSocket for live events.
- Scans historical logs on startup to avoid blind spots after downtime or restarts.
- Decodes `CallScheduled` and `CallExecuted` calldata into function names, selectors, signatures, and arguments.
- Detects nested `upgradeToAndCall(..., bytes data)` payloads and tries to decode the inner initializer call too.
- Raises stronger alerts for dangerous governance actions before they execute.
- Writes a human-readable log file and a structured JSONL log file for automation pipelines.
- Automatically reconnects and rotates to the secondary RPC if the active endpoint dies.

## High-risk actions detected

The watcher marks these as high or critical when `HIGH_RISK_ALERT_MODE=true`:

- `upgradeTo(...)`
- `upgradeToAndCall(...)`
- `changeAdmin(...)`
- `transferOwnership(...)`
- `acceptOwnership()`
- `setPendingAdmin(...)`
- `grantRole(...)`
- `revokeRole(...)`
- `updateDelay(...)`
- `mint(...)`
- `burn(...)`
- `rescueTokens(...)`
- `rescueETH(...)`
- Nested initializer/admin calls inside `upgradeToAndCall`

This gives you an early warning before the queued governance action becomes executable.

## File placement

Recommended path:

```text
scripts/monitorTimelock.js
```

Then keep this document at:

```text
docs/MONITORING.md
```

## Run

From project root:

```bash
node scripts/monitorTimelock.js
```

## Output files

By default the watcher writes:

```text
monitoring-logs/monitorTimelock.log
monitoring-logs/monitorTimelock.jsonl
```

Use the text log for fast human review and the JSONL log for SIEM, grep, jq, or alert pipelines.

## Typical alert meaning

When a dangerous governance action is scheduled, the watcher prints:

- operation id
- target address
- value
- predecessor
- delay
- ready timestamp
- risk level
- decoded outer calldata
- decoded inner calldata when `upgradeToAndCall` contains an initializer

That means you can quickly answer:

- What contract will be called?
- Is it an upgrade?
- Is admin or ownership changing?
- Is timelock delay being reduced?
- Is there a nested initializer that changes state at upgrade time?

## Important limitation

Calldata decoding is only as complete as the ABI fragments included in the watcher. Add any project-specific initializer, admin, treasury, pause, mint, or governance functions to the ABI fragment list to get perfect decoding for your exact contracts.
