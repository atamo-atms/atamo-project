
# PGP Key + Commit Signing + Tag Signing + Release Signing for ATAMO

This guide is written for a practical ATAMO workflow on a development machine.

## Goal

You want one persistent cryptographic identity that proves:

- which Git commits are yours
- which Git tags are official
- which release files are official
- which deployed contract addresses are official

That identity is your ATAMO release PGP key.

ATAMO Release Key Fingerprint:

05E539A205D133DE44460BD6331109D8AFF8B090

Key ID:

331109D8AFF8B090

Project email: security@atamo-atms.org:

<>

---

## 1. Install GnuPG

### Windows
Use Gpg4win.

### Linux

```bash
gpg --version
```

---

## 2. ATAMO signing identity

Name: ATAMO Release Key  
Email: (leave blank for now)  
Comment: Mainnet Release Signing

---

## 3. Key structure used by ATAMO

- ed25519 master key (certify)
- ed25519 signing subkey
- cv25519 encryption subkey

---

## 4. List keys

```bash
gpg --list-secret-keys --keyid-format LONG
```

Example ATAMO output:

sec   ed25519/331109D8AFF8B090  
      05E539A205D133DE44460BD6331109D8AFF8B090  
uid   ATAMO Release Key (Mainnet Release Signing)

---

## 5. Export public key

```bash
gpg --armor --export 331109D8AFF8B090 > atamo-release-key-public.asc
```

---

## 6. Backup secret keys

```bash
gpg --armor --export-secret-keys 331109D8AFF8B090 > atamo-release-key-secret-backup.asc
gpg --armor --export-secret-subkeys 331109D8AFF8B090 > atamo-release-key-secret-subkeys.asc
```

Revocation certificate:

```bash
gpg --output atamo-release-key-revocation.asc --gen-revoke 331109D8AFF8B090
```

---

## 7. Configure Git

```bash
git config user.name "ATAMO Release Key"
git config user.email ""
git config user.signingkey 331109D8AFF8B090
git config commit.gpgsign true
git config tag.gpgSign true
```

---

## 8. Sign commit

```bash
git commit -S -m "message"
```

Verify:

```bash
git log --show-signature -1
```

---

## 9. Sign tag

```bash
git tag -s v1.0.0 -m "ATAMO v1.0.0"
```

---

## 10. Sign release file

```bash
gpg --armor --detach-sign --local-user 331109D8AFF8B090 file
```

Verify:

```bash
gpg --verify file.asc file
```

---

## 11. Publish fingerprint everywhere

05E539A205D133DE44460BD6331109D8AFF8B090

---

## 12. Release directory example

releases/

    atamo-v1.0.0-source.tar.gz
    atamo-v1.0.0-source.tar.gz.asc
    atamo-v1.0.0.sha256
    atamo-v1.0.0.sha256.asc
