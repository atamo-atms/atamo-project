# ATAMO Repository Map

This document explains the structure of the ATAMO repository and helps
auditors, integrators, and researchers navigate the project.

------------------------------------------------------------------------

# Repository Overview

The repository is organized into the following primary sections:

contracts/  
Smart contracts implementing the ATAMO protocol.

docs/  
Canonical technical documentation, security documentation, and
operational procedures.

scripts/  
Utility scripts used during deployment, release signing, and
monitoring.

test/  
Automated tests verifying the correctness of protocol components.

releases/  
Signed release artifacts and manifests.

templates/  
Templates used when publishing deployment statements and release
records.

------------------------------------------------------------------------

# Smart Contracts

contracts/SecureToken.sol  
Core ERC-20 token implementation.

contracts/SecureTokenGovernance.sol  
Proposal recording helper used by Safe operators.

contracts/Timelock.sol  
Upgradeable timelock contract enforcing governance delay.

contracts/test/  
Auxiliary testing contracts.

------------------------------------------------------------------------

# Key Documentation

docs/ARCHITECTURE.md  
Protocol architecture and governance structure.

docs/SECURITY_ARCHITECTURE.md  
Security architecture and layered governance protections.

docs/SECURITY_MODEL.md  
Formal description of the protocol security model.

docs/THREAT_MODEL.md  
Threat analysis of governance and operational risks.

docs/PROTOCOL_INVARIANTS.md  
Critical invariants that must always hold.

docs/MONITORING.md  
Monitoring strategies for governance and token events.

docs/DEPLOYMENT.md  
Canonical record of contract deployments.

docs/INDEX.md  
Documentation index.

------------------------------------------------------------------------

# Security Documentation

Security documentation is intentionally separated and layered:

SECURITY_ARCHITECTURE → system design  
SECURITY_MODEL → formal security guarantees  
THREAT_MODEL → adversarial scenarios  
ASSUMPTIONS → external trust assumptions  
RISK_DISCLOSURES → known risks and limitations

------------------------------------------------------------------------

# Diagrams

System architecture diagrams are located in:

docs/architecture_diagram.svg  
docs/upgrade_flow_diagram.svg  
docs/authority_boundaries_diagram.svg

These diagrams visually describe governance flow and authority
boundaries.

------------------------------------------------------------------------

# Releases

Release artifacts are signed using the ATAMO release key.

See:

CHANGELOG.md  
docs/RELEASE_SIGNING.md  
docs/REPRODUCIBLE_BUILD.md

------------------------------------------------------------------------

# Verification Entry Points

Reviewers can start verification from:

README.md  
docs/DEPLOYMENT.md  
docs/TRUST_VERIFICATION_CHECKLIST.md