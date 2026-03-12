# AUDIT_PREPARATION.md --- ATAMO

This document is intended to help security auditors quickly understand
the ATAMO system before beginning a full audit.

It summarizes the protocol architecture, trust assumptions, upgrade
mechanics, and security-critical components.

------------------------------------------------------------------------

# Project Overview

ATAMO is an ERC‑20 token deployed on Ethereum Mainnet with a governance
architecture designed to eliminate single‑key administrative control.

Administrative authority is separated across:

Safe Multisig → Timelock → Token Proxy

Key goals:

• prevent unilateral admin control\
• enforce governance transparency\
• delay privileged operations before execution

------------------------------------------------------------------------

# Mainnet Deployment

Safe Multisig (2‑of‑3):

0xe3b72bdb899364ce86949746D31CCba5f384b949

Timelock Proxy:

0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e

Timelock Implementation:

0xaa6aC50f21fFA895C0F1e5446E41f34Bb3c7FE5c

Token Proxy:

0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82

Token Implementation:

0x8d7896bf6326cf1A17496136D13a3C8C916d07f9

------------------------------------------------------------------------

# Contract Architecture

Contracts included in the repository:

contracts/

Timelock.sol\
SecureToken.sol\
SecureTokenGovernance.sol

Key properties:

Timelock • schedules privileged actions • enforces minimum delay •
supports cancellation

SecureToken • ERC‑20 upgradeable (UUPS) • supply capped • minting
restricted to timelock

SecureTokenGovernance • proposal helper • not upgradeable

------------------------------------------------------------------------

# Governance Model

Administrative actions require:

1)  Safe multisig approval (2‑of‑3)
2)  Timelock scheduling
3)  Mandatory waiting period
4)  Timelock execution

Minimum delay:

172800 seconds (2 days)

Grace period:

1209600 seconds (14 days)

Guardian:

disabled

------------------------------------------------------------------------

# Token Properties

Token Name: ATAMO\
Symbol: ATMS\
Decimals: 18\
Max Supply: 200,000,000 ATAMO

Supply enforcement:

MAX_SUPPLY constant in SecureToken.sol.

Minting only through:

mintByTimelock(address,uint256)

------------------------------------------------------------------------

# Upgrade System

ATAMO uses the UUPS proxy pattern.

Upgrade pipeline:

requestUpgrade(commitHash) ↓ wait delay ↓
approveUpgrade(newImplementation, secret, nonce) ↓
upgradeToAndCall(newImplementation)

Additional protections:

• timelock enforced • multisig approval required • storage layout
validation required

------------------------------------------------------------------------

# Storage Layout Safety

Upgradeable contracts must maintain storage compatibility.

Rules:

• never reorder variables • never change variable types • never remove
variables • append only • storage gaps cannot increase

Validation commands:

npm run validate:token\
npm run validate:timelock

------------------------------------------------------------------------

# Test Coverage

Tests are located in:

tests/

Key test categories:

Token supply cap Token permissions Timelock scheduling Timelock
cancellation Timelock dependency rules Upgrade authorization path

Run all tests:

npx hardhat test

------------------------------------------------------------------------

# Security Documentation

Auditors should review:

docs/SECURITY_ARCHITECTURE.md\
docs/SECURITY_MODEL.md\
docs/THREAT_MODEL.md\
docs/PROTOCOL_INVARIANTS.md\
docs/RISK_DISCLOSURES.md\
docs/UPGRADE_POLICY.md

------------------------------------------------------------------------

# Known Risk Assumptions

System assumes:

• at least two Safe signers remain honest • Safe signer operational
security is maintained • deployed code matches verified source

Catastrophic scenarios:

• compromise of two Safe signers • critical smart contract vulnerability
• severe operational error

------------------------------------------------------------------------

# Security Contact

security@atamo-atms.org

Responsible disclosure is encouraged.

Please report vulnerabilities privately before public disclosure.
