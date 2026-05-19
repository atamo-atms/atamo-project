// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "../ATMSParticipationVault.sol";
import "./MockERC20.sol";

contract VaultEchidnaProposalSupport {
    MockERC20 public token;
    ATMSParticipationVault public vault;

    uint256 constant MIN_STAKE = 100_000 ether;
    uint256 constant COOLDOWN = 7 days;
    uint256 constant SUPPORT_THRESHOLD = 100_000 ether;
    uint256 constant PROPOSAL_COOLDOWN = 1 days;

    uint256 public proposalId;
    bytes32 public proposalHash;
    bool public registered;
    uint256 public proposalNonce;

    constructor() {
        token = new MockERC20("ATAMO", "ATMS");

        vault = new ATMSParticipationVault(
            address(token),
            address(this),
            MIN_STAKE,
            COOLDOWN,
            SUPPORT_THRESHOLD,
            PROPOSAL_COOLDOWN
        );

        token.mint(address(this), 1_000_000_000 ether);
        token.approve(address(vault), type(uint256).max);

        // Stake immediately. Proposal creation/support may still fail until
        // Echidna advances block.timestamp enough for 30-day maturity.
        try vault.stake(MIN_STAKE) {} catch {}
    }

    function bound(uint256 x, uint256 min, uint256 max) internal pure returns (uint256) {
        if (x < min) return min;
        if (x > max) return max;
        return x;
    }

    function _registerProposal() internal {
        if (registered) return;

        string memory uri = "ipfs://echidna-support-proposal";
        bytes32 metadataHash = keccak256(bytes("echidna-support-metadata"));

        proposalNonce++;

        try vault.createProposal(
            ATMSParticipationVault.ProposalCategory.TOKEN_GOVERNANCE,
            metadataHash,
            uri,
            "Echidna proposal",
            7 days,
            0,
            proposalNonce
        ) returns (uint256 id, bytes32 hash) {
            proposalId = id;
            proposalHash = hash;
            registered = true;
        } catch {}
    }

    function fuzzStake(uint256 amount) public {
        amount = bound(amount, MIN_STAKE, 500_000 ether);

        try vault.stake(amount) {} catch {}
    }

    function fuzzCheckpoint() public {
        try vault.checkpoint(address(this)) {} catch {}
    }

    function fuzzRegisterProposal() public {
        _registerProposal();
    }

    function fuzzSupportOrRefresh() public {
        _registerProposal();

        if (!registered) return;

        try vault.submitOrRefreshProposalSupport(proposalId) {} catch {}
    }

    function fuzzFinalizeProposal() public {
        _registerProposal();

        if (!registered) return;

        try vault.finalizeProposal(proposalId) {} catch {}
    }

    function fuzzExpireProposal() public {
        _registerProposal();

        if (!registered) return;

        try vault.expireProposal(proposalId) {} catch {}
    }

    function fuzzCancelProposal() public {
        _registerProposal();

        if (!registered) return;

        try vault.cancelProposal(proposalId) {} catch {}
    }

    function fuzzLinkExecution(uint256 governanceProposalIdSeed, bytes32 operationId) public {
        _registerProposal();

        if (!registered) return;

        uint256 governanceProposalId = bound(governanceProposalIdSeed, 1, type(uint64).max);

        try vault.linkProposalExecution(
            proposalId,
            governanceProposalId,
            operationId
        ) {} catch {}
    }

    function fuzzMarkExecuted() public {
        _registerProposal();

        if (!registered) return;

        try vault.markProposalExecuted(proposalId) {} catch {}
    }

    function fuzzUnstake(uint256 lotId, uint256 amount) public {
        uint256 count = vault.lotCount(address(this));

        if (count == 0) return;

        lotId = lotId % count;

        (, uint256 remainingAmount,,) = vault.stakeLots(address(this), lotId);

        if (remainingAmount == 0) return;

        amount = bound(amount, 1 ether, remainingAmount);

        uint256[] memory ids = new uint256[](1);
        uint256[] memory amounts = new uint256[](1);

        ids[0] = lotId;
        amounts[0] = amount;

        try vault.requestUnstakeFromLots(ids, amounts) {} catch {}
    }

    function echidna_registered_proposal_exists() public view returns (bool) {
        if (!registered) return true;

        ATMSParticipationVault.GovernanceProposal memory p = vault.proposal(proposalId);

        return p.exists && p.proposalHash == proposalHash;
    }

    function echidna_supporter_count_not_inflated() public view returns (bool) {
        if (!registered) return true;

        ATMSParticipationVault.GovernanceProposal memory p = vault.proposal(proposalId);

        // Single-actor harness: supporter count can only be 0 or 1.
        return p.supporterCount <= 1;
    }

    function echidna_total_support_matches_position() public view returns (bool) {
        if (!registered) return true;

        ATMSParticipationVault.GovernanceProposal memory p = vault.proposal(proposalId);

        (
            uint256 supportWeight,
            uint64 firstSupportedAt,
            uint64 updatedAt,
            bool exists
        ) = vault.supportOf(proposalId, address(this));

        firstSupportedAt;
        updatedAt;

        if (!exists) return p.supportWeight == 0;

        return p.supportWeight == supportWeight;
    }

    function echidna_final_support_not_above_live_support() public view returns (bool) {
        if (!registered) return true;

        ATMSParticipationVault.GovernanceProposal memory p = vault.proposal(proposalId);

        return p.finalSupportWeight <= p.supportWeight;
    }

    function echidna_final_supporters_not_above_live_supporters() public view returns (bool) {
        if (!registered) return true;

        ATMSParticipationVault.GovernanceProposal memory p = vault.proposal(proposalId);

        return p.finalSupporterCount <= p.supporterCount;
    }

    function echidna_proposal_hash_matches_registry() public view returns (bool) {
        if (!registered) return true;

        return vault.proposalIdOfHash(proposalHash) == proposalId;
    }

    function echidna_proposal_status_is_valid() public view returns (bool) {
        if (!registered) return true;

        ATMSParticipationVault.GovernanceProposal memory p = vault.proposal(proposalId);

        return uint256(p.status) <= uint256(ATMSParticipationVault.ProposalStatus.REJECTED);
    }
}