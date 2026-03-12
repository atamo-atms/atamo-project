// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "./Timelock.sol";

contract SecureTokenGovernance {
    Timelock public immutable timelock;
    address public immutable safe;

    enum ProposalType {
        MINT_BY_TIMELOCK,
        PAUSE,
        UNPAUSE,
        REQUEST_UPGRADE,
        APPROVE_UPGRADE
    }

    struct Proposal {
        ProposalType proposalType;
        address target;        // token proxy
        bytes data;            // calldata Timelock will execute on target
        bytes32 predecessor;   // dependency operation id (or 0)
        bytes32 salt;          // uniqueness
        uint64 delay;          // requested delay (>= timelock.minDelay())
        bool created;
    }

    uint256 public proposalCount;
    mapping(uint256 => Proposal) public proposals;

    event ProposalCreated(
        uint256 indexed id,
        ProposalType indexed proposalType,
        address indexed target,
        bytes32 salt,
        bytes32 predecessor,
        uint64 delay
    );

    modifier onlySafe() {
        require(msg.sender == safe, "Not Safe");
        _;
    }

    constructor(address timelock_, address safe_) {
        require(timelock_ != address(0), "Timelock zero");
        require(safe_ != address(0), "Safe zero");
        timelock = Timelock(timelock_);
        safe = safe_;
    }

    // --- PROPOSALS (ONLY SAFE) ---

    function proposeMint(
        address tokenProxy,
        address to,
        uint256 amountBaseUnits,
        bytes32 predecessor,
        bytes32 salt,
        uint64 delay
    ) external onlySafe returns (uint256 id) {
        bytes memory data =
            abi.encodeWithSignature(
                "mintByTimelock(address,uint256)",
                to,
                amountBaseUnits
            );

        id = _store(ProposalType.MINT_BY_TIMELOCK, tokenProxy, data, predecessor, salt, delay);
    }

    function proposePause(
        address tokenProxy,
        bytes32 predecessor,
        bytes32 salt,
        uint64 delay
    ) external onlySafe returns (uint256 id) {
        bytes memory data = abi.encodeWithSignature("pause()");
        id = _store(ProposalType.PAUSE, tokenProxy, data, predecessor, salt, delay);
    }

    function proposeUnpause(
        address tokenProxy,
        bytes32 predecessor,
        bytes32 salt,
        uint64 delay
    ) external onlySafe returns (uint256 id) {
        bytes memory data = abi.encodeWithSignature("unpause()");
        id = _store(ProposalType.UNPAUSE, tokenProxy, data, predecessor, salt, delay);
    }

    function proposeRequestUpgrade(
        address tokenProxy,
        bytes32 commitHash,
        bytes32 predecessor,
        bytes32 salt,
        uint64 delay
    ) external onlySafe returns (uint256 id) {
        bytes memory data = abi.encodeWithSignature("requestUpgrade(bytes32)", commitHash);
        id = _store(ProposalType.REQUEST_UPGRADE, tokenProxy, data, predecessor, salt, delay);
    }

    function proposeApproveUpgrade(
        address tokenProxy,
        address newImplementation,
        string calldata secret,
        uint256 nonce,
        bytes32 predecessor,
        bytes32 salt,
        uint64 delay
    ) external onlySafe returns (uint256 id) {
        bytes memory data =
            abi.encodeWithSignature(
                "approveUpgrade(address,string,uint256)",
                newImplementation,
                secret,
                nonce
            );
        id = _store(ProposalType.APPROVE_UPGRADE, tokenProxy, data, predecessor, salt, delay);
    }

    // --- READ HELPERS FOR SAFE / INDEXERS ---

    function getOperationId(uint256 id_) external view returns (bytes32) {
        Proposal storage p = proposals[id_];
        require(p.created, "No proposal");
        return timelock.getOperationId(p.target, p.data, p.predecessor, p.salt);
    }

    function getTimelockArgs(uint256 id_)
        external
        view
        returns (
            address target,
            bytes memory data,
            bytes32 predecessor,
            bytes32 salt,
            uint64 delay
        )
    {
        Proposal storage p = proposals[id_];
        require(p.created, "No proposal");
        return (p.target, p.data, p.predecessor, p.salt, p.delay);
    }

    // --- INTERNAL ---

    function _store(
    ProposalType t,
    address target,
    bytes memory data,
    bytes32 predecessor,
    bytes32 salt,
    uint64 delay
    ) internal returns (uint256 id) {

    require(target != address(0), "Target zero");
    require(salt != bytes32(0), "Salt zero");
    require(delay >= timelock.minDelay(), "Delay below timelock minDelay");

    id = ++proposalCount;

    proposals[id] = Proposal({
        proposalType: t,
        target: target,
        data: data,
        predecessor: predecessor,
        salt: salt,
        delay: delay,
        created: true
    });

    emit ProposalCreated(id, t, target, salt, predecessor, delay);
}
}