// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/access/Ownable2StepUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";

contract Timelock is Initializable, Ownable2StepUpgradeable, UUPSUpgradeable {
    // =============================================================
    //                           CONSTANTS
    // =============================================================

    // Policy floors (cannot ever go below these)
    uint64 public constant MIN_DELAY_FLOOR = 2 days;     // 172800 seconds
    uint64 public constant GRACE_FLOOR = 60 days;        // 5184000 seconds

    // =============================================================
    //                           STORAGE
    // =============================================================

    // Gas-optimized packed struct (fits well into one storage slot)
    struct Operation {
        uint64 executeAfter;   // earliest execution timestamp
        uint64 executeBefore;  // latest allowed execution timestamp (grace end)
        bool executed;
        bool cancelled;
    }

    // Minimum allowed delay for new schedules / reschedules (seconds)
    uint64 public minDelay;

    // Grace period length after executeAfter during which execution is allowed (seconds)
    uint64 public gracePeriod;

    // Guardian can only cancel (emergency brake)
    address public guardian;

    // operationId => status
    mapping(bytes32 => Operation) public operations;

    // Storage gap for future upgrades
    uint256[47] private __gap;

    // =============================================================
    //                            EVENTS
    // =============================================================

    event OperationScheduled(
        bytes32 indexed id,
        address indexed target,
        uint64 executeAfter,
        uint64 executeBefore,
        bytes32 indexed salt,
        bytes32 predecessor
    );

    event OperationExecuted(bytes32 indexed id, address indexed target);

    event OperationCancelled(bytes32 indexed id, address indexed canceller);

    event OperationRescheduled(
        bytes32 indexed id,
        uint64 newExecuteAfter,
        uint64 newExecuteBefore
    );

    event MinDelayUpdated(uint64 newMinDelay);
    event GracePeriodUpdated(uint64 newGracePeriod);
    event GuardianUpdated(address indexed newGuardian);

    // Optional cross-chain "sync signal" event
    event TimelockSynced(bytes32 indexed id, uint256 indexed chainId);

    // =============================================================
    //                          MODIFIERS
    // =============================================================

    modifier onlyOwnerOrGuardian() {
    if (guardian == address(0)) {
        require(msg.sender == owner(), "Not owner");
    } else {
        require(msg.sender == owner() || msg.sender == guardian, "Not owner/guardian");
    }
    _;
}

    // Only executable when Timelock calls itself (i.e., scheduled & executed through timelock)
    modifier onlyTimelockSelf() {
        require(msg.sender == address(this), "Only Timelock self");
        _;
    }

    // =============================================================
    //                         INITIALIZER
    // =============================================================

    function initialize(
        address safeOwner,
        address guardian_,
        uint64 minDelay_,
        uint64 gracePeriod_
    ) public initializer {
        require(safeOwner != address(0), "Owner zero");

        // Enforce policy floors at deployment too
        require(minDelay_ >= MIN_DELAY_FLOOR, "minDelay below floor");
        require(gracePeriod_ >= GRACE_FLOOR, "grace below floor");

        __Ownable_init(safeOwner);
        __Ownable2Step_init();
        __UUPSUpgradeable_init();

        guardian = guardian_;
        minDelay = minDelay_;
        gracePeriod = gracePeriod_;
    }

    // =============================================================
    //                      UUPS AUTHORIZATION
    // =============================================================

    // Timelock upgrades MUST be scheduled and executed through the timelock itself.
    function _authorizeUpgrade(address) internal override onlyTimelockSelf {}

    // Prevent permanent loss of Safe ownership
    function renounceOwnership() public pure override {
        revert("Renounce disabled");
    }

    // =============================================================
    //                        OPERATION ID
    // =============================================================

    function getOperationId(
        address target,
        bytes calldata data,
        bytes32 predecessor,
        bytes32 salt
    ) public pure returns (bytes32) {
        return keccak256(abi.encode(target, data, predecessor, salt));
    }

    // =============================================================
    //                          SCHEDULE
    // =============================================================

    function schedule(
        address target,
        bytes calldata data,
        bytes32 predecessor,
        bytes32 salt,
        uint64 delay
    ) external onlyOwner returns (bytes32 id) {
        require(delay >= minDelay, "Delay too short");

        id = getOperationId(target, data, predecessor, salt);
        Operation storage op = operations[id];

        // If executeAfter==0, it's not scheduled yet
        require(op.executeAfter == 0, "Already scheduled");

        uint64 eta = uint64(block.timestamp) + delay;

        op.executeAfter = eta;
        op.executeBefore = eta + gracePeriod;

        emit OperationScheduled(id, target, op.executeAfter, op.executeBefore, salt, predecessor);
    }

    // =============================================================
    //                          EXECUTE
    // =============================================================

    function execute(
        address target,
        bytes calldata data,
        bytes32 predecessor,
        bytes32 salt
    ) external payable onlyOwner returns (bytes memory result) {
        bytes32 id = getOperationId(target, data, predecessor, salt);
        return _execute(id, target, data, predecessor);
    }

    function _execute(
        bytes32 id,
        address target,
        bytes calldata data,
        bytes32 predecessor
    ) internal returns (bytes memory result) {
        Operation storage op = operations[id];

        require(op.executeAfter != 0, "Not scheduled");
        require(!op.executed, "Executed");
        require(!op.cancelled, "Cancelled");

        require(block.timestamp >= op.executeAfter, "Too early");
        require(block.timestamp <= op.executeBefore, "Grace expired");

        if (predecessor != bytes32(0)) {
            require(operations[predecessor].executed, "Missing predecessor");
        }

        op.executed = true;

        (bool ok, bytes memory res) = target.call{value: msg.value}(data);
        require(ok, "Call failed");

        emit OperationExecuted(id, target);
        return res;
    }

    // =============================================================
    //                        BATCH EXECUTE
    // =============================================================

    function executeBatch(
        address[] calldata targets,
        bytes[] calldata datas,
        bytes32[] calldata predecessors,
        bytes32[] calldata salts
    ) external payable onlyOwner {
        uint256 n = targets.length;
        require(
            n == datas.length && n == predecessors.length && n == salts.length,
            "Length mismatch"
        );

        for (uint256 i = 0; i < n; i++) {
            bytes32 id = getOperationId(targets[i], datas[i], predecessors[i], salts[i]);
            _execute(id, targets[i], datas[i], predecessors[i]);
        }
    }

    // =============================================================
    //                   RESCHEDULE (ETA MODIFICATION)
    // =============================================================

    // Only delays further (push ETA later). Never allow shortening.
    function reschedule(bytes32 id, uint64 newDelayFromNow) external onlyOwner {
        require(newDelayFromNow >= minDelay, "Delay too short");

        Operation storage op = operations[id];

        require(op.executeAfter != 0, "Not scheduled");
        require(!op.executed && !op.cancelled, "Finalized");

        uint64 newEta = uint64(block.timestamp) + newDelayFromNow;
        require(newEta > op.executeAfter, "Can only delay");

        op.executeAfter = newEta;
        op.executeBefore = newEta + gracePeriod;

        emit OperationRescheduled(id, op.executeAfter, op.executeBefore);
    }

    // =============================================================
    //                       CANCEL (EMERGENCY)
    // =============================================================

    function cancel(bytes32 id) external onlyOwnerOrGuardian {
        Operation storage op = operations[id];

        require(op.executeAfter != 0, "Not scheduled");
        require(!op.executed, "Executed");
        require(!op.cancelled, "Already cancelled");

        op.cancelled = true;
        emit OperationCancelled(id, msg.sender);
    }

    // =============================================================
    //              PARAMETER UPDATES (THROUGH TIMELOCK)
    // =============================================================

    // These must be scheduled and executed through the timelock (self-call).

    function setMinDelay(uint64 newMinDelay) external onlyTimelockSelf {
        require(newMinDelay >= MIN_DELAY_FLOOR, "minDelay below floor");
        minDelay = newMinDelay;
        emit MinDelayUpdated(newMinDelay);
    }

    function setGracePeriod(uint64 newGracePeriod) external onlyTimelockSelf {
        require(newGracePeriod >= GRACE_FLOOR, "grace below floor");
        gracePeriod = newGracePeriod;
        emit GracePeriodUpdated(newGracePeriod);
    }

    function setGuardian(address newGuardian) external onlyTimelockSelf {
        guardian = newGuardian;
        emit GuardianUpdated(newGuardian);
    }

    // =============================================================
    //                 CROSS-CHAIN SYNC (EVENT ONLY)
    // =============================================================

    function emitSync(bytes32 id) external onlyOwner {
        emit TimelockSynced(id, block.chainid);
    }

    // =============================================================
    //                        VIEW HELPERS
    // =============================================================

    function isReady(bytes32 id) external view returns (bool) {
        Operation memory op = operations[id];
        return (
            op.executeAfter != 0 &&
            !op.executed &&
            !op.cancelled &&
            block.timestamp >= op.executeAfter &&
            block.timestamp <= op.executeBefore
        );
    }

    function isDone(bytes32 id) external view returns (bool) {
        return operations[id].executed;
    }
}