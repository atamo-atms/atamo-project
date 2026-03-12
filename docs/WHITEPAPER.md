# ATAMO (ATMS) — Whitepaper

## 1. Overview
ATAMO is an ERC-20 token designed with a strict administrative security model:
- Administrative actions require **2-of-3 multisig approval** via Safe.
- Execution is enforced by a **time-delayed Timelock** (“Deliberation Period”).
- Token is upgradeable via UUPS with a **commit → approve → upgrade** pipeline enforced by the timelock.

## 2. Token Properties
- Name: ATAMO
- Symbol: ATMS
- Decimals: 18
- Smallest unit name: STILL
- Max Mintable Supply: 200,000,000 ATAMO (hard enforced by contract)

## 3. Supply & Minting
- No public mint
- Only the Timelock can mint (`mintByTimelock`)
- Minting is blocked while paused
- Total supply cannot exceed MAX_SUPPLY

## 4. Administrative Control Model
1) Safe multisig approval (2-of-3)
2) Timelock scheduling with minimum delay
3) Timelock execution within grace period

## 5. Pausing (Emergency)
The token supports pause/unpause, callable only by the timelock.

## 6. Upgrades
Upgrades require:
- prior upgrade request commit
- approval after a minimum time delay
- upgrade execution via timelock
- storage validation before execution

## 7. Transparency
Contracts are intended to be verified on Etherscan and proxies linked to implementations.

## 8. Non-Goals (Explicit)
ATAMO does **not** provide or claim:
- **No decentralization guarantee**
- **No censorship resistance guarantee**
- **No price stability**
- **No investment return expectation**

## 9. Risk Notice
ATAMO is software. Smart contracts can have vulnerabilities. Evaluate risk independently.

## 10. Links / Addresses
See:
- repo root `README.md`
- `docs/DEPLOYMENT.md`
- `docs/VERIFYING.md`
