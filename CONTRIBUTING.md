# Contributing to ATAMO

Thank you for your interest in contributing.

------------------------------------------------------------------------

## Scope

This repository contains:

- Solidity smart contracts (Timelock, Token, Governance helper)
- Deployment scripts (Hardhat)
- Security and operational documentation

------------------------------------------------------------------------

## Contribution Types

We welcome:

- Bug fixes
- Documentation improvements
- Test coverage additions
- Security review notes (responsible disclosure)

------------------------------------------------------------------------

## Requirements

- Keep changes minimal and auditable
- Avoid unnecessary complexity
- Preserve storage layout compatibility for upgradeable contracts
- For contract changes:
  - Include tests
  - Explain storage implications
  - Document any security considerations
  - Run the relevant upgrade validation command:
    - `npm run validate:token`
    - `npm run validate:timelock`
- Run relevant tests in `tests/`

------------------------------------------------------------------------

## Development Setup

1. Install dependencies

- Node.js (LTS recommended)
- npm

2. Install project dependencies

```bash
npm install
```

3. Compile contracts

```bash
npx hardhat compile
```

4. Run tests

npx hardhat test

------------------------------------------------------------------------

## Pull Requests

Please include:

- A clear description of what changed and why
- Any security impact
- Test results or steps to reproduce behavior
- Storage layout notes (if applicable)

------------------------------------------------------------------------

## Security Issues

If you believe you have found a security vulnerability:

- Do NOT open a public issue
- Do NOT publish exploit details
- Document the issue clearly
- Contact the maintainers privately at `security@atamo-atms.org`

Responsible disclosure protects users.

------------------------------------------------------------------------

## License

By contributing, you agree that your contributions will be licensed under the MIT License of this repository.
