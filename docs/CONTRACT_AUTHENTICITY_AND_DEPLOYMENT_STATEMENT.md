Statement Date: 2026-03-09
Network: Ethereum Mainnet

# Contract Authenticity, Deployment Manifest, and Signed Deployment Statement for ATAMO

Use this pack to publish official ATAMO deployment records.

## Required public wording

> **The official ATAMO token on mainnet is the proxy at `0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`. The implementation contract is not the user-facing token.**

---

# Confirmed Mainnet Deployment Summary

### Timelock (Deliberation Period)

Proxy  
`0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`  

Deployment transaction  
`0x1ea5cd36892639769a9c1cf4d2b928394323e35af4bdd984147904853c0778e1`

Implementation  
`0xaa6aC50f21fFA895C0F1e5446E41f34Bb3c7FE5c`

Deployment transaction  
`0xd69dded0522699f9e7df2d6ae8cd2384a8c834923b3a999b175b3e76dbf4a0f1`

---

### ATAMO Token

Proxy  
`0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`

Deployment transaction  
`0xb1a4caa4a7e1d1b5cd4a4b376bd80324cab78801b0abdb083b64dc4b76669697`

Implementation  
`0x8d7896bf6326cf1A17496136D13a3C8C916d07f9`

Deployment transaction  
`0x0dbf5e928e19b7267e1eedf66414ca229d6084707e7e966518ef7fa9831dfc56`

---

### Governance Contract

Address  
`0x90a8215E7c9a7993927C7e9f1De48808548ac491`

Deployment transaction  
`0xf01dbbeebaedb0c056815bf15897f369c31a180b1516d243c34c5657161612c3`

---

### ATAMO Custodian Safe (Governance Multisig)

Safe address  
`0xe3b72bdb899364ce86949746D31CCba5f384b949`

Safe interface  
https://app.safe.global/home?safe=eth:0xe3b72bdb899364ce86949746D31CCba5f384b949

---

# Official Release Signing

The ATAMO deployment statement and release manifests are signed with the **ATAMO Release Key**.

PGP Fingerprint

05E5 39A2 05D1 33DE 4446 0BD6 3311 09D8 AFF8 B090

Public key file

atamo-release-key-public.asc

---

# Files to Publish and Sign

templates/ATAMO_DEPLOYMENT_STATEMENT.txt
templates/deployment-manifest.json
templates/deployment-records-full.json
MANIFEST.sha256
SIGNED_RELEASE.md

The first two files are the main public records.

The third file stores the full deployment input data for every contract.

---

# Verification Instructions

Anyone can independently verify the official release.

Verify PGP signature:

gpg --verify SIGNED_RELEASE.md.asc SIGNED_RELEASE.md

Verify manifest hashes:

sha256sum -c MANIFEST.sha256

Verify contract addresses:

Compare the addresses in this document with the deployment transactions on Ethereum mainnet.

---

# Deterministic Build Verification

The ATAMO source code and compiled artifacts are designed to support deterministic builds.

Independent developers can:

1. Download the published source code
2. Compile the contracts
3. Compare bytecode with deployed contracts

If the hashes match, the deployment is verified.

This methodology is used by security-critical open source projects such as Ethereum and Uniswap.
