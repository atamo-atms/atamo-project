// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract DummyTarget {
    uint256 public value;
    bool public pinged;

    event ValueSet(uint256 newValue);
    event Pinged();

    function setValue(uint256 _value) external {
        value = _value;
        emit ValueSet(_value);
    }

    function ping() external returns (bool) {
        pinged = true;
        emit Pinged();
        return true;
    }

    function alwaysRevert() external pure {
        revert("Dummy revert");
    }
}
