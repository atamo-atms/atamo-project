# Monitoring Guide

This document describes how operators and external observers can monitor ATAMO governance activity.

## Key Contracts

- Safe Multisig: `0xe3b72bdb899364ce86949746D31CCba5f384b949`
- Timelock Proxy: `0x3a4Df2897ae83C71Cc9720404891Ff55B6Df786e`
- Token Proxy: `0x2e37FaCBA45c3Dc73073899c817d0C55Ee6c7b82`

## Critical Events to Monitor

### Timelock

The following events indicate governance activity:

- `OperationScheduled`
- `OperationExecuted`
- `OperationCancelled`

These events represent:

- new governance proposals
- completed governance actions
- cancelled operations

### Token

Important events:

- `Transfer` from `0x0000000000000000000000000000000000000000` (mint)
- `Paused`
- `Unpaused`
- `Upgraded`

## Monitoring Tools

Recommended tools:

- Etherscan event tracking
- OpenZeppelin Defender
- Custom event indexers
- SIEM alerting pipelines

## Recommended Alerts

Operators should configure alerts for:

- new timelock operations
- token upgrades
- token mint events
- pause/unpause events

Immediate investigation is recommended if unexpected governance activity appears.

## Upgrade monitoring note

Because ATAMO upgrades are delayed through the Timelock, observers have a review window before execution.

For upgrade-related releases, operators should also verify that the relevant storage checks were performed:

- `npm run validate:token`
- `npm run validate:timelock`

## Transparency Principle

All governance activity is publicly visible on Ethereum before execution due to the enforced timelock delay.
