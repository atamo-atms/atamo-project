# Security Policy (ATAMO)

Primary security contact:
security@atamo-atms.org

See also:
SECURITY_CONTACT.md

ATAMO is security-sensitive infrastructure software.

If you believe you have found a vulnerability or security weakness, please report it privately.

## Reporting

**Email:** security@atamo-atms.org  
**Subject line:** `[ATAMO Security] <short summary>`

Please include:
- a clear description of the issue
- affected contract(s) / file(s)
- steps to reproduce (or a minimal PoC, if safe)
- potential impact (what an attacker could do)
- any suggested mitigation

## Please do not

- Open a public GitHub issue for vulnerabilities
- Post exploits, PoCs, or attack details publicly before coordination
- Attempt mainnet exploitation

## Response process

We will:
- acknowledge receipt as soon as possible
- assess severity and impact
- coordinate a fix or mitigation
- discuss a disclosure timeline with the reporter

## Upgrade security model

ATAMO upgrades are not instant.

They are protected by:
- **2-of-3 Safe approval**
- **Timelock delay**
- **Onchain visibility before execution**
- **Storage-layout validation before upgrade execution**

Production control chain:
- **ATAMO Custodian Safe:** `0xe3b72bdb899364ce86949746D31CCba5f384b949`
- **Timelock proxy:** `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`
- **Token proxy:** `0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`

Validation commands:
- `npm run validate:token`
- `npm run validate:timelock`

See:
- `docs/UPGRADE_POLICY.md`
- `docs/REPRODUCIBLE_BUILD.md`

## Scope

This policy covers:
- Solidity contracts in `contracts/`
- Hardhat scripts in `scripts/`
- security-critical documentation related to operations and governance

Thank you for helping keep ATAMO safer.
