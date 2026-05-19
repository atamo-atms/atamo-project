// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "../ATMSParticipationVault.sol";
import "./MockERC20.sol";

contract VaultEchidnaRewardPool {
    MockERC20 public token;
    ATMSParticipationVault public vault;

    uint256 constant MIN_STAKE = 100_000 ether;
    uint256 constant COOLDOWN = 7 days;
    uint256 constant SUPPORT_THRESHOLD = 100_000 ether;
    uint256 constant PROPOSAL_COOLDOWN = 1 days;

    uint256 public totalClaimedTracked;
    uint256 public maxObservedRewardPoolPlusClaimed;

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
    }

    function bound(uint256 x, uint256 min, uint256 max) internal pure returns (uint256) {
        if (x < min) return min;
        if (x > max) return max;
        return x;
    }

    function fuzzStake(uint256 amount) public {
        amount = bound(amount, 1 ether, 500_000 ether);

        try vault.stake(amount) {} catch {}

        _recordRewardConservationHighWater();
    }

    function fuzzEarlyExit(uint256 lotId, uint256 amount) public {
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

        _recordRewardConservationHighWater();
    }

    function fuzzWithdraw(uint256 requestId) public {
        uint256 count = vault.pendingRequestCount(address(this));

        if (count == 0) return;

        requestId = requestId % count;

        uint256[] memory ids = new uint256[](1);
        ids[0] = requestId;

        try vault.withdraw(ids) {} catch {}

        _recordRewardConservationHighWater();
    }

    function fuzzCheckpoint() public {
        try vault.checkpoint(address(this)) {} catch {}

        _recordRewardConservationHighWater();
    }

    function fuzzClaimRewards() public {
        uint256 beforeBal = token.balanceOf(address(this));

        try vault.claimRewards() {
            uint256 afterBal = token.balanceOf(address(this));

            if (afterBal > beforeBal) {
                totalClaimedTracked += afterBal - beforeBal;
            }
        } catch {}

        _recordRewardConservationHighWater();
    }

    function _recordRewardConservationHighWater() internal {
        uint256 current = vault.rewardPoolBalance() + totalClaimedTracked;

        if (current > maxObservedRewardPoolPlusClaimed) {
            maxObservedRewardPoolPlusClaimed = current;
        }
    }

    function echidna_claimed_never_exceeds_pool_highwater() public view returns (bool) {
        return totalClaimedTracked <= maxObservedRewardPoolPlusClaimed;
    }

    function echidna_reward_pool_backed_by_vault_balance() public view returns (bool) {
        return token.balanceOf(address(vault)) >= vault.rewardPoolBalance();
    }

    function echidna_active_stake_backed_by_vault_balance() public view returns (bool) {
        return token.balanceOf(address(vault)) >= vault.totalActiveStaked();
    }

    function echidna_claimable_not_above_pool() public view returns (bool) {
        return vault.previewClaimableRewards(address(this)) <= vault.rewardPoolBalance();
    }
}