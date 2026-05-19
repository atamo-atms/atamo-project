// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "../../contracts/Timelock.sol";

contract DummyTarget {
    uint256 public counter;

    function ping() external {
        counter++;
    }

    receive() external payable {}
}

contract TimelockEchidna {
    Timelock public timelock;
    DummyTarget public target;

    address public guardian = address(0xBEEF);

    bytes32 public lastId;
    bytes32 public lastSalt;
    bytes public lastData;

    constructor() {
        timelock = new Timelock();

        timelock.initialize(
            address(this),
            guardian,
            2 days,
            60 days
        );

        target = new DummyTarget();
    }

    function fuzzOwnerCall(bytes calldata data) public {
        (bool ok, ) = address(timelock).call(data);
        ok;
    }

    function schedulePing(bytes32 salt, uint64 delay) public {
        if (delay < timelock.minDelay()) {
            delay = timelock.minDelay();
        }

        bytes memory data = abi.encodeWithSignature("ping()");

        try timelock.schedule(
            address(target),
            data,
            bytes32(0),
            salt,
            delay
        ) returns (bytes32 id) {
            lastId = id;
            lastSalt = salt;
            lastData = data;
        } catch {}
    }

    function executeLast() public {
        if (lastId == bytes32(0)) return;

        try timelock.execute(
            address(target),
            lastData,
            bytes32(0),
            lastSalt
        ) {} catch {}
    }

    function cancelLast() public {
        if (lastId == bytes32(0)) return;

        try timelock.cancel(lastId) {} catch {}
    }

    function rescheduleLast(uint64 newDelayFromNow) public {
        if (lastId == bytes32(0)) return;

        if (newDelayFromNow < timelock.minDelay()) {
            newDelayFromNow = timelock.minDelay();
        }

        try timelock.reschedule(lastId, newDelayFromNow) {} catch {}
    }

    function echidna_owner_is_safe_harness() public view returns (bool) {
        return timelock.owner() == address(this);
    }

    function echidna_min_delay_never_below_floor() public view returns (bool) {
        return timelock.minDelay() >= timelock.MIN_DELAY_FLOOR();
    }

    function echidna_grace_never_below_floor() public view returns (bool) {
        return timelock.gracePeriod() >= timelock.GRACE_FLOOR();
    }

    function echidna_last_operation_timestamps_consistent() public view returns (bool) {
        if (lastId == bytes32(0)) return true;

        (
            uint64 executeAfter,
            uint64 executeBefore,
            bool executed,
            bool cancelled
        ) = timelock.operations(lastId);

        executed;
        cancelled;

        if (executeAfter == 0) return true;

        return executeBefore >= executeAfter;
    }

    function echidna_done_matches_operation_executed() public view returns (bool) {
        if (lastId == bytes32(0)) return true;

        (,, bool executed,) = timelock.operations(lastId);

        return timelock.isDone(lastId) == executed;
    }

    function echidna_cancelled_operation_not_done() public view returns (bool) {
        if (lastId == bytes32(0)) return true;

        (,, bool executed, bool cancelled) = timelock.operations(lastId);

        if (cancelled) {
            return !executed;
        }

        return true;
    }
}
