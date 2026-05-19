# ATAMO Monitoring Guide

This document describes operational monitoring recommendations for the
ATAMO governance and participation system.

The monitoring architecture is designed to:

- observe governance activity in real time
- detect high-risk administrative actions
- monitor upgrade scheduling
- monitor mint activity
- monitor participation-layer activity
- reduce blind spots after downtime
- provide structured operational logs

The monitoring stack is operational infrastructure and is not itself
part of the protocol trust surface.

---

# Production Contracts

## Governance and Token Contracts

| Component | Address |
|---|---|
| Safe Controller | `0xe3b72bdb899364ce86949746D31CCba5f384b949` |
| Timelock Proxy | `0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8` |
| Timelock Implementation | `0xb0d8dc6a08Cb4F93a795c53867ac990C8ce4B0E0` |
| SecureToken Proxy | `0x38604c42c16e29BbFbc5479668453f18cB6cf335` |
| SecureToken Implementation | `0xD0E06380aF1927c5d929625406d7E9896a80C09c` |
| ATMSParticipationVault | `0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4` |
| TokenActionRecorder | `0xAA7152784479Ed53147A12514602968327c9965E` |

---

# Monitoring Goals

The monitoring system should detect:

- governance scheduling
- governance execution
- governance cancellation
- upgrades
- minting
- ownership changes
- timelock parameter changes
- suspicious governance patterns
- participation coordination activity
- staking activity
- proposal lifecycle changes

---

# Recommended Monitoring Architecture

Recommended monitoring flow:

```text
Ethereum Mainnet
        ↓
WebSocket RPC
        ↓
Monitoring Watcher
        ↓
Structured Logs
        ↓
Alerting / SIEM / Dashboards
```

Recommended deployment components:

- WebSocket RPC monitoring
- historical startup scanning
- structured JSONL logging
- failover RPC support
- governance-event decoding
- high-risk action classification

---

# Environment Configuration

Create or update `.env` in the repository root.

Minimum configuration:

```env
TIMELOCK_ADDRESS=0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
MAINNET_RPC_MONITORING_URL=wss://ethereum-rpc.publicnode.com
```

Recommended production configuration:

```env
TIMELOCK_ADDRESS=0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
ATMS_TOKEN_ADDRESS=0x38604c42c16e29BbFbc5479668453f18cB6cf335
VAULT_ADDRESS=0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4
TOKEN_ACTION_RECORDER_ADDRESS=0xAA7152784479Ed53147A12514602968327c9965E

MAINNET_RPC_MONITORING_URL=wss://ethereum-rpc.publicnode.com
MAINNET_RPC_MONITORING_URL_2=wss://rpc.ankr.com/eth/ws

HIGH_RISK_ALERT_MODE=true
PAST_SCAN_BLOCKS=50000
HEALTHCHECK_INTERVAL_MS=30000
RECONNECT_DELAY_MS=5000
MONITORING_LOG_DIR=monitoring-logs
```

Important:

- `.env` files should never be committed to the repository
- `.env` should remain listed in `.gitignore`
- production RPC credentials should be stored securely

---

# Monitoring Components

## Timelock Monitoring

Primary monitoring target:

```text
0x2778BC96422AeD7D7Ac7CE21372Aa42c525A86B8
```

Monitor for:

- OperationScheduled
- OperationExecuted
- OperationCancelled
- OperationRescheduled
- Timelock parameter updates

Critical governance visibility comes from Timelock events.

---

## SecureToken Monitoring

Primary monitoring target:

```text
0x38604c42c16e29BbFbc5479668453f18cB6cf335
```

Monitor for:

- mint events
- upgrade events
- ownership changes
- pause/unpause activity
- abnormal transfer patterns

Critical events include:

```text
Transfer(address(0), ...)
Upgraded(address)
OwnershipTransferred(...)
Paused(address)
Unpaused(address)
```

---

## Participation Vault Monitoring

Primary monitoring target:

```text
0x01273Ef57CE09C4Aa615E3bd95eF2b9DD54fd0E4
```

Monitor for:

- staking activity
- unstake requests
- proposal creation
- proposal support
- proposal finalization
- execution linkage
- reward claims
- governance coordination patterns

Important vault events include:

```text
Staked
UnstakeRequested
Withdrawn
RewardsClaimed
GovernanceProposalCreated
ProposalSupportSubmitted
ProposalSupportRefreshed
ProposalStatusChanged
ProposalFinalized
ProposalExecutionLinked
```

---

# What the Watcher Should Do

Recommended watcher functionality:

- monitor contracts over WebSocket
- reconnect automatically
- fail over between RPC endpoints
- scan historical events at startup
- decode governance calldata
- classify high-risk actions
- store structured JSON logs
- store human-readable logs
- alert operators on dangerous governance activity

---

# High-Risk Governance Actions

The monitoring stack should elevate alerts for:

- upgradeTo(...)
- upgradeToAndCall(...)
- requestUpgrade(...)
- approveUpgrade(...)
- transferOwnership(...)
- acceptOwnership()
- setMinDelay(...)
- setGracePeriod(...)
- setGuardian(...)
- mintByTimelock(...)
- pause()
- unpause()

Potentially dangerous governance actions should be classified before
execution.

---

# Nested Upgrade Monitoring

The monitoring stack should attempt to decode nested calldata inside:

```text
upgradeToAndCall(...)
```

Potentially dangerous nested payloads may include:

- initializer calls
- ownership transfers
- parameter modifications
- role assignments
- governance reconfiguration

Nested decoding improves governance transparency.

---

# Historical Event Scanning

The watcher should scan historical blocks during startup to avoid blind
spots caused by:

- downtime
- crashes
- RPC disconnects
- operator restarts

Recommended startup scan:

```env
PAST_SCAN_BLOCKS=50000
```

---

# Log Output

Recommended output files:

```text
monitoring-logs/monitorTimelock.log
monitoring-logs/monitorTimelock.jsonl
```

Recommended log categories:

- governance scheduling
- governance execution
- governance cancellation
- upgrade activity
- mint activity
- vault participation activity
- monitoring errors
- reconnect activity

---

# Recommended File Placement

Suggested repository structure:

```text
scripts/monitorTimelock.js
docs/MONITORING.md
monitoring-logs/
```

---

# Running the Watcher

From repository root:

```bash
node scripts/monitorTimelock.js
```

Recommended production deployment methods:

- systemd
- Docker
- PM2
- Kubernetes
- cloud service supervisors

---

# Recommended Alerts

Recommended alert conditions:

- governance upgrade scheduled
- governance mint scheduled
- timelock delay reduction scheduled
- ownership transfer scheduled
- guardian enabled
- unusual minting activity
- excessive governance cancellations
- suspicious participation spikes

---

# Recommended Dashboards

Suggested monitoring dashboards:

- active scheduled operations
- governance timeline
- mint activity
- vault participation statistics
- proposal lifecycle metrics
- staking metrics
- reward distribution metrics
- timelock queue visibility

---

# Important Monitoring Limitation

Calldata decoding quality depends on ABI coverage.

For complete decoding:

- include all production ABIs
- include upgrade initializers
- include governance helper ABIs
- include participation vault ABIs

Unknown calldata may not decode perfectly.

---

# Operational Recommendations

Recommended operational practices:

- monitor governance continuously
- retain long-term logs
- maintain offsite backups
- test reconnect logic
- test failover logic
- periodically review alert rules
- independently verify monitoring infrastructure

Monitoring infrastructure itself may fail and should not be treated as a
single source of truth.

---

# Security Philosophy

The monitoring stack exists to increase governance visibility and reduce
operational blind spots.

Monitoring does not prevent governance actions.

Instead, it improves:

- visibility
- auditability
- response readiness
- operational transparency

The core protocol security guarantees are enforced on-chain by the smart
contracts themselves.

---

# Related Documentation

Additional operational and governance documentation:

```text
docs/GOVERNANCE.md
docs/OPERATIONS.md
docs/RUNBOOK.md
docs/TIMELOCK.md
docs/UPGRADE_POLICY.md
docs/THREAT_MODEL.md
docs/SECURITY_MODEL.md
```
