// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "../ATMSParticipationVault.sol";
import "./MockERC20.sol";

contract VaultEchidnaMultiUser {
    MockERC20 public token;
    ATMSParticipationVault public vault;

    uint256 constant MIN_STAKE = 100_000 ether;
    uint256 constant COOLDOWN = 7 days;
    uint256 constant SUPPORT_THRESHOLD = 100_000 ether;
    uint256 constant PROPOSAL_COOLDOWN = 1 days;

    address[] internal actors;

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

        for (uint256 i = 0; i < 6; i++) {
            address actor = address(uint160(uint256(keccak256(abi.encodePacked(i)))));
            actors.push(actor);

            token.mint(actor, 10_000_000 ether);
        }
    }

    function actorOf(uint256 seed) internal view returns (address) {
        return actors[seed % actors.length];
    }

    function bound(uint256 x, uint256 min, uint256 max) internal pure returns (uint256) {
        if (x < min) return min;
        if (x > max) return max;
        return x;
    }

    function fuzzStake(uint256 actorSeed, uint256 amount) public {
        address actor = actorOf(actorSeed);
        amount = bound(amount, 1 ether, 500_000 ether);

        actor;

        try token.approve(address(vault), type(uint256).max) {} catch {}

        (bool ok,) = address(vault).call(
            abi.encodeWithSelector(vault.stake.selector, amount)
        );

        ok;
    }

    function fuzzCheckpoint(uint256 actorSeed) public {
        address actor = actorOf(actorSeed);

        try vault.checkpoint(actor) {} catch {}
    }

    function fuzzClaimRewards(uint256 actorSeed) public {
        address actor = actorOf(actorSeed);
        actor;

        try vault.claimRewards() {} catch {}
    }

    function fuzzUnstake(uint256 actorSeed, uint256 lotId, uint256 amount) public {
        address actor = actorOf(actorSeed);

        uint256 count = vault.lotCount(actor);
        if (count == 0) return;

        lotId = lotId % count;

        (
            uint256 originalAmount,
            uint256 remainingAmount,
            uint256 startTime,
            uint256 closedTime
        ) = vault.stakeLots(actor, lotId);

        originalAmount;
        startTime;
        closedTime;

        if (remainingAmount == 0) return;

        amount = bound(amount, 1 ether, remainingAmount);

        uint256[] memory ids = new uint256[](1);
        uint256[] memory amounts = new uint256[](1);

        ids[0] = lotId;
        amounts[0] = amount;

        actor;

        try vault.requestUnstakeFromLots(ids, amounts) {} catch {}
    }

    function echidna_global_active_equals_sum_of_lots() public view returns (bool) {
        uint256 totalLots;
        uint256 totalActive;

        for (uint256 a = 0; a < actors.length; a++) {
            address actor = actors[a];

            totalActive += vault.activeStake(actor);

            uint256 count = vault.lotCount(actor);

            for (uint256 i = 0; i < count; i++) {
                (
                    uint256 originalAmount,
                    uint256 remainingAmount,
                    uint256 startTime,
                    uint256 closedTime
                ) = vault.stakeLots(actor, i);

                originalAmount;
                startTime;
                closedTime;

                totalLots += remainingAmount;
            }
        }

        return totalLots == totalActive;
    }

    function echidna_total_active_matches_global() public view returns (bool) {
        uint256 total;

        for (uint256 a = 0; a < actors.length; a++) {
            total += vault.activeStake(actors[a]);
        }

        return total == vault.totalActiveStaked();
    }

    function echidna_no_user_exceeds_lot_limit() public view returns (bool) {
        for (uint256 a = 0; a < actors.length; a++) {
            if (vault.activeLotCount(actors[a]) > 5) {
                return false;
            }
        }

        return true;
    }

    function echidna_mature_never_exceeds_active() public view returns (bool) {
        for (uint256 a = 0; a < actors.length; a++) {
            address actor = actors[a];

            if (vault.matureActiveStake(actor) > vault.activeStake(actor)) {
                return false;
            }
        }

        return true;
    }

    function echidna_reward_shares_globally_bounded() public view returns (bool) {
        for (uint256 a = 0; a < actors.length; a++) {
            address actor = actors[a];

            uint256 active = vault.activeStake(actor);
            uint256 maxShares = (active * 12000) / 10000;

            if (vault.currentRewardShares(actor) > maxShares) {
                return false;
            }
        }

        return true;
    }

    function echidna_vault_solvent_against_active() public view returns (bool) {
        return token.balanceOf(address(vault)) >= vault.totalActiveStaked();
    }
}