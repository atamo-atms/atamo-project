# SECURITY_MODEL.md — ATAMO (ATMS)

## Core Principle
**No single private key can control the token.**

Control chain:
**2-of-3 Safe** → **Timelock** → **Token proxy**

The proxy delegates execution to the token implementation contract,
while governance authority remains controlled by the timelock.
---

## Guarantees (By Design)
- no single signer can mint, pause, or upgrade
- privileged actions are visible before execution (timelock delay)

---

## Upgradeability (Acknowledged Risk)
ATAMO uses UUPS upgradeable proxies.
Mitigations:
- Safe 2-of-3 approval
- timelock delay
- token commit → approve gating
- storage layout discipline (see `UPGRADE_POLICY.md`)
- pre-upgrade validation with `npm run validate:token` and `npm run validate:timelock`

---

## Supply Protection
- only timelock may mint (`mintByTimelock`)
- supply cap enforced (MAX_SUPPLY)

---

## Key Compromise Scenarios
- 1 signer compromised: insufficient
- 2 signers compromised: catastrophic risk (timelock still delays execution)

---

## Non-Goals (Explicit)
ATAMO does **not** provide or claim:
- **No decentralization guarantee**
- **No censorship resistance guarantee**
- **No price stability**
- **No investment return expectation**

---

## Release Integrity

ATAMO publishes signed releases and reproducible build documentation
to allow independent verification of source authenticity and deployment records.

See:

- `SECURITY_RELEASE_PROCESS.md`
- `docs/RELEASE_SIGNING.md`
- `docs/REPRODUCIBLE_BUILD.md`