# Code of Conduct

## Purpose

ATAMO is an open-source infrastructure project.

The goal of this repository is to maintain a professional, technically rigorous, and respectful environment for contributors, reviewers, integrators, users, governance participants, and security researchers.

This Code of Conduct applies to all project spaces, including:

- GitHub issues
- Pull requests
- Discussions
- Documentation contributions
- Security disclosures
- Governance and participation discussions
- External communication representing the project

------------------------------------------------------------------------

## Expected Behavior

Participants are expected to:

- Act professionally and respectfully
- Focus on technical merit and verifiable facts
- Provide constructive feedback
- Document reasoning clearly when proposing changes
- Prioritize security, correctness, and reproducibility over speed
- Respect responsible disclosure practices
- Avoid misleading users about contract guarantees, staking, rewards, governance, or execution
- Clearly separate opinions, proposals, and confirmed protocol actions

Discussions should center on:

- Code quality
- Security implications
- Reproducibility
- Technical documentation
- Governance procedures
- Safe multisig procedures
- Timelock scheduling and execution discipline
- Proposal metadata accuracy
- User protection and operational safety

------------------------------------------------------------------------

## Governance and Participation Conduct

ATAMO may include participation systems such as staking, proposal submission, support tracking, proposal finalization, and execution-link tracking.

Participants must understand that:

- Creating or supporting a proposal does not automatically execute protocol changes
- On-chain support is a coordination and registry mechanism
- Sensitive protocol actions may require Safe multisig approval and timelock execution
- Proposal metadata should be accurate, permanent, and not misleading
- Users must not be pressured, manipulated, threatened, or deceived into staking, supporting proposals, signing transactions, or interacting with contracts
- Governance discussion must remain factual, transparent, and technically grounded

Participants must not:

- Misrepresent proposal support as guaranteed execution
- Misrepresent rewards, penalties, staking rights, or withdrawal conditions
- Coordinate spam proposals or abusive support manipulation
- Publish fake metadata, fake execution links, or fake timelock operation identifiers
- Impersonate maintainers, Safe signers, auditors, or official project representatives

------------------------------------------------------------------------

## Unacceptable Behavior

The following behaviors are not permitted:

- Harassment, threats, or discrimination of any kind
- Personal attacks or inflammatory language
- Publishing private or sensitive information
- Encouraging unsafe, illegal, or exploitative behavior
- Publicly disclosing unpatched vulnerabilities without coordination
- Misrepresenting the project, contracts, governance process, or guarantees
- Sharing phishing links, fake contract addresses, fake Safe links, or malicious signing requests
- Asking users for seed phrases, private keys, wallet passwords, remote access, or personal credentials
- Promoting scams, pump-and-dump behavior, fake rewards, fake airdrops, or fraudulent investment claims

------------------------------------------------------------------------

## Security Reporting

If you believe you have identified a security vulnerability:

- Do **not** open a public GitHub issue
- Do **not** publish exploit details
- Do **not** attempt to exploit users or live contracts
- Provide a clear technical report privately to the maintainers
- Include reproduction steps, affected contracts, and risk level if possible
- Allow reasonable time for review and mitigation before public disclosure

Responsible disclosure protects users and preserves ecosystem trust.

Security reports may involve, but are not limited to:

- `SecureToken.sol`
- `Timelock.sol`
- `TokenActionRecorder.sol`
- `ATMSParticipationVault.sol`
- Deployment scripts
- Frontend transaction builders
- Safe transaction procedures
- Documentation that could cause unsafe contract interaction

------------------------------------------------------------------------

## Operational Safety

Maintainers, contributors, and operators should follow strict operational discipline.

Sensitive actions should be documented clearly, including:

- Target contract address
- Function being called
- Encoded calldata
- Salt or nonce used
- Timelock predecessor, if any
- Timelock operation ID, if any
- Safe transaction reference, if any
- Purpose of the action
- Expected result

Participants must not encourage rushed signing or blind approval of transactions.

Safe signers and maintainers should verify transaction details before signing, especially for:

- Minting
- Pausing or unpausing
- Upgrade requests
- Upgrade approvals
- Timelock scheduling
- Timelock execution
- Governance execution-link updates
- Controller-only administrative actions

------------------------------------------------------------------------

## Enforcement

Project maintainers reserve the right to:

- Edit or remove content that violates this Code of Conduct
- Reject contributions that introduce unnecessary risk
- Limit or revoke participation privileges where possible
- Close issues, discussions, or pull requests that create security or user-safety risks
- Report scams, phishing, impersonation, or malicious behavior to relevant platforms

Enforcement decisions are made in the interest of:

- Security
- Project integrity
- Community safety
- User protection
- Accurate technical communication

------------------------------------------------------------------------

## Relationship to Other Policies

This document complements:

- `CONTRIBUTING.md`
- `SECURITY.md`
- `docs/SIGNER-COMPROMISE-PLAYBOOK.md`
- Contract documentation
- Deployment documentation
- Governance and Safe operation procedures

If there is a conflict between informal discussion and official contract behavior, the deployed contract code and verified documentation take priority.

------------------------------------------------------------------------

## Scope Limitation

This repository governs software, documentation, governance coordination, and project communication only.

Nothing in this Code of Conduct constitutes:

- Legal advice
- Financial advice
- Investment guidance
- Tax advice
- A promise of profit
- A promise of liquidity
- A promise that proposals will be executed
- A guarantee that staking rewards will exist or continue

Users are responsible for verifying contract addresses, transaction data, wallet prompts, and official communication channels before interacting with any system.

------------------------------------------------------------------------

## Final Principle

ATAMO is infrastructure software.

Professionalism, transparency, technical accuracy, and security discipline are mandatory.

All participants must prioritize user safety, verifiable facts, responsible disclosure, and careful governance execution over speed, hype, or speculation.