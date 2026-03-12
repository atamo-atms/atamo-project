# TRUST_VERIFICATION_CHECKLIST.md --- ATAMO

This checklist allows any user, reviewer, exchange, or auditor to verify
the core trust assumptions of ATAMO directly on Etherscan.

The goal is simple:

**verify the most important security facts in under 60 seconds.**

------------------------------------------------------------------------

## Mainnet Addresses

-   **ATAMO Custodian Safe:**
    `0xe3b72bdb899364ce86949746D31CCba5f384b949`
-   **Timelock Proxy:** `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`
-   **Token Proxy:** `0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`

------------------------------------------------------------------------

## 1) Verify the Token Proxy

Open the token proxy on Etherscan:

`0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`

Open:

**Contract → Read as Proxy**

Confirm:

-   `name()` = `ATAMO`
-   `symbol()` = `ATMS`
-   `decimals()` = `18`
-   `owner()` = `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`
-   `timelock()` = `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`

If true, the token is controlled by the Timelock, not by a personal
wallet.

------------------------------------------------------------------------

## 2) Verify the Timelock Proxy

Open the timelock proxy on Etherscan:

`0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`

Open:

**Contract → Read as Proxy**

Confirm:

-   `owner()` = `0xe3b72bdb899364ce86949746D31CCba5f384b949`
-   `minDelay()` = `172800`
-   `gracePeriod()` = `1209600`
-   `guardian()` = `0x0000000000000000000000000000000000000000`

If true, governance is controlled by the Safe and delayed by the
Timelock.

------------------------------------------------------------------------

## 3) Verify the Control Chain

The expected control chain is:

Safe → Timelock → Token

Check:

-   Timelock owner = Safe
-   Token owner = Timelock
-   Token timelock pointer = Timelock

If all three match, there is no direct externally owned account admin
path.

------------------------------------------------------------------------

## 4) Verify the Proxy Relationship

On the token and timelock pages, confirm Etherscan shows them as proxies
and links to their implementations.

Expected implementation addresses:

-   **Timelock Implementation:**
    `0xaa6aC50f21fFA895C0F1e5446E41f34Bb3c7FE5c`
-   **Token Implementation:**
    `0x8d7896bf6326cf1A17496136D13a3C8C916d07f9`

If Etherscan shows the proxy relationship correctly, users are looking
at the correct logic contracts.

------------------------------------------------------------------------

## 5) Verify Contract Source Code

On Etherscan, confirm the implementation contracts show:

-   **Contract Source Code Verified**
-   compiler version matches project docs
-   optimizer settings match project docs
-   EVM version matches project docs

Reference docs:

-   `docs/DEPLOYMENT.md`
-   `docs/REPRODUCIBLE_BUILD.md`

------------------------------------------------------------------------

## 6) Verify No Single-Key Mint Path

The token does not expose public minting to an EOA.

Minting is only possible through:

`mintByTimelock(address,uint256)`

And that function is restricted to the Timelock.

A normal user wallet should not be able to call it successfully.

------------------------------------------------------------------------

## 7) Verify Upgrades Are Not Instant

Check documentation and onchain ownership:

-   token upgrades require Timelock control
-   timelock upgrades require scheduled self-call
-   storage validation commands exist:
    -   `npm run validate:token`
    -   `npm run validate:timelock`

Reference docs:

-   `docs/UPGRADE_POLICY.md`
-   `docs/TESTING.md`
-   `docs/AUDIT_PREPARATION.md`

------------------------------------------------------------------------

## 8) Verify Security Documentation Exists

A serious repository should include:

-   `SECURITY.md`
-   `TESTING.md`
-   `docs/SECURITY_ARCHITECTURE.md`
-   `docs/SECURITY_MODEL.md`
-   `docs/THREAT_MODEL.md`
-   `docs/PROTOCOL_INVARIANTS.md`
-   `docs/UPGRADE_POLICY.md`
-   `docs/RISK_DISCLOSURES.md`

ATAMO includes these documents to make review easier.

------------------------------------------------------------------------

## Quick Pass / Fail Summary

ATAMO passes the basic trust checklist if:

-   token owner = timelock
-   timelock owner = Safe
-   guardian = disabled
-   minDelay = 2 days
-   source code is verified
-   proxy relationships are visible
-   no direct EOA admin path exists

------------------------------------------------------------------------

## Final Principle

The purpose of this checklist is not to ask users for trust.

It is to make trust **unnecessary** by letting anyone verify the
critical control chain directly onchain.
