// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "../../contracts/SecureToken.sol";

contract SecureTokenEchidna {
    SecureToken public token;

    address public constant TIMELOCK = address(0x1000);
    address public constant USER = address(0x2000);

    constructor() {
        token = new SecureToken();
        token.initialize(address(this));
    }

    function mint(uint256 amount) public {
        amount = amount % (250_000_000 ether);
        try token.mintByTimelock(USER, amount) {} catch {}
    }

    function pause() public {
        try token.pause() {} catch {}
    }

    function unpause() public {
        try token.unpause() {} catch {}
    }

    function requestUpgrade(bytes32 commitHash) public {
        try token.requestUpgrade(commitHash) {} catch {}
    }

    function approveUpgradeWrong(
        address implementation,
        string calldata secret,
        uint256 nonce
    ) public {
        try token.approveUpgrade(implementation, secret, nonce) {} catch {}
    }

    function echidna_timelock_is_this_contract() public view returns (bool) {
        return token.timelock() == address(this);
    }

    function echidna_owner_is_this_contract() public view returns (bool) {
        return token.owner() == address(this);
    }

    function echidna_supply_never_exceeds_cap() public view returns (bool) {
        return token.totalSupply() <= token.MAX_SUPPLY() * 10 ** token.decimals();
    }

    function echidna_zero_address_has_no_balance() public view returns (bool) {
        return token.balanceOf(address(0)) == 0;
    }

    function echidna_upgrade_approval_consistent() public view returns (bool) {
        if (token.upgradeApproved()) {
            return token.approvedUpgradeImplementation() != address(0);
        }

        return token.approvedUpgradeImplementation() == address(0);
    }
}
