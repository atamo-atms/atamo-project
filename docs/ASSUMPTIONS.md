# ATAMO Security Assumptions

This document lists the external assumptions required for the ATAMO
protocol security guarantees to hold.

These assumptions define the conditions under which the protocol's
design and smart contracts operate securely.

------------------------------------------------------------------------

# Multisig Signer Integrity

The ATAMO governance system assumes that fewer than two Safe signers
are compromised simultaneously.

The Safe multisig uses a **2-of-3 threshold**.

If two signers become compromised or collude maliciously, they may
control governance actions.

------------------------------------------------------------------------

# Timelock Monitoring

The protocol assumes that governance activity is monitored by:

• Safe signers  
• external observers  
• automated monitoring systems  

The timelock delay provides time for suspicious governance actions
to be detected before execution.

------------------------------------------------------------------------

# Smart Contract Correctness

Security guarantees assume that:

• deployed smart contracts are free of critical vulnerabilities  
• contract bytecode matches the verified source code  
• upgrades follow validated storage layout rules  

Independent audits and reproducible builds help verify this.

------------------------------------------------------------------------

# Ethereum Network Security

ATAMO relies on the security of the Ethereum network.

Assumptions include:

• Ethereum consensus remains secure  
• transaction ordering cannot be manipulated outside normal
  blockchain conditions  
• the network continues to process transactions normally

------------------------------------------------------------------------

# Key Management

The protocol assumes Safe signers follow proper key management
practices, including:

• secure hardware wallets  
• secure key storage  
• protection against phishing and malware

Signer operational procedures are described in:

docs/RUNBOOK.md

------------------------------------------------------------------------

# Upgrade Governance Process

The protocol assumes upgrades follow the defined governance pipeline:

multisig approval  
→ timelock scheduling  
→ delay  
→ execution

Unauthorized upgrades are prevented by timelock ownership of the token.

------------------------------------------------------------------------

# Monitoring Infrastructure

Operational safety assumes that governance activity is monitored using:

• blockchain explorers  
• event monitoring systems  
• custom monitoring scripts

Monitoring guidance is documented in:

docs/MONITORING.md

------------------------------------------------------------------------

# Summary

The ATAMO protocol enforces strong onchain protections, but its
security model ultimately depends on:

• multisig signer integrity  
• active governance monitoring  
• secure Ethereum network operation  
• proper operational practices