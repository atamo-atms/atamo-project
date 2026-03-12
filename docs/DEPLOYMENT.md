# ATAMO Mainnet Deployment Record

This document is the canonical record of the ATAMO protocol deployment on Ethereum Mainnet.

Its purpose is to allow any third party to independently verify:

- the contracts
- the ownership chain
- the governance control
- the absence of a privileged private admin key
- the exact compiler and build configuration used

---

## Project Information

- **Project:** ATAMO
- **Symbol:** ATMS
- **Standard:** ERC-20 (Upgradeable, UUPS Proxy)
- **Decimals:** 18
- **Smallest Unit Name:** STILL
- **Maximum Mintable Supply:** 200,000,000 ATAMO

---

# Build Configuration (Locked)

The following settings are frozen and must match Etherscan verification.

- **Solidity Compiler:** 0.8.22
- **Optimizer:** Enabled
- **Optimizer Runs:** 200
- **EVM Version:** paris
- **License:** MIT

These values must match:
Etherscan → Contract → Code → Compiler Details

---

# Security Ownership Chain

```
ATAMO Custodian Safe (2-of-3)
        ↓
Deliberation Period Timelock (Proxy)
        ↓
ATAMO Token Proxy
        ↓
Token Implementation
```

No externally owned account (EOA) directly controls the token.

---

# Mainnet Contract Addresses

- **ATAMO Custodian Safe:** `0xe3b72bdb899364ce86949746D31CCba5f384b949`
- **Timelock Proxy:** `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`
- **Timelock Implementation:** `0xaa6aC50f21fFA895C0F1e5446E41f34Bb3c7FE5c`
- **Token Proxy:** `0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`
- **Token Implementation:** `0x8d7896bf6326cf1A17496136D13a3C8C916d07f9`
- **Governance Helper:** `0x90a8215E7c9a7993927C7e9f1De48808548ac491`
- **ATAMO Treasury Safe:** `0x2FF21b8ad25d43B126f98Df62DBD571ab760463C`

---

## Proxy Relationships

Token Proxy:
0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82

Token Implementation:
0x8d7896bf6326cf1A17496136D13a3C8C916d07f9

Timelock Proxy:
0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e

Timelock Implementation:
0xaa6aC50f21fFA895C0F1e5446E41f34Bb3c7FE5c

---

# Timelock Parameters

- **minDelay:** 172800 seconds (2 days)
- **gracePeriod:** 1209600 seconds (14 days)
- **guardian:** `address(0)` (disabled)

---

# Initial State

- **Token owner():** Timelock Proxy
- **Token timelock():** Timelock Proxy
- **Timelock owner():** ATAMO Custodian Safe
- **paused():** false
- **totalSupply():** 0

---

# Contract Metadata (Fill After Verification)

After verifying on Etherscan, record the following:

## Timelock Implementation

- Address: `0xaa6aC50f21fFA895C0F1e5446E41f34Bb3c7FE5c`
- Compiler: 0.8.22
- Optimizer: Enabled (200 runs)
- EVM Version: paris
- Metadata Reference: `Metadata Reference: See verified source code on Etherscan`

## Token Implementation

- Address: `0x8d7896bf6326cf1A17496136D13a3C8C916d07f9`
- Compiler: 0.8.22
- Optimizer: Enabled (200 runs)
- EVM Version: paris
- Metadata Reference: `Metadata Reference: See verified source code on Etherscan`

## Governance Helper

- Address: `0x90a8215E7c9a7993927C7e9f1De48808548ac491`
- Compiler: 0.8.22
- Optimizer: Enabled (200 runs)
- EVM Version: paris
- Metadata Reference: `Metadata Reference: See verified source code on Etherscan`

---

# Deployment Order

1. Create Safe multisig (2-of-3)
2. Deploy Timelock implementation
3. Deploy Timelock proxy (owned by Safe)
4. Deploy ATAMO Token implementation
5. Deploy ATAMO Token proxy (owned by Timelock)
6. Deploy SecureTokenGovernance helper

---

# Independent Verification Procedure

1. Open Etherscan
2. Search the Token Proxy address
3. Contract → Read as Proxy
4. Confirm:
   - name() = ATAMO
   - symbol() = ATMS
   - owner() = Timelock proxy

Then verify the Timelock:

- owner() = Safe multisig

This proves the deployer has no unilateral control.
