# ATAMO Quickstart

This is the fastest way to understand the ATAMO repository.

## Mainnet Control Chain

-   **ATAMO Custodian Safe:**
    `0xe3b72bdb899364ce86949746D31CCba5f384b949`
-   **Timelock Proxy:** `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`
-   **Token Proxy:** `0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`

Control flow:

Safe → Timelock → Token

## Core Repository Files

-   `README.md` --- project overview
-   `docs/DEPLOYMENT.md` --- canonical deployment record
-   `docs/VERIFYING.md` --- how to verify on Etherscan
-   `docs/UPGRADE_POLICY.md` --- upgrade rules
-   `TESTING.md` --- test suite guide
-   `SECURITY.md` --- security reporting policy

## Core Commands

Compile:

npx hardhat compile

Run all tests:

npx hardhat test

Validate token upgrade safety:

npm run validate:token

Validate timelock upgrade safety:

npm run validate:timelock

## Key Security Properties

-   No single EOA controls the token
-   Timelock delay is enforced on privileged actions
-   Token supply is capped
-   Upgrades are timelock-controlled
-   Upgradeable contracts are storage-validated before upgrade execution
