# ATAMO Release Integrity Pack

This repository contains the **ATAMO Release Integrity Pack**, a professional workflow and documentation set for publishing verifiable releases of the ATAMO protocol.

The goal is to allow anyone to independently verify:

- the authenticity of the release
- the integrity of distributed files
- the exact contracts deployed on Ethereum Mainnet
- the relationship between the source code and deployed contracts

This follows best practices used in security‑sensitive open‑source and blockchain infrastructure projects.

---

# Included Files

## Documentation

docs/PGP_KEY_AND_SIGNING_STEP_BY_STEP.md  
Step‑by‑step guide for creating and using the ATAMO release signing key.

docs/RELEASE_SIGNING.md  
Instructions for signing an official ATAMO release.

docs/REPRODUCIBLE_BUILD.md  
Guide for verifying that the distributed source archive matches the tagged source code.

docs/CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md  
Explanation of the official ATAMO contract deployment and verification process.

---

## Templates

templates/ATAMO_DEPLOYMENT_STATEMENT.txt  
Official signed statement declaring the canonical ATAMO deployment.

templates/deployment-manifest.json  
Structured machine‑readable deployment summary.

templates/deployment-records-full.json  
Full deployment records including raw transaction input data.

templates/release-checksums.sha256.example  
Example checksum file showing the structure used for release integrity verification.

---

## Scripts

scripts/sign-release-example.sh  
Example script demonstrating how a maintainer signs a release package.

scripts/verify-release-example.sh  
Example script allowing anyone to verify release signatures and checksums.

---

# Mainnet Deployment Data

The following contracts represent the official ATAMO deployment on Ethereum Mainnet.

Token Proxy  
0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82

Token Implementation  
0x8d7896bf6326cf1A17496136D13a3C8C916d07f9

Timelock Proxy  
0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e

Timelock Implementation  
0xaa6aC50f21fFA895C0F1e5446E41f34Bb3c7FE5c

Governance  
0x90a8215E7c9a7993927C7e9f1De48808548ac491

ATAMO Custodian Safe  
0xe3b72bdb899364ce86949746D31CCba5f384b949

Safe Interface  
https://app.safe.global/home?safe=eth:0xe3b72bdb899364ce86949746D31CCba5f384b949

Deployment records include:

- all five deployment transaction hashes
- all five deployment block numbers
- all five deployment timestamps
- all five full transaction input data blobs

These values are stored in:

templates/deployment-records-full.json

---

# Fields That Must Be Filled Before Release

The following values are intentionally left blank until the final release is created.

PGP fingerprint  
The fingerprint of the ATAMO release signing key.

Statement date  
The date the deployment statement is signed.

Git tag  
Example: v1.0.0

Git commit  
The exact commit hash referenced by the tag.

Source archive SHA256  
Checksum of the release source archive.

Deployment manifest SHA256  
Checksum of the deployment manifest.

These values are inserted during the release process and then cryptographically signed.

---

# Release Verification

Anyone can independently verify an ATAMO release by:

1. Verifying the Git tag signature
2. Verifying the release file signatures
3. Verifying SHA256 checksums
4. Confirming contract addresses on Ethereum Mainnet

Example verification script:

scripts/verify-release-example.sh

---

# Security Model

The ATAMO release process relies on:

- signed Git tags
- PGP release signatures
- deterministic release archives
- publicly verifiable blockchain deployment data

Together these allow independent verification of both:

- software integrity
- deployment authenticity

---

# Purpose

This release integrity pack exists to ensure that:

- the official ATAMO contracts are unambiguous
- releases cannot be silently modified
- third parties can independently audit the deployment
