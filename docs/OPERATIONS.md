# ATAMO Operational Procedures

This document describes operational procedures for the ATAMO governance,
token, participation, and monitoring systems.

The production governance execution architecture is:

```text
ATAMO Custodian Safe
        ↓
TokenActionRecorder
        ↓
Timelock Proxy
        ↓
SecureToken Proxy
```

Participation coordination architecture:

```text
Users
        ↓
ATMSParticipationVault
```

All privileged governance actions follow the enforced governance path.

---

# Production Contract Addresses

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

# Core Operational Rules

No externally owned account directly controls:

- token minting
- pausing
- upgrades
- governance execution
- timelock parameter changes

All privileged operations must:

1. Be approved by the Safe multisig
2. Be scheduled through the Timelock
3. Wait the required delay
4. Be executed on-chain through the Timelock

Direct administrative token interaction is intentionally restricted.

---

# Governance Delay Parameters

Current governance delay configuration:

| Parameter | Value |
|---|---|
| Minimum Delay | `172800` seconds (48 hours) |
| Grace Period | `5184000` seconds (60 days) |
| Guardian | Disabled (`address(0)`) |

The Timelock enforces governance execution delays.

---

# Governance Proposal Recording

The TokenActionRecorder contract stores governance metadata and
Timelock operation details.

Typical governance flow:

```text
Safe approval
        ↓
TokenActionRecorder proposal creation
        ↓
Timelock schedule(...)
        ↓
Delay period
        ↓
Timelock execute(...)
```

The recorder itself does not execute governance actions.

---

# Minting Tokens

Minting may only occur through the Timelock governance path.

Relevant function:

```solidity
mintByTimelock(address,uint256)
```

Procedure:

1. Generate mint calldata
2. Generate unique governance salt
3. Record governance metadata
4. Schedule operation through Timelock
5. Wait required delay
6. Execute through Timelock
7. Verify mint event and supply

Important checks:

- verify recipient address
- verify mint amount
- verify total supply cap
- verify operationId
- verify Safe simulation before signing

Minting cannot exceed:

```text
200,000,000 ATAMO
```

---

# Pause / Unpause Procedures

Emergency pause operations are Timelock-controlled.

Relevant functions:

```solidity
pause()
unpause()
```

Procedure:

1. Generate calldata
2. Record governance operation
3. Schedule through Timelock
4. Wait delay period
5. Execute through Timelock

Recommended after execution:

- verify paused() state
- verify emitted events
- verify operational impact

---

# SecureToken Upgrade Procedure

SecureToken upgrades use a multi-stage approval pipeline.

Relevant functions:

```solidity
requestUpgrade(bytes32)
approveUpgrade(address,string,uint256)
upgradeTo(address)
upgradeToAndCall(address,bytes)
```

Upgrade flow:

```text
Deploy implementation
        ↓
Validate storage layout
        ↓
Generate commit hash
        ↓
requestUpgrade(...)
        ↓
Mandatory delay
        ↓
approveUpgrade(...)
        ↓
Mandatory delay
        ↓
upgradeTo(...)
```

Required validations:

```bash
npm run validate:token
```

Required operational checks:

- verify implementation bytecode
- verify storage compatibility
- verify implementation address
- verify commit hash
- verify nonce
- verify Safe simulation output

Upgrades should never be rushed.

---

# Timelock Upgrade Procedure

Timelock upgrades must be executed through the Timelock itself.

Procedure:

1. Deploy new Timelock implementation
2. Validate storage compatibility
3. Generate upgrade calldata
4. Schedule self-call through Timelock
5. Wait required delay
6. Execute Timelock self-call

Required validation:

```bash
npm run validate:timelock
```

Do not proceed if validation fails.

---

# Timelock Parameter Changes

Relevant functions:

```solidity
setMinDelay(uint64)
setGracePeriod(uint64)
setGuardian(address)
```

These functions require:

- Timelock self-call
- governance scheduling
- mandatory delay

Important:

The Timelock enforces immutable parameter floors.

Unsafe reductions are prevented by contract logic.

---

# Governance Operation Tracking

Recommended operational tracking:

```text
governance-ledger.json
```

Recommended fields:

```json
{
  "nonce": 15,
  "action": "MINT",
  "salt": "0x...",
  "operationId": "0x...",
  "scheduledAt": 0,
  "executeAfter": 0
}
```

Recommended practices:

- never reuse salts
- increment governance nonce permanently
- record operationId immediately
- record execution timestamps
- archive executed governance actions

---

# Safe Transaction Simulation

Before signing governance actions:

- verify target contract
- verify calldata
- verify function selector
- verify execution path
- verify value field
- verify operationId
- verify predecessor
- verify salt uniqueness

Always review Safe simulation output before collecting signatures.

---

# Participation Vault Operations

The Participation Vault coordinates staking and governance support.

Operational features include:

- staking
- unstake requests
- reward claiming
- proposal creation
- proposal support
- proposal finalization
- execution linkage tracking

The vault does not directly execute privileged governance actions.

---

# Proposal Coordination Operations

Proposal coordination flow:

```text
Proposal creation
        ↓
Support submissions
        ↓
Support threshold reached
        ↓
Proposal finalized
        ↓
Governance execution linked
```

Operational recommendations:

- preserve proposal hashes
- preserve metadata hashes
- preserve IPFS/Arweave URIs
- monitor support windows
- monitor threshold achievement

---

# Monitoring Operations

Operators should continuously monitor:

- Safe activity
- Timelock events
- upgrade scheduling
- mint scheduling
- ParticipationVault events
- governance cancellations
- ownership changes

Recommended monitoring commands:

```bash
node scripts/monitorTimelock.js
```

---

# Emergency Cancellation Procedure

If suspicious governance activity is detected:

1. Identify operationId
2. Verify scheduled target and calldata
3. Use Safe to execute:

```solidity
cancel(bytes32 operationId)
```

4. Verify cancellation event
5. Review signer activity
6. Review operational logs

Cancellation permanently prevents execution.

---

# Reconnect and Failover Operations

Operational monitoring infrastructure should support:

- WebSocket reconnects
- RPC failover
- startup rescans
- structured logging
- alert escalation

Recommended environment settings:

```env
MAINNET_RPC_MONITORING_URL=
MAINNET_RPC_MONITORING_URL_2=
RECONNECT_DELAY_MS=5000
HEALTHCHECK_INTERVAL_MS=30000
```

---

# Governance Discipline

Signers should always:

- verify calldata manually
- verify target addresses
- verify operationIds
- verify governance salts
- review simulations carefully
- avoid rushed governance actions
- monitor scheduled operations continuously

Operational discipline is a critical security layer.

---

# Release Procedures

Before public releases:

1. Run `npm ci`
2. Run `npx hardhat clean`
3. Run `npx hardhat compile`
4. Run `npx hardhat test`
5. Run `npx hardhat coverage`
6. Run `npm run validate:token`
7. Run `npm run validate:timelock` if timelock code changed
8. Verify documentation consistency
9. Generate manifests
10. Generate checksums
11. Sign release artifacts
12. Verify signatures independently

Recommended commands:

```bash
npm ci
npx hardhat clean
npx hardhat compile
npx hardhat test
npx hardhat coverage
npm run validate:token
npm run validate:timelock
```

---

# Operational Security Recommendations

Recommended signer practices:

- hardware wallets
- isolated signing environments
- independent verification
- separate operational machines
- secured backups
- phishing-resistant workflows

Operational failures may bypass otherwise strong technical protections.

---

# Important Operational Risks

Operational risks may include:

- signer compromise
- governance mistakes
- wrong calldata generation
- unsafe upgrades
- monitoring failures
- replayed governance procedures
- governance salt reuse

Careful governance review is mandatory.

---

# Related Documentation

Additional operational and governance documentation:

```text
docs/GOVERNANCE.md
docs/MONITORING.md
docs/RUNBOOK.md
docs/TIMELOCK.md
docs/UPGRADE_POLICY.md
docs/SECURITY_MODEL.md
docs/THREAT_MODEL.md
```
