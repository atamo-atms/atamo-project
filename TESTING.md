# Testing Guide

This document describes the local security, behavior, edge-case, fuzz,
economic-attack, invariant, and gas test suite for ATAMO.

The test suite is designed to verify the most important properties of the
deployed architecture:

- token supply cap enforcement
- timelock-only privileged token controls
- timelock scheduling and execution flow
- cancellation and predecessor enforcement
- owner, guardian, and timelock self-call permission boundaries
- upgrade authorization through the timelock-controlled path
- participation vault staking and unstaking behavior
- participation vault reward accounting
- proposal creation, support, finalization, and execution-link tracking
- TokenActionRecorder storage and edge behavior
- attack-simulation and economic-abuse resistance
- branch, edge, invariant, support-fuzz, and gas coverage

---

## Test Directory

All test files are stored in the root `test/` folder.

Current suite:

```text
test/
  ATAMO.attack.simulation.test.js
  ATAMO.economic.attack.test.js
  ATMSParticipationVault.edge.test.js
  ATMSParticipationVault.gas.test.js
  ATMSParticipationVault.invariant.test.js
  ATMSParticipationVault.max.test.js
  ATMSParticipationVault.support.fuzz.test.js
  governance.test.js
  SecureToken.test.js
  Timelock.branch.test.js
  Timelock.edge.test.js
  timelock.advanced.test.js
  timelock.flow.test.js
  timelock.permissions.test.js
  timelock.test.js
  token.cap.test.js
  token.permissions.test.js
  token.test.js
  token.upgrade.test.js
  TokenActionRecorder.branch.test.js
  TokenActionRecorder.edge.test.js
  TokenActionRecorder.test.js

  echidna/
```

---

## Requirements

Recommended environment:

```text
Node.js LTS
npm
Hardhat
Linux or macOS shell environment
```

Install dependencies:

```bash
npm ci
```

`npm ci` is recommended over `npm install` for deterministic dependency
resolution during testing and release verification.

---

## Clean Build Before Testing

```bash
npx hardhat clean
npx hardhat compile
```

The contracts should compile without warnings or errors before running tests.

---

## Run All Tests

```bash
npx hardhat test
```

---

## Run Individual Test Files

### Token Tests

#### Basic token behavior

```bash
npx hardhat test test/token.test.js
```

#### SecureToken behavior

```bash
npx hardhat test test/SecureToken.test.js
```

#### Token max supply cap

```bash
npx hardhat test test/token.cap.test.js
```

#### Token permissions

```bash
npx hardhat test test/token.permissions.test.js
```

#### Token upgrade authorization path

```bash
npx hardhat test test/token.upgrade.test.js
```

---

## Timelock Tests

### Timelock basic behavior

```bash
npx hardhat test test/timelock.test.js
```

### Timelock flow

```bash
npx hardhat test test/timelock.flow.test.js
```

### Timelock advanced controls

```bash
npx hardhat test test/timelock.advanced.test.js
```

### Timelock permission controls

```bash
npx hardhat test test/timelock.permissions.test.js
```

### Timelock branch coverage

```bash
npx hardhat test test/Timelock.branch.test.js
```

### Timelock edge cases

```bash
npx hardhat test test/Timelock.edge.test.js
```

---

## Participation Vault Tests

### Participation Vault edge cases

```bash
npx hardhat test test/ATMSParticipationVault.edge.test.js
```

### Participation Vault gas tests

```bash
npx hardhat test test/ATMSParticipationVault.gas.test.js
```

### Participation Vault invariants

```bash
npx hardhat test test/ATMSParticipationVault.invariant.test.js
```

### Participation Vault maximum-boundary tests

```bash
npx hardhat test test/ATMSParticipationVault.max.test.js
```

### Participation Vault support fuzz tests

```bash
npx hardhat test test/ATMSParticipationVault.support.fuzz.test.js
```

---

## TokenActionRecorder Tests

### TokenActionRecorder basic behavior

```bash
npx hardhat test test/TokenActionRecorder.test.js
```

### TokenActionRecorder edge cases

```bash
npx hardhat test test/TokenActionRecorder.edge.test.js
```

### TokenActionRecorder branch coverage

```bash
npx hardhat test test/TokenActionRecorder.branch.test.js
```

---

## Governance and Attack-Simulation Tests

### Governance behavior

```bash
npx hardhat test test/governance.test.js
```

### Attack simulation tests

```bash
npx hardhat test test/ATAMO.attack.simulation.test.js
```

### Economic attack tests

```bash
npx hardhat test test/ATAMO.economic.attack.test.js
```

---

## Coverage

Run Solidity coverage analysis:

```bash
npx hardhat coverage
```

Coverage analysis helps identify:

- untested branches
- untested revert paths
- partially covered permission logic
- unreachable or dead code paths

High coverage does not prove the absence of vulnerabilities.

Coverage should be interpreted together with:

- invariant testing
- manual review
- threat modeling
- deployment simulation
- independent auditing

---

## Echidna Invariant Testing

The repository includes Echidna-based invariant testing under:

```text
test/echidna/
```

Echidna tests are used to verify invariant and property-based security
assumptions across upgradeable governance and staking flows.

Typical properties tested include:

- supply cap preservation
- governance permission boundaries
- timelock authorization guarantees
- staking accounting consistency
- reward-accounting invariants
- upgrade authorization restrictions
- execution-order guarantees

Run Echidna tests according to the local Echidna configuration and profiles
defined for the repository environment.

---

## Expected Security Properties Covered by Tests

The current suite provides evidence for the following properties:

### Governance Security

- no externally owned account directly controls privileged token functions
- privileged token execution requires Safe + Timelock flow
- timelock delay enforcement occurs before privileged execution
- scheduled operations cannot execute before ETA
- expired operations cannot execute after grace expiration
- cancelled operations cannot execute
- predecessor dependencies enforce execution ordering
- timelock parameter changes require scheduled timelock self-call

### Token Security

- total token supply cannot exceed the on-chain cap
- minting above the cap reverts
- non-authorized accounts cannot mint
- non-authorized accounts cannot pause or unpause
- ownership renouncement is disabled
- upgrade authorization follows enforced timelock-controlled flow

### Upgrade Security

- upgrade requests require prior commit registration
- upgrade approvals must match committed parameters
- approved implementation must match consumed implementation
- unauthorized UUPS upgrades revert
- upgrade approval state is consumed after successful upgrade

### Vault Security

- staking accounting remains internally consistent
- withdrawal accounting remains internally consistent
- reward accounting remains internally consistent
- participation rights require mature stake
- unstake penalties follow configured policy rules
- reward-share updates remain synchronized with staking state

### Governance Registry Security

- proposal creation follows participation rules
- support tracking follows proposal lifecycle rules
- support refresh logic preserves accounting consistency
- execution-link tracking preserves proposal relationships
- malformed governance actions revert

### Recorder Security

- TokenActionRecorder proposals are Safe-restricted
- malformed recorder actions revert
- timelock argument storage remains deterministic

### Adversarial Simulation

- attack simulations exercise permission boundaries
- economic-abuse simulations exercise reward and staking mechanics
- edge-case tests exercise uncommon execution paths
- fuzz tests exercise support-weight and proposal-state transitions
- invariant tests exercise accounting and authorization consistency

---

## Upgrade Validation

Upgradeable contract changes should also be validated with:

```bash
npm run validate:token
npm run validate:timelock
```

Run token validation when `SecureToken.sol` changes.

Run timelock validation when `Timelock.sol` changes.

If proxy storage layout or upgrade authorization logic changes, review storage
layout carefully before deployment.

---

## Recommended Release Checklist

Before publishing a contract change:

1. Run `npm ci`
2. Run `npx hardhat clean`
3. Run `npx hardhat compile`
4. Run `npx hardhat test`
5. Run `npx hardhat coverage`
6. Run `npm run validate:token`
7. Run `npm run validate:timelock` if timelock code changed
8. Review storage layout if upgradeable contracts changed
9. Update documentation if addresses, behavior, scripts, or procedures changed
10. Update release manifests and checksums
11. Sign release artifacts according to the release process

---

## Notes

The local test suite is intended to provide engineering and operational
evidence for expected protocol behavior.

Passing tests do not prove the absence of vulnerabilities.

Testing should be combined with:

- manual review
- storage-layout review
- threat modeling
- deployment simulation
- Safe transaction simulation before signing
- reproducible-build verification
- independent security auditing
- post-deployment monitoring

Recommended additional verification steps before production releases:

- deterministic rebuild verification
- runtime bytecode comparison
- release signature verification
- release checksum verification
- governance ownership verification
- deployment-manifest review

See also:

- `docs/UPGRADE_POLICY.md`
- `docs/REPRODUCIBLE_BUILD.md`
- `docs/THREAT_MODEL.md`
- `docs/PROTOCOL_INVARIANTS.md`
- `docs/MONITORING.md`
- `SECURITY_RELEASE_PROCESS.md`
