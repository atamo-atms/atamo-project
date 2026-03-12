# Why Timelocks Matter

Most smart contract failures are not technical failures.

They are governance failures.

---

## The Traditional Admin-Key Model

A common structure in many tokens:

Owner Wallet → Contract

This creates a critical risk:

**One compromised key = total control.**

An attacker who gains the admin key can:

- mint unlimited tokens
- replace the contract
- freeze transfers
- drain value

And they can do it instantly.

Users discover the attack only after it is irreversible.

---

## The Timelock Solution

ATAMO replaces instant authority with delayed authority.

Multisig → Timelock → Token

The timelock forces every privileged action into four steps:

1. Proposal  
2. Public scheduling  
3. Waiting period  
4. Execution  

---

## What the Delay Achieves

The delay is not merely technical.

It is a **human safety mechanism**.

It provides:

- time for users to see changes
- time for auditors to analyze
- time for signers to cancel malicious actions
- time for the community to react

Without delay, transparency is meaningless.

With delay, the blockchain becomes an early-warning system.

---

## Realistic Threat Model

The timelock protects against:

- a hacked signer
- a malicious insider
- rushed decisions
- upgrade bugs
- social engineering

It does not assume perfect humans.  
It assumes humans eventually make mistakes.

The delay is the buffer between mistake and catastrophe.

---

## Why No Guardian

Some projects include a “guardian” emergency key.

ATAMO intentionally disables it.

Reason:

An emergency key becomes a permanent point of trust.

Instead, ATAMO relies on:

- multisig consensus
- cancellation ability
- public visibility

---

## What the Blockchain Enforces

The timelock is not a policy.

It is not a promise.

It is an **unskippable rule in code.**

Even the deployer cannot bypass it.
