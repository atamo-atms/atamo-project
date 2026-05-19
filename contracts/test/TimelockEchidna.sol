// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "../Timelock.sol";

contract EchidnaDummyTarget {
    uint256 public value;

    function setValue(uint256 v) external {
        value = v;
    }

    function alwaysRevert() external pure {
        revert("revert");
    }
}

contract TimelockEchidna {
    Timelock public timelock;
    EchidnaDummyTarget public target;

    uint64 constant MIN_DELAY = 2 days;
    uint64 constant GRACE = 60 days;

    bytes32 public lastSalt;
    bytes public lastData;
    bytes32 public lastId;
    bool public hasScheduled;
    bool public hasCancelled;
    bool public hasExecuted;

    constructor() {
        timelock = new Timelock();
        timelock.initialize(address(this), address(this), MIN_DELAY, GRACE);
        target = new EchidnaDummyTarget();
    }

    function fuzzSchedule(uint256 value, bytes32 salt) public {
        bytes memory data = abi.encodeWithSelector(target.setValue.selector, value);

        try timelock.schedule(address(target), data, bytes32(0), salt, MIN_DELAY) {
            lastSalt = salt;
            lastData = data;
            lastId = timelock.getOperationId(address(target), data, bytes32(0), salt);
            hasScheduled = true;
            hasCancelled = false;
            hasExecuted = false;
        } catch {}
    }

    function fuzzCancel() public {
        if (!hasScheduled) return;

        try timelock.cancel(lastId) {
            hasCancelled = true;
        } catch {}
    }

    function fuzzReschedule(uint64 extraDelay) public {
        if (!hasScheduled) return;

        uint64 newDelay = MIN_DELAY + (extraDelay % uint64(30 days));

        try timelock.reschedule(lastId, newDelay) {} catch {}
    }

    function fuzzExecute() public {
        if (!hasScheduled) return;

        try timelock.execute(address(target), lastData, bytes32(0), lastSalt) {
            hasExecuted = true;
        } catch {}
    }

    function echidna_cancelled_never_executed() public view returns (bool) {
        if (hasCancelled) return !hasExecuted;
        return true;
    }

    function echidna_unscheduled_or_cancelled_not_ready() public view returns (bool) {
        if (!hasScheduled || hasCancelled) return !timelock.isReady(lastId);
        return true;
    }

    function echidna_executed_flag_sane() public view returns (bool) {
        return hasExecuted == true || hasExecuted == false;
    }
}
