// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "../../contracts/ATMSParticipationVault.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockATMS is ERC20 {
    constructor() ERC20("Mock ATMS", "MATMS") {}

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

contract VaultEchidna {
    MockATMS public token;
    ATMSParticipationVault public vault;

    constructor() {
        token = new MockATMS();

        vault = new ATMSParticipationVault(
            address(token),
            address(this),
            100 ether,
            1 days,
            1 ether,
            1 days
        );
    }

    function stake(uint256 amount) public {
        amount = (amount % 1000 ether) + 100 ether;

        token.mint(address(this), amount);
        token.approve(address(vault), amount);

        try vault.stake(amount) {} catch {}
    }

    function echidna_token_is_correct() public view returns (bool) {
        return address(vault.token()) == address(token);
    }

    function echidna_controller_is_this_contract() public view returns (bool) {
        return vault.controller() == address(this);
    }

    function echidna_minimum_stake_is_100() public view returns (bool) {
        return vault.minimumStake() == 100 ether;
    }

    function echidna_total_active_staked_lte_vault_balance() public view returns (bool) {
        return vault.totalActiveStaked() <= token.balanceOf(address(vault));
    }
}
