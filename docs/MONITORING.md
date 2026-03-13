# Monitoring

## Overview

This document describes the monitoring model for the ATAMO timelock-controlled system on Ethereum mainnet.

The monitoring objective is to make governance-sensitive actions visible before execution, preserve a durable local audit trail, and improve upgrade review by inspecting candidate implementation contracts during the timelock delay.

The monitor is designed to detect and record:

- operation scheduling through the timelock
- operation execution through the timelock
- operation cancellation through the timelock
- high-risk governance actions
- nested initializer calldata inside `upgradeToAndCall`
- suspicious implementation bytecode conditions
- websocket disconnects and reconnect attempts

## Monitored Contract

### Timelock Proxy

`0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`

## Known System Addresses

- ATAMO Token Proxy: `0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`
- ATAMO Token Implementation: `0x8d7896bf6326cf1A17496136D13a3C8C916d07f9`
- Timelock Proxy: `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`
- Timelock Implementation: `0xaa6aC50f21fFA895C0F1e5446E41f34Bb3c7FE5c`
- Governance Helper: `0x90a8215E7c9a7993927C7e9f1De48808548ac491`
- ATAMO Custodian Safe: `0xe3b72bdb899364ce86949746D31CCba5f384b949`

## Threat Model

The monitor reduces the risk that a governance-sensitive action proceeds unnoticed.

Examples include:

- a malicious or mistaken token upgrade
- unexpected minting authority use
- pause or unpause operations outside expected procedure
- timelock parameter changes
- guardian changes
- ownership transfer attempts
- scheduling an upgrade to an address with no runtime code
- scheduling an upgrade to unknown bytecode
- scheduling an upgrade whose bytecode later changes before execution
- use of nested `upgradeToAndCall` data to hide privileged initialization

The monitor is an observability and alerting control. It does not block transactions and does not replace formal review, signer discipline, or release verification.

## Features

### Real-time timelock event listening

The monitor connects to an Ethereum mainnet websocket endpoint and listens for:

- `OperationScheduled`
- `OperationExecuted`
- `OperationCancelled`

### Historical scan on startup

On startup, the monitor scans recent historical timelock events before entering live listening mode.

This reduces blind spots after restarts or temporary outages.

### High-risk alert mode

Sensitive targets and sensitive functions are elevated to a high-risk alert.

Examples include:

- `upgradeTo(address)`
- `upgradeToAndCall(address,bytes)`
- `changeAdmin(address)`
- `transferOwnership(address)`
- `setMinDelay(uint256)`
- `setGracePeriod(uint256)`
- `setGuardian(address)`
- `mint(address,uint256)`

### Full calldata decoding

Where ABI fragments are available, the monitor decodes calldata into human-readable function signatures and arguments.

### Nested `upgradeToAndCall` decoding

If an upgrade includes inner initialization bytes, the monitor attempts to decode the nested call separately.

This helps reveal privileged configuration hidden inside `bytes data`.

### Implementation integrity review

For upgrade operations, the monitor inspects the candidate implementation address and records:

- whether runtime code exists
- runtime byte length
- runtime code hash
- implementation risk flags
- whether the code hash changed between scheduling and execution

This is the most important upgrade-specific control in the monitor.

### Persistent logging

The monitor writes:

- text logs to `logs/timelock-monitor.log`
- JSON Lines logs to `logs/timelock-monitor.jsonl`
- local state snapshots to `logs/timelock-monitor-state.json`

## Repository Placement

Recommended file placement:

```text
scripts/monitorTimelock.js
```

Recommended documentation placement:

```text
docs/MONITORING.md
```

## Environment Configuration

Create or update `.env` in the project root.

Minimum required value:

```env
MAINNET_RPC_URL=wss://YOUR_MAINNET_WEBSOCKET_ENDPOINT
```

Optional values:

```env
TIMELOCK_MONITOR_FROM_BLOCK=0
TIMELOCK_STARTUP_SCAN_BLOCKS=10000
TIMELOCK_RECONNECT_DELAY_MS=5000
TIMELOCK_HIGH_RISK_ALERTS=true
TIMELOCK_IMPLEMENTATION_CHECKS=true
```

### RPC requirement

The monitor uses `ethers.WebSocketProvider`, so the endpoint must begin with `wss://`.

## Running the Monitor

From the project root:

```bash
node scripts/monitorTimelock.js
```

Recommended `package.json` script:

```json
{
  "scripts": {
    "monitor:timelock": "node scripts/monitorTimelock.js"
  }
}
```

Then run:

```bash
npm run monitor:timelock
```

## Operator Procedure

### Startup procedure

1. Start the monitor.
2. Confirm the printed owner, `minDelay`, and `gracePeriod` values.
3. Review the historical scan output.
4. Confirm the monitor enters live listening mode.
5. Keep the process running on a stable machine or server.

### Upgrade review procedure

When a scheduled operation is an upgrade:

1. Confirm the target contract is expected.
2. Confirm the decoded function is `upgradeTo` or `upgradeToAndCall`.
3. Record the candidate implementation address.
4. Review implementation assessment output:
   - code present or not
   - byte length
   - runtime code hash
   - implementation risk flags
5. If nested calldata exists, review the nested call carefully.
6. Compare the candidate implementation against the reviewed release artifact.
7. Before execution, verify the implementation hash has not changed.

### Immediate escalation conditions

Treat an event as urgent if any of the following appears:

- `implementation_missing_code`
- `implementation_changed_since_schedule`
- `implementation_unknown_hash`
- `implementation_hash_mismatch`
- `dangerous_inner_calldata`
- `unrecognized_calldata`
- unexpected target address
- unexpected ownership transfer
- unexpected timelock parameter change

## Log Format

### Text log

The text log is intended for live operator review and incident response.

### JSON Lines log

The JSON log is intended for scripting, filtering, and later analysis.

Each line is a standalone JSON object containing, at minimum:

- timestamp
- event kind
- operation identifier where applicable
- target address
- decoded calldata when available
- risk level and risk reasons

## Limitations

The monitor has important limits:

- it cannot stop a transaction from executing
- it depends on the RPC provider being available
- calldata decoding is only as complete as the ABI fragments included in the script
- unknown selectors are flagged but may still require manual analysis
- implementation hash review is strongest when compared against signed release artifacts

## Recommended Future Hardening

Recommended future improvements include:

- allowlisting approved implementation runtime hashes from signed releases
- sending alerts to Telegram, Discord, or email
- running the monitor on a dedicated server or VPS
- adding process supervision so the monitor restarts automatically
- archiving logs with backups

## Summary

The ATAMO monitor should be treated as a standing governance-observability control.

Its role is to detect sensitive timelock activity early, improve upgrade transparency, and preserve evidence for review and incident response.
