# ATAMO Security Overview

ATAMO is designed around one core principle:

**No single private key can control the token.**

The protocol uses layered authority separation to reduce traditional ERC-20 admin-key risk.

---

## Administrative Control Model

All privileged actions require:

1. Multisig approval (2-of-3 Safe)
2. On-chain scheduling via Timelock
3. Mandatory waiting period (minDelay)
4. Public execution onchain

No externally owned account (EOA) can directly mint, pause, or upgrade the token.

---

## What This Design Prevents

Under the current deployment configuration and permissions model, the following cannot occur instantly by a single key:

- Instant mint by a single wallet
- Unilateral upgrades by a single wallet
- Unilateral pause by a single wallet
- Hidden admin changes without public onchain scheduling

---

## Upgradeability Risk (Acknowledged)

ATAMO is upgradeable (UUPS). This allows improvements and fixes but introduces governance risk.

Mitigations:

- Upgrades require **2-of-3 Safe approval**
- Upgrades must pass through the **timelock delay**
- Token upgrades use a **commit → approve → execute** pipeline
- Upgradeable contract changes must pass **storage-layout validation** before execution

Validation commands:

```bash
npm run validate:token
npm run validate:timelock
```

See `UPGRADE_POLICY.md` for the formal procedure.

---

## Supply Protection

Minting rules:

- Only the Timelock may mint (`mintByTimelock`)
- Minting requires multisig approval + timelock delay
- Supply cap is hard-enforced

**Maximum mintable supply: 200,000,000 ATAMO**

---

## Key Compromise Scenario

- **1 signer compromised:** insufficient for privileged execution
- **2 signers compromised:** governance control can be lost (catastrophic risk)

The timelock provides a detection and response window but does not eliminate governance risk.

Operators should monitor:

- Safe transaction queue
- Timelock `OperationScheduled` events
- Upgrade events

---

## Operational Security

See:

- `SIGNER-COMPROMISE-PLAYBOOK.md`
- `OPERATIONS.md`
- `RUNBOOK.md`
