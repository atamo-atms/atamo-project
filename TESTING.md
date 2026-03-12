# Testing Guide

This document describes the local security and behavior test suite for
ATAMO.

The test suite is designed to verify the most important properties of
the deployed architecture:

-   token supply cap enforcement
-   timelock-only privileged token controls
-   timelock scheduling and execution flow
-   cancellation and predecessor enforcement
-   owner / guardian / self-call permission boundaries
-   upgrade authorization path through timelock

------------------------------------------------------------------------

## Test Directory

All test files are stored in the root `tests/` folder.

Current suite:

-   `tests/token.cap.test.js`
-   `tests/token.permissions.test.js`
-   `tests/timelock.flow.test.js`
-   `tests/timelock.advanced.test.js`
-   `tests/timelock.permissions.test.js`
-   `tests/token.upgrade.test.js`

------------------------------------------------------------------------

## Requirements

-   Node.js
-   npm
-   project dependencies installed

Install dependencies:

npm install

or for deterministic install:

npm ci

------------------------------------------------------------------------

## Compile Before Testing

npx hardhat compile

------------------------------------------------------------------------

## Run All Tests

npx hardhat test

------------------------------------------------------------------------

## Run Individual Test Files

### 1. Token max supply cap

npx hardhat test tests/token.cap.test.js

Verifies: - minting exactly to the cap succeeds - minting above the cap
reverts

------------------------------------------------------------------------

### 2. Token permissions

npx hardhat test tests/token.permissions.test.js

Verifies: - only timelock can mint - non-timelock cannot pause -
non-timelock cannot unpause - token owner is timelock after
initialization

------------------------------------------------------------------------

### 3. Timelock basic flow

npx hardhat test tests/timelock.flow.test.js

Verifies: - operation scheduling - mandatory delay enforcement -
execution after delay - grace-period expiry behavior

------------------------------------------------------------------------

### 4. Timelock advanced controls

npx hardhat test tests/timelock.advanced.test.js

Verifies: - cancelled operations cannot execute - reschedule only delays
further - predecessor dependency is enforced

------------------------------------------------------------------------

### 5. Timelock permission controls

npx hardhat test tests/timelock.permissions.test.js

Verifies: - only owner can schedule - only owner can execute - only
owner can reschedule - guardian can cancel but cannot schedule or
execute - setMinDelay, setGracePeriod, and setGuardian require timelock
self-call

Note: The production deployment uses guardian = address(0) (disabled).
Guardian behavior is tested locally with a test deployment that enables
guardian.

------------------------------------------------------------------------

### 6. Upgrade authorization path

npx hardhat test tests/token.upgrade.test.js

Verifies: - requestUpgrade(commitHash) must occur first -
approveUpgrade(newImplementation, secret, nonce) must match the
committed hash - upgrade cannot execute while commit is still pending -
upgradeToAndCall(...) succeeds only through the timelock-controlled path

------------------------------------------------------------------------

## Expected Security Guarantees Covered by Tests

The current suite provides evidence for the following properties:

-   no single EOA directly controls token mint / pause / upgrade paths
-   token supply is capped onchain
-   timelock delay is enforced before privileged execution
-   suspicious scheduled operations can be cancelled
-   dependent operations cannot execute out of order
-   timelock parameter changes require scheduled self-call
-   token upgrade flow requires commit → approve → execute

------------------------------------------------------------------------

## Notes

These tests are local Hardhat tests and do not replace an independent
security audit.

Passing tests do not prove absence of all vulnerabilities.

Upgradeable contract changes should also be validated with:

npm run validate:token npm run validate:timelock

See: - docs/UPGRADE_POLICY.md - docs/REPRODUCIBLE_BUILD.md

------------------------------------------------------------------------

## Recommended Release Checklist

Before publishing a contract change:

1.  Run npx hardhat compile
2.  Run npx hardhat test
3.  Run npm run validate:token
4.  Run npm run validate:timelock if timelock code changed
5.  Update documentation if addresses, behavior, or procedures changed
