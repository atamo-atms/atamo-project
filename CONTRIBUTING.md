# Contributing to ATAMO

Thank you for your interest in contributing to ATAMO.

ATAMO is infrastructure software focused on security, auditability, deterministic governance coordination, and controlled execution through timelock and Safe-based operational procedures.

------------------------------------------------------------------------

## Scope

This repository contains:

- Solidity smart contracts
- Upgradeable token infrastructure
- Timelock governance infrastructure
- Governance and participation registry contracts
- Proposal/action recording helpers
- Hardhat deployment and validation scripts
- Security and operational documentation
- Frontend interaction logic
- Governance coordination tooling

Core contracts currently include:

- `SecureToken.sol`
- `Timelock.sol`
- `TokenActionRecorder.sol`
- `ATMSParticipationVault.sol`

------------------------------------------------------------------------

## Contribution Types

We welcome:

- Bug fixes
- Documentation improvements
- Test coverage additions
- Gas optimizations that preserve readability and safety
- Security review notes (responsible disclosure)
- Frontend safety improvements
- Governance workflow improvements
- Deployment tooling improvements
- Monitoring and operational tooling

------------------------------------------------------------------------

## Security-First Development Principles

Contributors must prioritize:

- Auditability
- Deterministic behavior
- Minimal trusted assumptions
- Explicit failure handling
- Upgrade safety
- Timelock safety
- Safe multisig operational safety
- Storage compatibility
- User protection

Avoid:

- Unnecessary complexity
- Hidden behavior
- Ambiguous execution flows
- Unsafe inline assembly unless clearly justified
- Silent state mutations
- Dangerous external call patterns
- Breaking upgradeable storage layout compatibility

------------------------------------------------------------------------

## Upgradeable Contract Rules

Several contracts in this repository use upgradeable proxy patterns.

Contributors MUST:

- Preserve storage layout compatibility
- Preserve storage gaps
- Avoid storage slot collisions
- Document all new storage variables
- Explain upgrade implications clearly
- Validate upgrades before proposing changes

For upgradeable contracts:

- Never reorder storage variables
- Never remove storage variables
- Never modify inherited storage ordering carelessly
- Maintain `__gap` sizing appropriately

Required validation commands:

```bash
npm run validate:token
npm run validate:timelock
```

------------------------------------------------------------------------

## Governance and Timelock Rules

ATAMO uses delayed execution and governance coordination patterns.

Contributors must understand:

- Proposal support does not equal execution
- Sensitive actions are intended to pass through Safe + Timelock workflows
- Operation IDs depend on deterministic calldata, predecessor, and salt values
- Salt reuse can create operational risk
- Timelock scheduling assumptions must remain stable

Changes affecting:

- calldata generation
- operation hashing
- scheduling
- execution ordering
- proposal hashing
- governance linking
- upgrade authorization
- pause/unpause controls

must include detailed reasoning and test coverage.

------------------------------------------------------------------------

## Contribution Requirements

Keep changes:

- Minimal
- Focused
- Reviewable
- Reproducible
- Well documented

For smart contract changes:

- Include tests
- Explain storage implications
- Explain security implications
- Explain governance implications if applicable
- Explain upgrade implications if applicable
- Explain any calldata or hashing changes
- Explain any operational workflow impact

Run relevant tests before submitting:

```bash
npx hardhat compile
npx hardhat test
```

If applicable, also run:

```bash
npx hardhat coverage
```

------------------------------------------------------------------------

## Testing Expectations

Contributors are encouraged to include:

- Unit tests
- Integration tests
- Edge-case tests
- Failure-path tests
- Timelock execution tests
- Upgrade tests
- Permission tests
- Fuzz tests
- Invariant tests where appropriate

Important areas include:

- staking flows
- reward accounting
- penalty accounting
- proposal lifecycle
- timelock execution
- Safe interaction assumptions
- upgrade authorization
- storage preservation
- operation ID determinism

------------------------------------------------------------------------

## Development Setup

### 1. Install prerequisites

Recommended:

- Node.js LTS
- npm

### 2. Install dependencies

```bash
npm install
```

### 3. Compile contracts

```bash
npx hardhat compile
```

### 4. Run tests

```bash
npx hardhat test
```

### 5. Optional coverage

```bash
npx hardhat coverage
```

------------------------------------------------------------------------

## Pull Requests

Please include:

- Clear description of changes
- Why the change is necessary
- Security impact
- Governance impact if applicable
- Storage layout notes if applicable
- Upgrade considerations if applicable
- Test results
- Reproduction steps if relevant
- Any operational considerations for Safe signers or maintainers

Large architectural changes should be split into smaller reviewable commits where possible.

------------------------------------------------------------------------

## Commit and Review Expectations

Contributors should aim for:

- Small commits
- Deterministic behavior
- Explicit naming
- Readable code
- Consistent formatting
- Clear comments where security-sensitive logic exists

Security-sensitive logic should favor clarity over micro-optimization.

------------------------------------------------------------------------

## Frontend and Interaction Safety

Frontend-related contributions must avoid:

- Blind transaction signing flows
- Hidden approvals
- Misleading governance language
- Unsafe default parameters
- Auto-generated salts without uniqueness guarantees
- Ambiguous transaction previews

Frontend transaction builders should clearly expose:

- Target contract
- Function name
- Encoded calldata
- Timelock delay
- Operation ID
- Salt
- Predecessor
- Expected effects

------------------------------------------------------------------------

## Security Issues

If you believe you have found a security vulnerability:

- Do NOT open a public issue
- Do NOT publish exploit details
- Do NOT test exploits on live deployments without authorization
- Document the issue clearly
- Include reproduction steps where possible
- Contact the maintainers privately at:

`security@atamo-atms.org`

Responsible disclosure protects users and ecosystem integrity.

------------------------------------------------------------------------

## Enforcement

Maintainers may reject contributions that:

- Introduce unnecessary risk
- Reduce auditability
- Complicate upgrade safety
- Weaken governance guarantees
- Introduce unsafe operational assumptions
- Harm user security
- Bypass timelock or Safe protections improperly

Security and correctness take priority over speed and feature expansion.

------------------------------------------------------------------------

## License

By contributing, you agree that your contributions will be licensed under the MIT License of this repository.
