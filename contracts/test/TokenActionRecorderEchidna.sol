// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "../../contracts/Timelock.sol";
import "../../contracts/TokenActionRecorder.sol";

contract TokenActionRecorderEchidna {
    Timelock public timelock;
    TokenActionRecorder public recorder;

    address public tokenProxy = address(0xCAFE);
    address public mintRecipient = address(0xBEEF);
    address public implementation = address(0x1234);

    constructor() {
        timelock = new Timelock();

        timelock.initialize(
            address(this),
            address(0xB0B),
            2 days,
            60 days
        );

        recorder = new TokenActionRecorder(
            address(timelock),
            address(this)
        );
    }

    function proposeMint(
        uint256 amount,
        bytes32 predecessor,
        bytes32 salt,
        uint64 delay
    ) public {
        if (salt == bytes32(0)) {
            salt = keccak256(abi.encode(amount, predecessor, delay, block.timestamp));
        }

        if (delay < timelock.minDelay()) {
            delay = timelock.minDelay();
        }

        try recorder.proposeMint(
            tokenProxy,
            mintRecipient,
            amount,
            predecessor,
            salt,
            delay
        ) {} catch {}
    }

    function proposePause(bytes32 predecessor, bytes32 salt, uint64 delay) public {
        if (salt == bytes32(0)) {
            salt = keccak256(abi.encode(predecessor, delay, block.timestamp, uint256(1)));
        }

        if (delay < timelock.minDelay()) {
            delay = timelock.minDelay();
        }

        try recorder.proposePause(
            tokenProxy,
            predecessor,
            salt,
            delay
        ) {} catch {}
    }

    function proposeUnpause(bytes32 predecessor, bytes32 salt, uint64 delay) public {
        if (salt == bytes32(0)) {
            salt = keccak256(abi.encode(predecessor, delay, block.timestamp, uint256(2)));
        }

        if (delay < timelock.minDelay()) {
            delay = timelock.minDelay();
        }

        try recorder.proposeUnpause(
            tokenProxy,
            predecessor,
            salt,
            delay
        ) {} catch {}
    }

    function proposeRequestUpgrade(
        bytes32 commitHash,
        bytes32 predecessor,
        bytes32 salt,
        uint64 delay
    ) public {
        if (commitHash == bytes32(0)) {
            commitHash = keccak256(abi.encode(salt, delay, uint256(3)));
        }

        if (salt == bytes32(0)) {
            salt = keccak256(abi.encode(commitHash, predecessor, delay, block.timestamp));
        }

        if (delay < timelock.minDelay()) {
            delay = timelock.minDelay();
        }

        try recorder.proposeRequestUpgrade(
            tokenProxy,
            commitHash,
            predecessor,
            salt,
            delay
        ) {} catch {}
    }

    function proposeApproveUpgrade(
        string calldata secret,
        uint256 nonce,
        bytes32 predecessor,
        bytes32 salt,
        uint64 delay
    ) public {
        if (salt == bytes32(0)) {
            salt = keccak256(abi.encode(secret, nonce, predecessor, delay, block.timestamp));
        }

        if (delay < timelock.minDelay()) {
            delay = timelock.minDelay();
        }

        try recorder.proposeApproveUpgrade(
            tokenProxy,
            implementation,
            secret,
            nonce,
            predecessor,
            salt,
            delay
        ) {} catch {}
    }

    function echidna_timelock_address_constant() public view returns (bool) {
        return address(recorder.timelock()) == address(timelock);
    }

    function echidna_safe_address_constant() public view returns (bool) {
        return recorder.safe() == address(this);
    }

    function echidna_proposal_count_reasonable() public view returns (bool) {
        return recorder.proposalCount() <= 250000;
    }

    function echidna_created_proposals_have_valid_timelock_args() public view returns (bool) {
        uint256 count = recorder.proposalCount();

        if (count == 0) {
            return true;
        }

        uint256 id = count;

        (
            address target,
            bytes memory data,
            bytes32 predecessor,
            bytes32 salt,
            uint64 delay
        ) = recorder.getTimelockArgs(id);

        predecessor;

        return (
            target != address(0) &&
            data.length > 0 &&
            salt != bytes32(0) &&
            delay >= timelock.minDelay()
        );
    }

    function echidna_last_operation_id_matches_timelock() public view returns (bool) {
        uint256 count = recorder.proposalCount();

        if (count == 0) {
            return true;
        }

        uint256 id = count;

        (
            address target,
            bytes memory data,
            bytes32 predecessor,
            bytes32 salt,

        ) = recorder.getTimelockArgs(id);

        bytes32 recorderId = recorder.getOperationId(id);
        bytes32 directId = timelock.getOperationId(target, data, predecessor, salt);

        return recorderId == directId;
    }
}
