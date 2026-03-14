# SECURITY_AUDIT_CHECKS.md

# Quick Security Checks for Crypto Repositories

These checks help ensure no sensitive material was accidentally
committed.

------------------------------------------------------------------------

## 1. Search for private keys

Run from repository root:

git ls-files \| grep -Ei
'(.env\|.key$|\.pem$\|.p12$|\.pfx$\|id_rsa\|id_ed25519\|mnemonic\|seed\|secret\|private)'

Expected result:

No output.

------------------------------------------------------------------------

## 2. Scan repository for secret patterns

grep -RIn --exclude-dir=.git --exclude-dir=node_modules\
-E '(BEGIN (RSA\|EC\|OPENSSH\|PGP) PRIVATE KEY\|mnemonic\|seed
phrase\|PRIVATE_KEY\|API_KEY\|SECRET_KEY\|ACCESS_TOKEN)' .

Expected result:

No private keys or secrets detected.

------------------------------------------------------------------------

## 3. Check for accidentally committed environment files

git ls-files \| grep ".env"

Expected result:

No secrets in tracked environment files.

------------------------------------------------------------------------

## 4. Verify release integrity

cd releases/vX.Y.Z

gpg --verify manifest-YYYY-MM-DD.txt.asc manifest-YYYY-MM-DD.txt
sha256sum -c manifest-YYYY-MM-DD.txt

Expected result:

All artifacts report OK.
