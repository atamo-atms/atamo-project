Statement Date: 2026-03-09  
Network: Ethereum Mainnet  
Project: ATAMO

# Reproducible Build Guide for ATAMO

This guide adapts reproducible-build practices to a Solidity + Hardhat + upgradeable-contract workflow and is intended for public release verification.

## Purpose

A third party should be able to:

1. check out the exact signed source version
2. use the same toolchain versions
3. run the same build commands
4. compare the same outputs
5. verify that the published release artifacts and deployment records correspond to the released source

For ATAMO, the most important reproducible outputs are:

- compiler version and settings
- ABI files
- bytecode and deployed bytecode
- source archive checksums
- deployment manifest checksums
- release statement checksums

---

## Official mainnet wording

> The official ATAMO token on mainnet is the proxy at `0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`. The implementation contract is not the user-facing token.

---

## Official mainnet deployment references

- Timelock proxy: `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`
- Timelock implementation: `0xaa6aC50f21fFA895C0F1e5446E41f34Bb3c7FE5c`
- Token proxy: `0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`
- Token implementation: `0x8d7896bf6326cf1A17496136D13a3C8C916d07f9`
- Governance: `0x90a8215E7c9a7993927C7e9f1De48808548ac491`

---

## 1. Pin the toolchain strictly

Reproducibility requires the same versions across machines.

### Pin Node.js

Use one exact version, not a range.

Create `.nvmrc`:

```text
22.13.1
```

If you use a different exact version in production, replace this with the real one and keep it stable across releases.

### Pin npm dependencies

Commit the lockfile:

- `package-lock.json` if you use npm
- `pnpm-lock.yaml` if you use pnpm
- `yarn.lock` if you use yarn

Install release dependencies with:

```bash
npm ci
```

Do not use `npm install` for official release builds because it can change the resolved dependency tree.

---

## 2. Pin Solidity compiler versions and settings

Use explicit compiler versions and explicit optimizer settings in `hardhat.config.js` or `hardhat.config.ts`.

Example:

```js
solidity: {
  compilers: [
    {
      version: "0.8.24",
      settings: {
        optimizer: {
          enabled: true,
          runs: 200
        },
        evmVersion: "paris"
      }
    }
  ]
}
```

Do not leave compiler versions vague.

For upgradeable contracts, compiler settings must remain identical between the release build and verification build.

---

## 3. Keep build inputs stable

Builds stop being reproducible when inputs vary.

Avoid changing during official builds:

- source filenames
- import paths
- compiler version
- optimizer runs
- environment-dependent prebuild scripts
- generated files with timestamps
- unstaged working-tree changes
- lockfile contents

Before an official release, confirm the repository is clean:

```bash
git status --short
```

It should show nothing unexpected.

---

## 4. Build from a signed tag, not from a branch snapshot

Example:

```bash
git checkout v1.0.0
git tag -v v1.0.0
npm ci
npx hardhat clean
npx hardhat compile
```

This ties the build to a signed Git object instead of a mutable branch state.

---

## 5. Record the exact environment

For each official release, record:

- operating system
- Node version
- npm version
- Hardhat version
- solc version
- OpenZeppelin package versions
- exact build commands
- Git tag
- Git commit

Example capture:

```bash
node --version
npm --version
npx hardhat --version
npm ls --depth=0
git rev-parse HEAD
git describe --tags --always
```

Publish the results in release notes or a release appendix.

---

## 6. Normalize release archives

When creating source archives for publication, prefer Git-generated archives from signed tags:

```bash
mkdir -p releases
git archive --format=tar.gz --output releases/atamo-v1.0.0-source.tar.gz v1.0.0
```

This avoids random GUI ZIP metadata differences and ties the archive directly to the signed tag.

---

## 7. Generate and compare deterministic outputs

After compiling, hash the outputs that matter.

Examples for contract artifact JSON files:

```bash
sha256sum artifacts/contracts/**/*.json
```

For a stable artifact snapshot:

```bash
find artifacts -type f -print0 | sort -z | xargs -0 sha256sum > releases/build-artifacts-v1.0.0.sha256
```

Then sign that checksum file:

```bash
gpg --armor --detach-sign releases/build-artifacts-v1.0.0.sha256
```

If your actual artifact paths differ, use the real paths from your project.

---

## 8. Two-machine verification workflow

This is the practical reproducible-build test.

### Machine A

```bash
git clone YOUR_REPO_URL atamo-a
cd atamo-a
git checkout v1.0.0
git tag -v v1.0.0
npm ci
npx hardhat clean
npx hardhat compile
find artifacts -type f -print0 | sort -z | xargs -0 sha256sum > build-artifacts-v1.0.0.machineA.sha256
```

### Machine B

```bash
git clone YOUR_REPO_URL atamo-b
cd atamo-b
git checkout v1.0.0
git tag -v v1.0.0
npm ci
npx hardhat clean
npx hardhat compile
find artifacts -type f -print0 | sort -z | xargs -0 sha256sum > build-artifacts-v1.0.0.machineB.sha256
```

### Compare

```bash
diff -u build-artifacts-v1.0.0.machineA.sha256 build-artifacts-v1.0.0.machineB.sha256
```

If the files match, your build is reproducible for those outputs.

---

## 9. For deployed contracts, verify bytecode identity too

For smart contracts, verify that:

- local compiled bytecode matches the verified source settings
- explorer verification matches the deployed contract
- proxy and implementation roles are documented correctly
- release statements use the proxy as the official token address

For ATAMO, the official token is the proxy:

`0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`

---

## 10. Reproducibility checklist for ATAMO

Before each meaningful release:

- signed tag created and verified
- exact Node version pinned
- lockfile committed
- exact compiler version pinned
- optimizer settings pinned
- `npm ci` used
- `npx hardhat clean` run
- contracts compiled from a clean tree
- build artifacts hashed
- checksum file signed
- deployment manifest signed
- deployment statement signed
- release note signed if used

---

## 11. What can break reproducibility

Common causes:

- using `npm install` instead of `npm ci`
- different Node.js versions
- different Hardhat or solc versions
- changed optimizer settings
- changed import path layout
- generated files containing timestamps or machine-local paths
- building from uncommitted files
- dependency lockfile drift

---

## 12. Strongest public-facing reproducible build package

For a major release, publish:

- signed Git tag
- source archive generated from that tag
- checksum file for archive and manifests
- signed checksum file
- machine-readable deployment manifest
- signed deployment statement
- exact toolchain versions
- exact build commands
- optional second-machine verification note

This is enough to make ATAMO look like a disciplined engineering project instead of a casual token release.

---

## 13. Recommended release verification commands

```bash
git tag -v v1.0.0
sha256sum releases/atamo-v1.0.0-source.tar.gz
sha256sum -c MANIFEST.sha256
gpg --verify SIGNED_RELEASE.md.asc SIGNED_RELEASE.md
gpg --verify deployment-records-full.json.asc deployment-records-full.json
```

---

## 14. Long-term note

Reproducibility is strongest when combined with:

- signed commits
- signed tags
- signed release archives
- signed checksum files
- signed deployment statements
- signed machine-readable manifests

That full chain is the professional standard for security-sensitive open-source releases.
