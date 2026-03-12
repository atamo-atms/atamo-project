// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

contract DummyTarget {
    uint256 public count;

    function ping() external {
        count += 1;
    }
}
