# Risk Disclosures

This document outlines material risks associated with the ATAMO
protocol.

ATAMO is open-source infrastructure software deployed on a public
blockchain.  
Interaction with smart contracts involves technical and governance
risks.

------------------------------------------------------------------------

## Smart Contract Risk

- Smart contracts may contain vulnerabilities.
- Undiscovered bugs may exist in deployed code.
- Dependencies (e.g., OpenZeppelin libraries) may contain latent
  issues.
- Blockchain-level risks (chain reorgs, consensus issues) are outside
  protocol control.

Users interact at their own risk.

------------------------------------------------------------------------

## Upgradeability Risk

ATAMO uses a UUPS upgradeable proxy architecture.

- Future implementations may introduce new logic.
- Upgrades are governed by multisig + timelock.
- Although delayed, upgrades may alter behavior.
- Upgradeable contract changes are intended to be storage-validated
  before execution.

Upgradeability introduces governance and implementation risk.

------------------------------------------------------------------------

## Governance Risk

Administrative control is held by a 2-of-3 Safe multisig.

- Compromise of two signers would result in full governance control.
- Human operational error remains possible.
- Governance decisions may affect protocol behavior.

The timelock enforces delay but does not eliminate governance risk.

------------------------------------------------------------------------

## Timelock Limitations

The timelock provides a mandatory review window before execution.

However:

- It does not prevent malicious proposals.
- It relies on monitoring and responsible signer behavior.
- It cannot protect against coordinated signer compromise.

------------------------------------------------------------------------

## Operational Risk

- Signer devices may be compromised.
- Multisig coordination failures may delay critical actions.
- Incorrect parameter changes may introduce unintended consequences.

Operational discipline is required to maintain security.

------------------------------------------------------------------------

## No Financial Guarantees

ATAMO does not provide:

- Ownership rights
- Revenue rights
- Dividend rights
- Profit guarantees
- Market guarantees

Token value, liquidity, and adoption are not guaranteed.

------------------------------------------------------------------------

## User Responsibility

Users and integrators should:

- Independently verify contract addresses
- Review verified source code on Etherscan
- Monitor governance events
- Assess risk before interacting

------------------------------------------------------------------------

## Final Notice

Blockchain systems are irreversible.

Transactions cannot be undone.

Interaction with smart contracts should only occur after independent
risk evaluation.
