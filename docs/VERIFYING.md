# How Anyone Can Verify ATAMO Exists

You do NOT need to trust the developers.

You can independently verify the system from a clean computer using only public blockchain data and the signed release materials in this repository.

---

## Official Token Address

The official ATAMO token on Ethereum mainnet is the **proxy contract**:

`0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`

The proxy delegates execution to the implementation contract, while governance control remains enforced by the timelock.

---

# Step 1 — Verify the Token Contract

1. Open **https://etherscan.io**
2. Search the token proxy address:

`0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`

3. Open:

**Contract → Read as Proxy**

Confirm the following values:

| Function | Expected Value |
|----------|---------------|
| `name()` | ATAMO |
| `symbol()` | ATMS |
| `decimals()` | 18 |
| `owner()` | `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e` |
| `timelock()` | `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e` |

This confirms the token is controlled by the **Timelock**, not by a private wallet.

---

# Step 2 — Verify the Timelock Contract

Search:

`0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`

Open:

**Contract → Read as Proxy**

Confirm:

| Function | Expected Value |
|----------|---------------|
| `owner()` | `0xe3b72bdb899364ce86949746D31CCba5f384b949` |
| `minDelay()` | 172800 |
| `gracePeriod()` | 1209600 |
| `guardian()` | `0x0000000000000000000000000000000000000000` |

This proves governance is controlled by the **ATAMO Custodian Safe (2‑of‑3 multisig)**.

---

# Step 3 — Verify the Multisig Safe

Open:

https://app.safe.global/home?safe=eth:0xe3b72bdb899364ce86949746D31CCba5f384b949

Confirm:

- The Safe has **3 owners**
- Threshold is **2 signatures required**
- Transactions must be proposed and signed before execution

---

# Step 4 — Verify Release Authenticity

ATAMO publishes signed release materials to allow independent verification of:

- source code
- deployment records
- contract authenticity

Key files:

- `docs/CONTRACT_AUTHENTICITY_AND_DEPLOYMENT_STATEMENT.md`
- `docs/RELEASE_SIGNING.md`
- `docs/REPRODUCIBLE_BUILD.md`

Verification scripts:

- `scripts/verify-release-example.sh`

These allow anyone to:

1. Verify signed release archives
2. Verify deployment manifests
3. Confirm the repository source matches the deployed contracts

---

# Step 5 — Verify Release Artifacts

ATAMO releases include a signed checksum manifest that defines the
official release artifacts.

The manifest lists SHA256 hashes of each release file and is signed
using the ATAMO Release PGP key.

Release files are located in:


releases/


Example:


releases/
atamo-v1.0.0-source.tar.gz
atamo-v1.0.0-release-notes.txt
deployment-manifest.mainnet.json
ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-03-09.txt
manifest-2026-03-14.txt
manifest-2026-03-14.txt.asc


## Import the ATAMO release key


gpg --import atamo-release-key-public.asc


Verify the fingerprint:


05E539A205D133DE44460BD6331109D8AFF8B090


## Verify the signed manifest


gpg --verify manifest-2026-03-14.txt.asc manifest-2026-03-14.txt


Expected result:


Good signature from "ATAMO Release Key"


## Verify release artifact hashes


sha256sum -c manifest-2026-03-14.txt


Expected result:


atamo-v1.0.0-source.tar.gz: OK
atamo-v1.0.0-release-notes.txt: OK
deployment-manifest.mainnet.json: OK
ATAMO_DEPLOYMENT_STATEMENT_mainnet_2026-03-09.txt: OK


If all files verify successfully, the release artifacts are authentic
and match the signed release manifest.

---

# What This Proves

Independent verification confirms:

- The token is not controlled by an externally owned account (EOA)
- Governance flows through **multisig → timelock → token**
- Administrative actions require a **minimum 2‑day delay**
- No emergency single‑key guardian exists
- The deployer cannot secretly mint tokens or upgrade the contract
- Release artifacts can be verified using cryptographic signatures

All of this is enforced by smart contract logic and publicly verifiable cryptographic proofs.

