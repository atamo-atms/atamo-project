// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "../ATMSParticipationVault.sol";
import "./MockERC20.sol";

contract VaultEchidna {
    MockERC20 public token;
    ATMSParticipationVault public vault;

    uint256 constant MIN_STAKE = 100_000 ether;
    uint256 constant COOLDOWN = 7 days;
    uint256 constant SUPPORT_THRESHOLD = 100_000 ether;
    uint256 constant PROPOSAL_COOLDOWN = 1 days;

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

        token.mint(address(this), 10_000_000 ether);
        token.approve(address(vault), type(uint256).max);
    }

    // =====================================================
    // FUZZ ENTRYPOINTS
    // =====================================================

    function fuzzStake(uint256 amount) public {
        amount = bound(amount, 1 ether, 500_000 ether);

        try vault.stake(amount) {} catch {}
    }

    function fuzzUnstake(uint256 lotId, uint256 amount) public {
        uint256 count = vault.lotCount(address(this));

        if (count == 0) return;

        lotId = lotId % count;

        (
            uint256 originalAmount,
            uint256 remainingAmount,
            uint256 startTime,
            uint256 closedTime
        ) = vault.stakeLots(address(this), lotId);

        originalAmount;
        startTime;
        closedTime;

        if (remainingAmount == 0) return;

        amount = bound(amount, 1 ether, remainingAmount);

        uint256[] memory ids = new uint256[](1);
        uint256[] memory amounts = new uint256[](1);

        ids[0] = lotId;
        amounts[0] = amount;

        try vault.requestUnstakeFromLots(ids, amounts) {} catch {}
    }

    function fuzzWithdraw(uint256 requestId) public {
        uint256 count = vault.pendingRequestCount(address(this));

        if (count == 0) return;

        requestId = requestId % count;

        uint256[] memory ids = new uint256[](1);
        ids[0] = requestId;

        try vault.withdraw(ids) {} catch {}
    }

    function fuzzCheckpoint() public {
        try vault.checkpoint(address(this)) {} catch {}
    }

    function fuzzClaimRewards() public {
        try vault.claimRewards() {} catch {}
    }

    // =====================================================
    // INVARIANTS
    // =====================================================

    function echidna_active_equals_sum_of_lots()
        public
        view
        returns (bool)
    {
        uint256 active = vault.activeStake(address(this));

        uint256 total;
        uint256 count = vault.lotCount(address(this));

        for (uint256 i = 0; i < count; i++) {
            (
                uint256 originalAmount,
                uint256 remainingAmount,
                uint256 startTime,
                uint256 closedTime
            ) = vault.stakeLots(address(this), i);

            originalAmount;
            startTime;
            closedTime;

            total += remainingAmount;
        }

        return active == total;
    }

    function echidna_mature_not_above_active()
        public
        view
        returns (bool)
    {
        return vault.matureActiveStake(address(this)) <= vault.activeStake(address(this));
    }

    function echidna_reward_shares_bounded()
        public
        view
        returns (bool)
    {
        uint256 active = vault.activeStake(address(this));

        uint256 maxShares = (active * 12000) / 10000;

        return vault.currentRewardShares(address(this)) <= maxShares;
    }

    function echidna_active_lot_limit()
        public
        view
        returns (bool)
    {
        return vault.activeLotCount(address(this)) <= 5;
    }

    function echidna_vault_balance_covers_active()
        public
        view
        returns (bool)
    {
        return token.balanceOf(address(vault)) >= vault.totalActiveStaked();
    }

    function echidna_total_active_matches_user_active()
        public
        view
        returns (bool)
    {
        return vault.totalActiveStaked() == vault.activeStake(address(this));
    }

    function echidna_pending_balance_not_above_total_pending()
        public
        view
        returns (bool)
    {
        return vault.pendingWithdrawalBalance(address(this)) <= vault.totalPendingWithdrawal();
    }

    function echidna_reward_pool_covers_claimable_preview()
        public
        view
        returns (bool)
    {
        return vault.previewClaimableRewards(address(this)) <= vault.rewardPoolBalance();
    }

    // =====================================================
    // HELPER
    // =====================================================

    function bound(
        uint256 x,
        uint256 min,
        uint256 max
    ) internal pure returns (uint256) {
        if (x < min) return min;
        if (x > max) return max;
        return x;
    }
}